// @ts-check
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiCalendar, FiFileText } from 'react-icons/fi';
import DownloadEbookButton from './DownloadEbookButton';
import { formatEbookDate, formatEbookSize } from '../../utils/ebooks';

/** @param {{ebook: import('../../types/ebooks').EbookSummary}} props */
export default function EbookCard({ ebook }) {
  const date = formatEbookDate(ebook.publicationDate || ebook.publishedAt);
  const path = `/ebooks/${encodeURIComponent(ebook._id)}`;

  return (
    <article className="mx-auto max-w-2xl pt-6 text-center">
      <div className="flex flex-col items-center">
        <span className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-600">
          {ebook.category || 'Ebook'}
        </span>
        <h2 aria-live="polite" className="break-words text-balance font-lora text-2xl font-semibold leading-snug text-primary-800 sm:text-3xl">
          <Link to={path} className="hover:text-primary-500">{ebook.title}</Link>
        </h2>
        <p className="mt-2 text-xs font-medium text-slate-500">{ebook.author ? `By ${ebook.author}` : 'NIT Care Library'}</p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">{ebook.description || 'Open this ebook to explore the complete publication.'}</p>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 pt-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><FiFileText aria-hidden="true" />PDF · {formatEbookSize(ebook.pdfSizeBytes)}</span>
          {date && <span className="inline-flex items-center gap-1.5"><FiCalendar aria-hidden="true" />{date}</span>}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link to={path} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-500 px-7 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">
            Read <FiArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {ebook.allowDownload && <DownloadEbookButton id={ebook._id} title={ebook.title} compact />}
        </div>
      </div>
    </article>
  );
}
