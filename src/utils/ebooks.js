// @ts-check
import api from './api';

/** @typedef {import('../types/ebooks').Ebook} Ebook */
/** @typedef {import('../types/ebooks').EbookList} EbookList */

/** @param {number | undefined} bytes */
export const formatEbookSize = bytes => {
  if (!Number.isFinite(bytes) || !bytes || bytes < 0) return 'Size unavailable';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(bytes / (1024 * 1024))} MB`;
};

/** @param {string | null | undefined} value */
export const formatEbookDate = value => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/** Only follow URLs provided by the authenticated API; never accept script/data URLs.
 * @param {string | undefined} value
 */
export const safeAssetUrl = value => {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.username || url.password) return '';
    const localDevelopmentAsset = import.meta.env.DEV
      && url.protocol === 'http:'
      && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return url.protocol === 'https:' || localDevelopmentAsset ? url.href : '';
  } catch {
    return '';
  }
};

/** @param {{page: number, limit: number, q?: string, category?: string}} params
 * @param {AbortSignal} [signal]
 * @returns {Promise<EbookList>}
 */
export const listEbooks = async (params, signal) => {
  const { data } = await api.get('/ebooks', { params, signal });
  if (!Array.isArray(data?.data) || !data.pagination) {
    throw new Error('Invalid ebook list response');
  }
  return { ...data, categories: Array.isArray(data.categories) ? data.categories : [] };
};

/** @param {string} id
 * @param {AbortSignal} [signal]
 * @returns {Promise<Ebook>}
 */
export const getEbook = async (id, signal) => {
  const { data } = await api.get(`/ebooks/${encodeURIComponent(id)}`, { signal });
  if (!data?._id || !data.title || !safeAssetUrl(data.pdfBlobUrl)) {
    throw new Error('Invalid ebook response');
  }
  return data;
};

/** Get a fresh, short-lived download link; PDF bytes go directly from Blob to the browser.
 * @param {string} id
 * @param {AbortSignal} [signal]
 */
export const downloadEbook = async (id, signal) => {
  const ebook = await getEbook(id, signal);
  const url = safeAssetUrl(ebook.pdfDownloadUrl);
  if (!ebook.allowDownload || !url) throw new Error('Download unavailable');
  if (signal?.aborted) return;
  const link = document.createElement('a');
  link.href = url;
  link.download = `${ebook.title.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim() || 'ebook'}.pdf`;
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  document.body.append(link);
  link.click();
  link.remove();
};

/** Refresh signed URLs a minute early, and immediately after returning from a suspended tab.
 * @param {string | undefined} expiresAt
 */
export const assetRefreshDelay = expiresAt => {
  const expiry = expiresAt ? Date.parse(expiresAt) : NaN;
  return Number.isFinite(expiry) ? Math.max(1000, expiry - Date.now() - 60_000) : null;
};
