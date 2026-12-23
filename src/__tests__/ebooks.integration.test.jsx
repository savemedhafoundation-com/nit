import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Ebooks from '../pages/Ebooks';
import EbookDetails from '../pages/EbookDetails';
import api from '../utils/api';

vi.mock('../utils/api', () => ({ default: { get: vi.fn() } }));
vi.mock('../components/ebooks/PDFReader', () => ({ default: ({ title, url }) => <div data-testid="pdf-reader" data-url={url}>PDF reader for {title}</div> }));

const book = { _id: 'book-1', title: 'Understanding Wellbeing', author: 'NIT Editorial Team', description: 'A practical guide to understanding wellbeing.', category: 'Wellbeing', tags: ['Wellness'], isPublished: true, status: 'PUBLISHED', pdfSizeBytes: 10485760, publishedAt: '2026-08-31T00:00:00Z', allowDownload: true };
const detail = { ...book, pdfBlobUrl: 'https://test.private.blob.vercel-storage.com/book.pdf?read', pdfDownloadUrl: 'https://test.private.blob.vercel-storage.com/book.pdf?download' };
const list = (books = [book], total = books.length, pages = 1) => ({ data: books, categories: ['Wellbeing', 'Nutrition'], pagination: { page: 1, limit: 12, total, pages } });
const mount = (path = '/ebooks') => render(<HelmetProvider><MemoryRouter initialEntries={[path]}><Routes><Route path="/ebooks" element={<Ebooks />} /><Route path="/ebooks/:id" element={<EbookDetails />} /></Routes></MemoryRouter></HelmetProvider>);

beforeEach(() => { vi.mocked(api.get).mockReset(); });
afterEach(() => vi.useRealTimers());

