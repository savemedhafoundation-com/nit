// @ts-check
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight, FiBookOpen, FiRefreshCw, FiSearch } from 'react-icons/fi';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import SEO from '../components/SEO';
import Card from '../components/Card';
import EbookCard from '../components/ebooks/EbookCard';
import EbookCover from '../components/ebooks/EbookCover';
import SocialCards from '../components/ui/card-fan-carousel';
import { assetRefreshDelay, listEbooks } from '../utils/ebooks';

const PAGE_SIZE = 12;

export default function Ebooks() {
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') || '').slice(0, 120);
  const category = params.get('category') || '';
  const requestedPage = Number(params.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [search, setSearch] = useState(query);
  const [result, setResult] = useState(/** @type {import('../types/ebooks').EbookList | null} */ (null));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => setSearch(query), [query]);

  useEffect(() => {
    const controller = new AbortController();
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let refreshTimer;
    let activeRequest = false;
    let expiry = '';
    const load = async (background = false) => {
      if (activeRequest || controller.signal.aborted) return;
      activeRequest = true;
      if (!background) setLoading(true);
      setError(false);
      try {
        const data = await listEbooks({ page, limit: PAGE_SIZE, q: query || undefined, category: category || undefined }, controller.signal);
        if (controller.signal.aborted) return;
        setResult(data);
        expiry = data.assetUrlsExpireAt || data.data.map(ebook => ebook.assetUrlsExpireAt).filter(Boolean).sort()[0] || '';
        const delay = assetRefreshDelay(expiry);
        if (delay !== null) refreshTimer = setTimeout(() => load(true), delay);
      } catch {
        if (!controller.signal.aborted) {
          setError(true);
          setResult(null);
        }
      } finally {
        activeRequest = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && expiry && (assetRefreshDelay(expiry) || 0) <= 1000) {
        clearTimeout(refreshTimer);
        void load(true);
      }
    };
    void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      controller.abort();
      clearTimeout(refreshTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [page, query, category, attempt]);

  /** @param {{q?: string, category?: string, page?: number}} changes */
  const navigateFilters = changes => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (!value || (key === 'page' && value === 1)) next.delete(key);
      else next.set(key, String(value));
    });
    setParams(next);
  };
  const total = result?.pagination.total || 0;
  const pages = Math.max(1, result?.pagination.pages || 1);
  const hasFilters = Boolean(query || category);

  return (
    <section className="min-h-[65vh] bg-[#f5f6f1] pb-16 text-slate-900">
      <SEO title="Ebooks | NIT Care" description="Explore the NIT Care ebook library. Read health and wellbeing publications online, at your own pace." canonical="/ebooks" breadcrumbs={[{ name: 'Home', item: '/' }, { name: 'Ebooks', item: '/ebooks' }]} />
      <div className="border-b border-primary-100 bg-gradient-to-br from-primary-50 via-white to-[#f1f5db]">
        <div className="mx-auto max-w-[1512px] px-5 py-10 sm:px-8 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-2 text-xs text-slate-500">
            <Link to="/" className="hover:text-primary-500">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Ebooks</span>
          </nav>
          <div className="flex items-start justify-between gap-8">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-primary-500">The NIT Care library</p>
              <h1 className="font-lora text-4xl font-semibold tracking-tight text-primary-800 sm:text-5xl">Ebooks</h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">A little more understanding, at your own pace. Explore our collection of health and wellbeing publications.</p>
            </div>
            <div className="hidden h-28 w-28 shrink-0 rotate-6 items-center justify-center rounded-3xl border border-primary-100 bg-white/80 text-primary-500 shadow-sm sm:flex">
              <FiBookOpen className="h-12 w-12" strokeWidth={1.3} aria-hidden="true" />
            </div>
          </div>
          <form
            role="search"
            onSubmit={event => { event.preventDefault(); navigateFilters({ q: search.trim(), page: 1 }); }}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <label htmlFor="ebook-search" className="sr-only">Search ebooks</label>
              <input id="ebook-search" type="search" value={search} maxLength={120} onChange={event => setSearch(event.target.value)} placeholder="Search by title, author or topic" className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100" />
            </div>
            <label className="sr-only" htmlFor="ebook-category">Category</label>
            <select id="ebook-category" value={category} onChange={event => navigateFilters({ category: event.target.value, page: 1 })} className="h-12 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 sm:max-w-56">
              <option value="">All categories</option>
              {category && !result?.categories.includes(category) && <option value={category}>{category}</option>}
              {result?.categories.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
            <button type="submit" className="h-12 rounded-xl bg-primary-500 px-7 text-sm font-semibold text-white transition hover:bg-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">Search</button>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-[1512px] px-5 pt-8 sm:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500" role="status" aria-live="polite">
            {loading ? 'Loading ebooks…' : error ? 'Library unavailable' : `${total} ${total === 1 ? 'ebook' : 'ebooks'}${query ? ` for “${query}”` : ' to explore'}`}
          </p>
          {hasFilters && <button type="button" className="text-xs font-semibold text-primary-600 underline underline-offset-4" onClick={() => { setSearch(''); setParams({}); }}>Clear filters</button>}
        </div>

        {loading ? (
          <div aria-label="Loading ebook library" aria-busy="true" className="flex justify-center py-12">
            <div className="aspect-[4/5] w-[44%] max-w-[17.5rem] rounded-xl bg-primary-900/10 motion-safe:animate-pulse" />
          </div>
        ) : error ? (
          <div className="mx-auto max-w-lg py-10 text-center" role="alert">
            <Card title="We couldn’t load the library" description="Please check your connection and try again." icon={<FiRefreshCw className="h-6 w-6" aria-hidden="true" />} actionLabel="" />
            <button type="button" onClick={() => setAttempt(value => value + 1)} className="mt-5 rounded-lg bg-primary-500 px-6 py-3 text-sm font-semibold text-white hover:bg-primary-600">Try again</button>
          </div>
        ) : !result?.data.length ? (
          <div className="mx-auto max-w-lg py-10 text-center">
            <Card title={hasFilters ? 'No ebooks found' : 'Your next read is on its way'} description={hasFilters ? 'Try another search or clear your filters to explore the library.' : 'New ebooks will appear here as soon as they are published. Please check back soon.'} icon={<FiBookOpen className="h-6 w-6" aria-hidden="true" />} actionLabel="" />
          </div>
        ) : (
          <SocialCards
            key={result.data.map(book => book._id).join(',')}
            cards={result.data.map(book => ({
              imgUrl: book.coverBlobUrl || '',
              alt: book.title,
              linkUrl: `/ebooks/${encodeURIComponent(book._id)}`,
            }))}
            renderImage={card => <EbookCover title={card.alt || ''} url={card.imgUrl} fit="cover" className="h-full w-full" />}
          >
            {index => <EbookCard key={result.data[index]._id} ebook={result.data[index]} />}
          </SocialCards>
        )}

        {!loading && !error && pages > 1 && (
          <nav aria-label="Ebook pagination" className="mt-10 flex items-center justify-center gap-4">
            <button type="button" disabled={page <= 1} onClick={() => navigateFilters({ page: page - 1 })} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium hover:border-primary-400 disabled:opacity-40"><FiArrowLeft aria-hidden="true" /><span>Previous</span></button>
            <span className="text-xs text-slate-500">Page {page} of {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => navigateFilters({ page: page + 1 })} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium hover:border-primary-400 disabled:opacity-40"><span>Next</span><FiArrowRight aria-hidden="true" /></button>
          </nav>
        )}
      </div>
      <ToastContainer position="bottom-center" autoClose={3500} hideProgressBar theme="colored" />
    </section>
  );
}
