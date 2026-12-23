import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { getDocument, TextLayer } from 'pdfjs-dist';
import PDFReader from '../components/ebooks/PDFReader';

vi.mock('pdfjs-dist', () => ({
  getDocument: vi.fn(),
  GlobalWorkerOptions: {},
  TextLayer: vi.fn(class {
    render = vi.fn().mockResolvedValue(undefined);
    cancel = vi.fn();
  }),
}));

const url = 'https://example.private.blob.vercel-storage.com/book.pdf?token=1';
const setupPdf = (pageCount = 300) => {
  const renderTask = { promise: Promise.resolve(), cancel: vi.fn() };
  const page = {
    getViewport: vi.fn(({ scale }) => ({ width: 600 * scale, height: 800 * scale, scale, userUnit: 1 })),
    render: vi.fn(() => renderTask), streamTextContent: vi.fn(() => ({})), cleanup: vi.fn(),
  };
  const document = { numPages: pageCount, getPage: vi.fn().mockResolvedValue(page) };
  const task = { promise: Promise.resolve(document), destroy: vi.fn().mockResolvedValue(undefined) };
  vi.mocked(getDocument).mockReturnValue(task);
  return { document, page, task, renderTask };
};

beforeEach(() => {
  vi.mocked(getDocument).mockReset();
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 1000 });
});

