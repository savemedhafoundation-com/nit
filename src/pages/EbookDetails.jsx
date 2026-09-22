// @ts-check
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiBookOpen, FiCalendar, FiFileText, FiRefreshCw } from 'react-icons/fi';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import SEO from '../components/SEO';
import EbookCover from '../components/ebooks/EbookCover';
import DownloadEbookButton from '../components/ebooks/DownloadEbookButton';
import { assetRefreshDelay, formatEbookDate, formatEbookSize, getEbook } from '../utils/ebooks';

const PDFReader = lazy(() => import('../components/ebooks/PDFReader'));

/** @param {{id: string}} props */
function EbookDetailContent({ id }) {
  const [ebook, setEbook] = useState(/** @type {import('../types/ebooks').Ebook | null} */ (null));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [sourceVersion, setSourceVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let refreshTimer;
    let expiry = '';
    let activeRequest = false;
    const load = async () => {
      if (activeRequest || controller.signal.aborted) return;
      activeRequest = true;
      setError('');
      try {
        const data = await getEbook(id, controller.signal);
        if (controller.signal.aborted) return;
        setEbook(data);
        setSourceVersion(value => value + 1);
        expiry = data.assetUrlsExpireAt || '';
        const delay = assetRefreshDelay(expiry);
        if (delay !== null) refreshTimer = setTimeout(load, delay);
      } catch (cause) {
        if (!controller.signal.aborted) {
          const status = /** @type {{response?: {status?: number}}} */ (cause)?.response?.status;
          setError(status === 404 || status === 403 || status === 401
            ? 'This ebook is no longer available, or you do not have permission to read it.'
            : 'We couldn’t open this ebook. Please check your connection and try again.');
          // Drop the reader immediately if access is revoked or its signed URL cannot be renewed.
          setEbook(null);
        }
      } finally {
        activeRequest = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && expiry && (assetRefreshDelay(expiry) || 0) <= 1000) {
        clearTimeout(refreshTimer);
        void load();
      }
    };
    void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      controller.abort();
      clearTimeout(refreshTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [id, attempt]);

  const retry = () => setAttempt(value => value + 1);
  const date = formatEbookDate(ebook?.publicationDate || ebook?.publishedAt);

  return (
    <section className="min-h-[65vh] bg-[#f5f6f1] pb-16">
      <SEO title={ebook ? `${ebook.title} | NIT Care Ebooks` : 'Ebook | NIT Care'} description={ebook?.description || 'Read publications from the NIT Care ebook library.'} canonical={`/ebooks/${encodeURIComponent(id)}`} image={ebook?.coverBlobUrl || ''} breadcrumbs={[{ name: 'Home', item: '/' }, { name: 'Ebooks', item: '/ebooks' }, { name: ebook?.title || 'Ebook', item: `/ebooks/${encodeURIComponent(id)}` }]} />
      <div className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-10">
        <Link to="/ebooks" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-800"><FiArrowLeft aria-hidden="true" />Back to ebooks</Link>
        {loading ? (
          <div role="status" aria-label="Loading ebook" aria-busy="true" className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
            <span className="sr-only">Loading ebook…</span>
            <div className="flex flex-col gap-8 sm:flex-row"><div className="h-72 w-52 rounded-xl bg-primary-50" /><div className="flex-1 space-y-5"><div className="h-8 w-3/4 rounded bg-slate-100" /><div className="h-4 w-1/2 rounded bg-slate-100" /><div className="h-24 rounded bg-slate-100" /></div></div>
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-14">
            <FiBookOpen className="mx-auto mb-5 h-10 w-10 text-primary-500" aria-hidden="true" />
            <h1 className="font-lora text-2xl font-semibold text-slate-900">Ebook unavailable</h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-slate-600">{error}</p>
            <button type="button" onClick={retry} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary-500 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-600"><FiRefreshCw aria-hidden="true" />Try again</button>
          </div>
        ) : ebook ? (
          <>
            <div className="flex flex-col gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:gap-10 sm:p-10">
              <EbookCover title={ebook.title} url={ebook.coverBlobUrl} className="mx-auto aspect-[3/4] w-48 shrink-0 self-start sm:mx-0 sm:w-52" />
              <div className="min-w-0 flex-1">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary-500">{ebook.category || 'NIT Care Library'}</p>
                <h1 className="break-words font-lora text-3xl font-semibold leading-tight text-slate-900 sm:text-4xl">{ebook.title}</h1>
                <p className="mt-4 text-sm text-slate-500">{ebook.author ? `By ${ebook.author}` : 'NIT Care Library'}</p>
                <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-600">{ebook.description || 'Explore the complete publication in the reader below.'}</p>
                <dl className="mt-6 flex flex-wrap gap-5 text-xs text-slate-500">
                  <div><dt className="sr-only">File size and format</dt><dd className="inline-flex items-center gap-2"><FiFileText aria-hidden="true" />PDF · {formatEbookSize(ebook.pdfSizeBytes)}</dd></div>
                  {date && <div><dt className="sr-only">Publication date</dt><dd className="inline-flex items-center gap-2"><FiCalendar aria-hidden="true" />{date}</dd></div>}
                </dl>
                {!!ebook.tags?.length && <ul aria-label="Ebook topics" className="mt-5 flex flex-wrap gap-2">{ebook.tags.map(tag => <li key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{tag}</li>)}</ul>}
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#ebook-reader" className="inline-flex items-center gap-2 rounded-lg bg-primary-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"><FiBookOpen aria-hidden="true" />Read ebook</a>
                  {ebook.allowDownload && <DownloadEbookButton id={ebook._id} title={ebook.title} />}
                </div>
              </div>
            </div>
            <div id="ebook-reader" className="mt-10 scroll-mt-40">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-lora text-2xl font-semibold text-slate-900">Read at your own pace</h2><p className="text-xs text-slate-500">Pages load as you read.</p></div>
              <Suspense fallback={<div role="status" className="rounded-2xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500">Opening the PDF reader…</div>}>
                <PDFReader url={ebook.pdfBlobUrl} title={ebook.title} sizeBytes={ebook.pdfSizeBytes} revision={sourceVersion} onRefresh={retry} />
              </Suspense>
            </div>
          </>
        ) : null}
      </div>
      <ToastContainer position="bottom-center" autoClose={3500} hideProgressBar theme="colored" />
    </section>
  );
}

export default function EbookDetails() {
  const { id = '' } = useParams();
  return <EbookDetailContent key={id} id={id} />;
}
