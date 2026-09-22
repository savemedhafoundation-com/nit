// @ts-check
import { useEffect, useRef, useState } from 'react';
import { FiDownload, FiLoader } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { downloadEbook } from '../../utils/ebooks';

/** @param {{id: string, title: string, compact?: boolean}} props */
export default function DownloadEbookButton({ id, title, compact = false }) {
  const [busy, setBusy] = useState(false);
  const controller = useRef(/** @type {AbortController | null} */ (null));

  useEffect(() => () => controller.current?.abort(), []);

  const handleDownload = async () => {
    if (controller.current && !controller.current.signal.aborted) return;
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    try {
      await downloadEbook(id, request.signal);
    } catch {
      if (!request.signal.aborted) toast.error('Unable to download this ebook. Please try again.');
    } finally {
      if (!request.signal.aborted) setBusy(false);
      if (controller.current === request) controller.current = null;
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={busy}
      aria-label={`Download ${title}`}
      aria-busy={busy}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-primary-200 bg-white font-semibold text-primary-600 transition hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-wait disabled:opacity-60 ${compact ? 'px-3 py-2.5 text-xs' : 'px-5 py-3 text-sm'}`}
    >
      {busy ? <FiLoader className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FiDownload className="h-4 w-4" aria-hidden="true" />}
      {busy ? 'Preparing…' : 'Download'}
    </button>
  );
}
