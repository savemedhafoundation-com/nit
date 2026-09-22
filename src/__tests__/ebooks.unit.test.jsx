import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ToastContainer } from 'react-toastify';
import { formatEbookDate, formatEbookSize, safeAssetUrl, downloadEbook, assetRefreshDelay } from '../utils/ebooks';
import EbookCover from '../components/ebooks/EbookCover';
import DownloadEbookButton from '../components/ebooks/DownloadEbookButton';
import api from '../utils/api';

vi.mock('../utils/api', () => ({ default: { get: vi.fn() } }));

const ebook = { _id: 'book-1', title: 'Reading Well', pdfBlobUrl: 'https://test.private.blob.vercel-storage.com/read.pdf?token=read', pdfDownloadUrl: 'https://test.private.blob.vercel-storage.com/read.pdf?token=download', allowDownload: true };

beforeEach(() => { vi.mocked(api.get).mockReset(); });
afterEach(() => { vi.unstubAllEnvs(); });

describe('ebook presentation and direct downloads', () => {
  it('formats small PDFs, configured-limit PDFs and dates without timezone drift', () => {
    expect(formatEbookSize(1024)).toBe('1 KB');
    expect(formatEbookSize(10 * 1024 * 1024)).toBe('10 MB');
    expect(formatEbookSize(524288000)).toBe('500 MB');
    expect(formatEbookSize(undefined)).toBe('Size unavailable');
    expect(formatEbookDate('2026-08-31')).toBe('31 Aug 2026');
    expect(formatEbookDate('invalid')).toBe('');
  });

  it('rejects script, data, malformed and non-HTTPS asset links', () => {
    for (const value of ['javascript:alert(1)', 'data:application/pdf;base64,test', '/api/ebooks/file', 'http://example.com/file.pdf']) expect(safeAssetUrl(value)).toBe('');
    expect(safeAssetUrl(ebook.pdfBlobUrl)).toBe(ebook.pdfBlobUrl);
  });

  it('permits credential-free loopback HTTP fixtures only in development', () => {
    vi.stubEnv('DEV', true);
    for (const value of ['http://localhost:5301/pdf/sample.pdf', 'http://127.0.0.1:5301/pdf/sample.pdf', 'http://[::1]:5301/pdf/sample.pdf']) expect(safeAssetUrl(value)).toBe(value);
    for (const value of ['http://localhost.example.com/pdf', 'http://192.168.1.3/pdf', 'http://reader:secret@localhost/pdf', 'https://reader:secret@example.com/pdf']) expect(safeAssetUrl(value)).toBe('');
    vi.stubEnv('DEV', false);
    for (const value of ['http://localhost:5301/pdf/sample.pdf', 'http://127.0.0.1:5301/pdf/sample.pdf', 'http://[::1]:5301/pdf/sample.pdf']) expect(safeAssetUrl(value)).toBe('');
    expect(safeAssetUrl(ebook.pdfBlobUrl)).toBe(ebook.pdfBlobUrl);
  });

  it('refreshes signed assets early and does not schedule public URLs', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    expect(assetRefreshDelay(new Date(220000).toISOString())).toBe(60000);
    expect(assetRefreshDelay(new Date(100000).toISOString())).toBe(1000);
    expect(assetRefreshDelay(undefined)).toBeNull();
  });

  it('falls back to the book design on cover failure and accepts a refreshed signed image', () => {
    const { rerender } = render(<EbookCover title="Reading Well" url="https://example.com/cover.jpg?old" />);
    const image = screen.getByAltText('Cover of Reading Well');
    expect(image).toHaveAttribute('loading', 'lazy');
    fireEvent.error(image);
    expect(screen.getByRole('img', { name: 'Cover placeholder for Reading Well' })).toBeInTheDocument();
    rerender(<EbookCover title="Reading Well" url="https://example.com/cover.jpg?fresh" />);
    expect(screen.getByAltText('Cover of Reading Well')).toHaveAttribute('src', 'https://example.com/cover.jpg?fresh');
  });

  it('gets fresh authorized metadata and downloads the actual Blob without fetching PDF bytes', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: ebook });
    let downloadHref;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { downloadHref = this.href; });
    await downloadEbook(ebook._id);
    expect(api.get).toHaveBeenCalledExactlyOnceWith('/ebooks/book-1', { signal: undefined });
    expect(downloadHref).toBe(ebook.pdfDownloadUrl);
  });

  it('refuses downloads if permission has changed since the card rendered', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { ...ebook, allowDownload: false } });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await expect(downloadEbook(ebook._id)).rejects.toThrow('Download unavailable');
    expect(click).not.toHaveBeenCalled();
  });

  it('shows download errors without exposing raw errors and lets the user retry', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('secret internal error')).mockResolvedValue({ data: ebook });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<><DownloadEbookButton id={ebook._id} title={ebook.title} /><ToastContainer /></>);
    fireEvent.click(screen.getByRole('button', { name: 'Download Reading Well' }));
    expect(await screen.findByText('Unable to download this ebook. Please try again.')).toBeInTheDocument();
    expect(screen.queryByText(/secret internal/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Download Reading Well' }));
    await waitFor(() => expect(click).toHaveBeenCalledOnce());
  });
});