describe('ebook library API and reader flow', () => {
  it('renders loading, then public cards with required metadata and links', async () => {
    let resolve;
    vi.mocked(api.get).mockReturnValue(new Promise(done => { resolve = done; }));
    mount();
    expect(screen.getByText('Loading ebooks…')).toBeInTheDocument();
    await act(async () => resolve({ data: list() }));
    expect(await screen.findByRole('heading', { name: book.title })).toBeInTheDocument();
    expect(screen.getByText(`By ${book.author}`)).toBeInTheDocument();
    expect(screen.getByText('PDF · 10 MB')).toBeInTheDocument();
    expect(screen.getByText('31 Aug 2026')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read' })).toHaveAttribute('href', '/ebooks/book-1');
    expect(screen.getByRole('button', { name: `Download ${book.title}` })).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/ebooks', expect.objectContaining({ params: { page: 1, limit: 12, q: undefined, category: undefined }, signal: expect.any(AbortSignal) }));
  });

  it('submits search and category filtering to the API and resets pagination', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: list([book], 24, 2) });
    mount('/ebooks?page=2');
    await screen.findByRole('heading', { name: book.title });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search ebooks' }), { target: { value: 'nutrition' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search', exact: true }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/ebooks', expect.objectContaining({ params: { page: 1, limit: 12, q: 'nutrition', category: undefined } })));
    fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: 'Nutrition' } });
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/ebooks', expect.objectContaining({ params: { page: 1, limit: 12, q: 'nutrition', category: 'Nutrition' } })));
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/ebooks', expect.objectContaining({ params: { page: 1, limit: 12, q: undefined, category: undefined } })));
  });

  it('cycles the cover fan without changing pages and keeps actions on the selected book', async () => {
    const books = Array.from({ length: 8 }, (_, index) => ({
      ...book, _id: `id-${index}`, title: `Book ${index}`, allowDownload: index !== 1,
    }));
    vi.mocked(api.get).mockResolvedValue({ data: list(books) });
    mount();
    const fan = await screen.findByRole('region', { name: 'Ebook covers' });
    expect(fan.querySelectorAll('.fan-card[aria-hidden="false"]')).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: 'Next ebook' }));
    expect(screen.getByRole('heading', { name: 'Book 1' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read' })).toHaveAttribute('href', '/ebooks/id-1');
    expect(screen.queryByRole('button', { name: /Download/ })).not.toBeInTheDocument();
    fireEvent.keyDown(fan, { key: 'ArrowLeft' });
    fireEvent.click(screen.getByRole('button', { name: 'Previous ebook' }));
    expect(screen.getByRole('button', { name: 'Download Book 7' })).toBeInTheDocument();
    fireEvent.touchStart(fan.firstElementChild, { touches: [{ clientX: 155, clientY: 90 }] });
    fireEvent.touchEnd(fan.firstElementChild, { changedTouches: [{ clientX: 55, clientY: 92 }] });
    expect(screen.getByRole('heading', { name: 'Book 0' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show Book 4' }));
    expect(screen.getByRole('link', { name: 'Read' })).toHaveAttribute('href', '/ebooks/id-4');
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it('paginates on the server without requesting PDF URLs for every card', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: list([book], 24, 2) });
    mount();
    await screen.findByRole('heading', { name: book.title });
    fireEvent.click(screen.getByRole('button', { name: 'Next', exact: true }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/ebooks', expect.objectContaining({ params: expect.objectContaining({ page: 2 }) })));
    expect(vi.mocked(api.get).mock.calls.every(([path]) => path === '/ebooks')).toBe(true);
  });

  it('shows an empty library and a useful no-matches state', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: list([]) });
    mount();
    expect(await screen.findByRole('heading', { name: 'Your next read is on its way' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search ebooks' }), { target: { value: 'missing' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search', exact: true }));
    expect(await screen.findByRole('heading', { name: 'No ebooks found' })).toBeInTheDocument();
  });

  it('shows a safe error state, retries and aborts in-flight requests on unmount', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('private server details')).mockResolvedValue({ data: list() });
    const { unmount } = mount();
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load the library');
    expect(screen.queryByText(/private server/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByRole('heading', { name: book.title });
    const signal = vi.mocked(api.get).mock.calls.at(-1)[1].signal;
    unmount();
    expect(signal.aborted).toBe(true);
  });

  it('opens a detail route with the reader and hides downloads when disallowed', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { ...detail, allowDownload: false } });
    mount('/ebooks/book-1');
    expect(await screen.findByRole('heading', { name: book.title })).toBeInTheDocument();
    expect(await screen.findByTestId('pdf-reader')).toHaveAttribute('data-url', detail.pdfBlobUrl);
    expect(screen.getByRole('link', { name: 'Read ebook' })).toHaveAttribute('href', '#ebook-reader');
    expect(screen.queryByRole('button', { name: `Download ${book.title}` })).not.toBeInTheDocument();
    expect(screen.getByText(book.description)).toBeInTheDocument();
  });

  it.each([401, 403, 404])('handles an unavailable or unauthorized ebook (%i)', async status => {
    vi.mocked(api.get).mockRejectedValue(Object.assign(new Error('Ebook not found'), { response: { status } }));
    await act(async () => { mount('/ebooks/deleted'); });
    expect(screen.getByRole('heading', { name: 'Ebook unavailable' })).toBeInTheDocument();
    expect(screen.queryByTestId('pdf-reader')).not.toBeInTheDocument();
  });

  it('renews short-lived URLs and removes the reader when an ebook is unpublished', async () => {
    vi.useFakeTimers();
    const expires = () => new Date(Date.now() + 61_000).toISOString();
    vi.mocked(api.get)
      .mockImplementationOnce(async () => ({ data: { ...detail, assetUrlsExpireAt: expires() } }))
      .mockImplementationOnce(async () => ({ data: { ...detail, pdfBlobUrl: `${detail.pdfBlobUrl}-renewed`, assetUrlsExpireAt: expires() } }))
      .mockRejectedValue(Object.assign(new Error('Ebook unpublished'), { response: { status: 404 } }));
    mount('/ebooks/book-1');
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(screen.getByTestId('pdf-reader')).toHaveAttribute('data-url', detail.pdfBlobUrl);
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(screen.getByTestId('pdf-reader')).toHaveAttribute('data-url', `${detail.pdfBlobUrl}-renewed`);
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(screen.queryByTestId('pdf-reader')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('no longer available');
  });
});
