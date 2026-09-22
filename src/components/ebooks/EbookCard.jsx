// @ts-check
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiCalendar, FiFileText } from 'react-icons/fi';
import EbookCover from './EbookCover';
import DownloadEbookButton from './DownloadEbookButton';
import { formatEbookDate, formatEbookSize } from '../../utils/ebooks';

/** @param {{ebook: import('../../types/ebooks').EbookSummary}} props */
export default function EbookCard({ ebook }) {
  const date = formatEbookDate(ebook.publicationDate || ebook.publishedAt);
  const path = `/ebooks/${encodeURIComponent(ebook._id)}`;

  return (
    <article className="group flex h-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-lg sm:p-5">
      <Link to={path} aria-label={`Read ${ebook.title}`} className="rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500">
        <EbookCover title={ebook.title} url={ebook.coverBlobUrl} fit="cover" className="aspect-[4/3] w-full" />
      </Link>
      <div className="flex flex-1 flex-col pt-5">
        <span className="mb-3 w-fit rounded-full bg-primary-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-600">
          {ebook.category || 'Ebook'}
        </span>
        <h2 className="line-clamp-2 font-lora text-xl font-semibold leading-snug text-slate-900">
          <Link to={path} className="hover:text-primary-500">{ebook.title}</Link>
        </h2>
        <p className="mt-2 text-xs font-medium text-slate-500">{ebook.author ? `By ${ebook.author}` : 'NIT Care Library'}</p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">{ebook.description || 'Open this ebook to explore the complete publication.'}</p>
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 pt-5 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5"><FiFileText aria-hidden="true" />PDF · {formatEbookSize(ebook.pdfSizeBytes)}</span>
          {date && <span className="inline-flex items-center gap-1.5"><FiCalendar aria-hidden="true" />{date}</span>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <Link to={path} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">
            Read <FiArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {ebook.allowDownload && <DownloadEbookButton id={ebook._id} title={ebook.title} compact />}
        </div>
      </div>
    </article>
  );
}
