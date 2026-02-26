import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

const RECENT_ITEMS_COUNT = 3;
const ALL_CASE_STUDIES_PAGE_SIZE = 6;

const decodeHtmlEntities = value => {
  if (!value) return '';

  return String(value)
    .replace(/&#(\d+);/g, (_match, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
};

const isActiveCaseStudy = item => {
  const status = String(item?.status || '')
    .trim()
    .toLowerCase();
  return status === 'active' || status === 'published';
};

const stripHtml = value => {
  if (!value) return '';
  return decodeHtmlEntities(
    String(value)
    .replace(/<(.|\n)*?>/g, ' ')
  )
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const truncate = (value, maxLength = 180) => {
  if (!value) return '';
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trim()}...`;
};

const formatDate = value => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const dateToTime = value => {
  if (!value) return 0;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 0;
  return date.getTime();
};

const CaseStudyCard = ({ card }) => (
  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_-30px_rgba(0,0,0,0.65)]">
    <div className="relative h-52 bg-slate-100">
      {card.coverImage ? (
        <img className="h-full w-full object-cover" src={card.coverImage} alt={card.title} />
      ) : (
        <div className="grid h-full place-items-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          No image
        </div>
      )}
      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-700">
        {card.status}
      </span>
    </div>

    <div className="flex flex-1 flex-col gap-3 p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
        {card.createdAt || 'Date unavailable'}
      </p>
      <h2 className="line-clamp-3 break-words text-lg font-semibold leading-snug text-slate-900">
        {card.title}
      </h2>
      <p className="line-clamp-3 min-h-[66px] break-words text-sm leading-relaxed text-slate-600">
        {card.excerpt || 'No summary available.'}
      </p>

      <Link
        to={`/case-studies/${card.id}`}
        className="mt-auto inline-flex w-fit rounded-full bg-[#0f7a24] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
      >
        Read Case Study
      </Link>
    </div>
  </article>
);

const CaseStudies = () => {
  const [caseStudies, setCaseStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let isMounted = true;

    const loadCaseStudies = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/case-studies', { params: { limit: 100 } });
        const items = Array.isArray(data?.data) ? data.data : [];
        if (isMounted) {
          setCaseStudies(items.filter(isActiveCaseStudy));
        }
      } catch {
        if (isMounted) {
          setCaseStudies([]);
          setError('Unable to load case studies right now.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadCaseStudies();

    return () => {
      isMounted = false;
    };
  }, []);

  const cards = useMemo(
    () =>
      [...caseStudies]
        .sort((a, b) => dateToTime(b?.createdAt) - dateToTime(a?.createdAt))
        .map(item => {
        const title = stripHtml(item?.title) || 'Untitled Case Study';
        const excerptSource =
          stripHtml(item?.abstract) || stripHtml(item?.introduction) || stripHtml(item?.discussion);
        const coverImage = item?.result?.images?.[0]?.url || '';
        return {
          id: item?._id,
          title,
          excerpt: truncate(excerptSource, 190),
          status: item?.status || 'active',
          createdAt: formatDate(item?.createdAt),
          coverImage,
        };
      }),
    [caseStudies]
  );
  const recentCards = useMemo(() => cards.slice(0, RECENT_ITEMS_COUNT), [cards]);
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(cards.length / ALL_CASE_STUDIES_PAGE_SIZE)),
    [cards.length]
  );
  const currentPageCards = useMemo(() => {
    const start = (currentPage - 1) * ALL_CASE_STUDIES_PAGE_SIZE;
    return cards.slice(start, start + ALL_CASE_STUDIES_PAGE_SIZE);
  }, [cards, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [cards.length]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const loadingBar = (
    <div className="mt-8 flex items-center justify-center">
      <div className="h-2 w-full max-w-[320px] overflow-hidden rounded-full bg-slate-200">
        <div className="h-full w-2/3 animate-pulse rounded-full bg-slate-400/60" />
      </div>
    </div>
  );

  return (
    <section className="bg-[#f3f1ec] text-slate-900">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1a6d27] via-[#1f8f35] to-[#6ebe3a] p-8 text-white shadow-[0_28px_70px_-45px_rgba(0,0,0,0.8)] sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/80">NIT Research</p>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Case Studies</h1>
          <p className="mt-3 max-w-2xl text-sm text-white/90 sm:text-base">
            Explore active research case studies with methodology, observations, data analysis, and outcomes.
          </p>
        </div>

        {loading && loadingBar}
        {!loading && error && (
          <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>
        )}
        {!loading && !error && cards.length === 0 && (
          <p className="mt-8 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-500">
            No case studies found.
          </p>
        )}

        {!loading && !error && cards.length > 0 && (
          <div className="mt-10 space-y-10">
            <div>
              <div className="mb-5 flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold text-slate-900 sm:text-2xl">Recent Uploaded Case Studies</h2>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Latest {recentCards.length}
                </span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {recentCards.map(card => (
                  <CaseStudyCard key={`recent-${card.id}`} card={card} />
                ))}
              </div>
            </div>

            <div id="all-case-studies">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-semibold text-slate-900 sm:text-2xl">All Case Studies</h2>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Page {currentPage} of {totalPages}
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {currentPageCards.map(card => (
                  <CaseStudyCard key={`all-${card.id}`} card={card} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Prev
                  </button>

                  {Array.from({ length: totalPages }, (_, index) => index + 1).map(page => {
                    const isActive = page === currentPage;
                    return (
                      <button
                        key={`page-${page}`}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`h-9 min-w-9 rounded-full px-3 text-xs font-semibold ${
                          isActive
                            ? 'bg-[#0f7a24] text-white'
                            : 'border border-slate-300 bg-white text-slate-700 hover:border-[#0f7a24] hover:text-[#0f7a24]'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default CaseStudies;