describe('large PDF reader', () => {
  it.each([1, 10, 50, 100, 499, 500])('opens a %i MB PDF by URL with range loading and no prefetch', async megabytes => {
    const { document } = setupPdf();
    render(<PDFReader url={url} title="Large ebook" sizeBytes={megabytes * 1024 * 1024} onRefresh={vi.fn()} />);
    await screen.findByRole('img', { name: 'Large ebook, page 1 of 300' });
    expect(getDocument).toHaveBeenCalledWith(expect.objectContaining({ url, disableRange: false, disableStream: true, disableAutoFetch: true, rangeChunkSize: 262144, withCredentials: false }));
    expect(vi.mocked(getDocument).mock.calls[0][0]).not.toHaveProperty('data');
    expect(document.getPage).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('supports pagination and zoom and exposes selectable text', async () => {
    const { document, page } = setupPdf(5);
    render(<PDFReader url={url} title="Reader" sizeBytes={10000000} onRefresh={vi.fn()} />);
    await screen.findByRole('img', { name: 'Reader, page 1 of 5' });
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByRole('img', { name: 'Reader, page 2 of 5' });
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(document.getPage).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    await waitFor(() => expect(screen.getByText('125%')).toBeInTheDocument());
    expect(TextLayer).toHaveBeenCalled();
    expect(page.streamTextContent).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Fit page width' }));
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('scrolls across page boundaries in both directions and releases distant canvases', async () => {
    const { document } = setupPdf(293);
    render(<PDFReader url={url} title="Reader" sizeBytes={166040415} onRefresh={vi.fn()} />);
    const pages = screen.getByRole('group', { name: 'PDF pages' });
    const input = screen.getByRole('spinbutton', { name: 'Page number' });
    Object.defineProperties(pages, {
      clientHeight: { value: 720 },
      scrollHeight: { get: () => parseFloat(pages.firstElementChild.style.height) + 32 },
    });
    fireEvent.resize(window);
    const cover = await screen.findByRole('img', { name: 'Reader, page 1 of 293' });
    expect(pages.scrollHeight).toBeGreaterThan(290000);
    fireEvent.scroll(pages, { target: { scrollTop: 1100 } });
    await screen.findByRole('img', { name: 'Reader, page 2 of 293' });
    expect(cover).toBeInTheDocument();
    expect(input).toHaveValue(2);
    fireEvent.scroll(pages, { target: { scrollTop: 400 } });
    expect(input).toHaveValue(1);
    fireEvent.scroll(pages, { target: { scrollTop: pages.scrollHeight - pages.clientHeight } });
    await screen.findByRole('img', { name: 'Reader, page 293 of 293' });
    expect(input).toHaveValue(293);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(cover).not.toBeInTheDocument();
    expect(cover.width).toBe(0);
    expect(document.getPage.mock.calls.length).toBeLessThan(6);
    expect(getDocument).toHaveBeenCalledOnce();
  });

  it('keeps the scroll position aligned with page jumps, arrow keys and zoom', async () => {
    setupPdf(293);
    render(<PDFReader url={url} title="Reader" sizeBytes={166040415} onRefresh={vi.fn()} />);
    const pages = screen.getByRole('group', { name: 'PDF pages' });
    const input = screen.getByRole('spinbutton', { name: 'Page number' });
    await screen.findByRole('img', { name: 'Reader, page 1 of 293' });
    fireEvent.change(input, { target: { value: '150' } });
    const page = await screen.findByRole('img', { name: 'Reader, page 150 of 293' });
    expect(pages.scrollTop).toBeCloseTo(parseFloat(page.parentElement.style.top));
    const pageTop = pages.scrollTop;
    fireEvent.keyDown(pages, { key: 'ArrowRight' });
    expect(input).toHaveValue(151);
    expect(pages.scrollTop).toBeGreaterThan(pageTop);
    fireEvent.keyDown(pages, { key: 'ArrowLeft' });
    expect(pages.scrollTop).toBeCloseTo(pageTop);
    Object.defineProperty(pages, 'scrollHeight', { value: 400000 });
    fireEvent.scroll(pages, { target: { scrollTop: pageTop + 200 } });
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const zoomed = await screen.findByRole('img', { name: 'Reader, page 150 of 293' });
    expect(pages.scrollTop - parseFloat(zoomed.parentElement.style.top)).toBeCloseTo(250);
    expect(input).toHaveValue(150);
  });

  it('keeps the current page in place when a taller adjacent page finishes loading', async () => {
    const { document, page } = setupPdf(5);
    let finishPage;
    const pendingPage = new Promise(resolve => { finishPage = resolve; });
    document.getPage.mockImplementation(async number => number === 2 ? pendingPage : page);
    render(<PDFReader url={url} title="Reader" sizeBytes={166040415} onRefresh={vi.fn()} />);
    const pages = screen.getByRole('group', { name: 'PDF pages' });
    Object.defineProperty(pages, 'clientHeight', { value: 720 });
    fireEvent.resize(window);
    await screen.findByRole('img', { name: 'Reader, page 1 of 5' });
    const input = screen.getByRole('spinbutton', { name: 'Page number' });
    fireEvent.change(input, { target: { value: '3' } });
    const target = await screen.findByRole('img', { name: 'Reader, page 3 of 5' });
    const before = pages.scrollTop;
    await act(async () => finishPage({
      ...page,
      getViewport: ({ scale }) => ({ width: 600 * scale, height: 1600 * scale, scale, userUnit: 1 }),
    }));
    expect(pages.scrollTop).toBeGreaterThan(before);
    expect(pages.scrollTop).toBeCloseTo(parseFloat(target.parentElement.style.top));
    expect(input).toHaveValue(3);
    expect(document.getPage).toHaveBeenCalledTimes(3);
  });

  it('preserves the current page and zoom when a signed URL is renewed', async () => {
    setupPdf(12);
    const { rerender } = render(<PDFReader url={url} title="Reader" sizeBytes={10000000} onRefresh={vi.fn()} />);
    await screen.findByRole('img', { name: 'Reader, page 1 of 12' });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Page number' }), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    await screen.findByRole('img', { name: 'Reader, page 8 of 12' });
    const fresh = setupPdf(12);
    rerender(<PDFReader url={`${url}-renewed`} title="Reader" sizeBytes={10000000} onRefresh={vi.fn()} />);
    await waitFor(() => expect(fresh.document.getPage).toHaveBeenCalledWith(8));
    expect(screen.getByText('125%')).toBeInTheDocument();
  });

  it('retries a PDF even if refreshed metadata returns the same URL', async () => {
    setupPdf(12);
    const { rerender } = render(<PDFReader url={url} title="Reader" sizeBytes={10000000} revision={1} onRefresh={vi.fn()} />);
    await screen.findByRole('img', { name: 'Reader, page 1 of 12' });
    const fresh = setupPdf(12);
    rerender(<PDFReader url={url} title="Reader" sizeBytes={10000000} revision={2} onRefresh={vi.fn()} />);
    await waitFor(() => expect(fresh.document.getPage).toHaveBeenCalledWith(1));
  });

  it('cancels range requests, page rendering and the worker on unmount', async () => {
    const { task, renderTask } = setupPdf();
    const { unmount } = render(<PDFReader url={url} title="Reader" sizeBytes={524288000} onRefresh={vi.fn()} />);
    await screen.findByRole('img', { name: 'Reader, page 1 of 300' });
    unmount();
    expect(task.destroy).toHaveBeenCalledOnce();
    expect(renderTask.cancel).toHaveBeenCalled();
  });

  it('shows safe load errors and refreshes authorization on retry', async () => {
    vi.mocked(getDocument).mockReturnValue({ promise: Promise.reject(new Error('private upstream stack')), destroy: vi.fn().mockResolvedValue(undefined) });
    const refresh = vi.fn();
    render(<PDFReader url={url} title="Reader" sizeBytes={5000} onRefresh={refresh} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load the PDF');
    expect(screen.queryByText(/private upstream/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry PDF' }));
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('shows actual bytes received from the PDF.js progress callback', async () => {
    const { task, document } = setupPdf();
    let resolveDocument;
    task.promise = new Promise(resolve => { resolveDocument = resolve; });
    render(<PDFReader url={url} title="Reader" sizeBytes={524288000} onRefresh={vi.fn()} />);
    await act(async () => { task.onProgress({ loaded: 1048576, total: 524288000 }); });
    expect(screen.getByText('(1 MB received)')).toBeInTheDocument();
    await act(async () => { resolveDocument(document); });
    // Progress is informational, and the reader never waits for 100% before showing a page.
    await screen.findByRole('img', { name: 'Reader, page 1 of 300' });
    expect(getDocument).toHaveBeenCalledOnce();
  });
});
