import { useEffect, useRef, useState } from 'react';
import $ from 'jquery';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import SEO from '../components/SEO';
import caseStudyAfterImage from '../assets/photo/1.webp';
import caseStudyBeforeImage from '../assets/photo/1_2.webp';
import {
  CASE_STUDY_SECTIONS,
  CASE_STUDY_READ_TIMEOUT_MS,
  DEFAULT_CASE_STUDY_SECTION,
  getCaseStudySection,
  getCaseStudySectionLabel,
} from '../utils/caseStudySections';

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
        <img
          className="h-full w-full object-cover"
          src={card.coverImage}
          alt={card.title}
          loading="lazy"
          decoding="async"
        />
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
        to={`/case-studies/${card.id}?section=${card.section}`}
        className="mt-auto inline-flex w-fit rounded-full bg-[#0f7a24] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
      >
        Read Case Study
      </Link>
    </div>
  </article>
);

const CaseStudies = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = getCaseStudySection(searchParams.get('section'));
  const sectionLabel = getCaseStudySectionLabel(activeSection);
  const pageParam = Number(searchParams.get('page'));
  const currentPage = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const [retry, setRetry] = useState(0);
  const requestKey = `${activeSection}:${currentPage}:${retry}`;
  const [library, setLibrary] = useState({ key: '', items: [], recent: [], total: 0, pages: 1, error: '' });
  const loading = library.key !== requestKey;
  const error = loading ? '' : library.error;
  const totalPages = loading ? 1 : library.pages;
  const sliderContainerRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const loadCaseStudies = async () => {
      try {
        const [response, recentResponse] = await Promise.all([
          api.get('/case-studies', {
            params: { section: activeSection, page: currentPage, limit: ALL_CASE_STUDIES_PAGE_SIZE },
            timeout: CASE_STUDY_READ_TIMEOUT_MS,
            signal: controller.signal,
          }),
          currentPage === 1 ? Promise.resolve(null) : api.get('/case-studies', {
            params: { section: activeSection, page: 1, limit: RECENT_ITEMS_COUNT },
            timeout: CASE_STUDY_READ_TIMEOUT_MS,
            signal: controller.signal,
          }),
        ]);
        const { data } = response;
        const items = Array.isArray(data?.data) ? data.data : [];
        const pages = Math.max(1, Number(data?.pagination?.pages) || 1);
        if (!isMounted) return;
        if (currentPage > pages) {
          setSearchParams(previous => {
            const next = new URLSearchParams(previous);
            if (pages === 1) next.delete('page');
            else next.set('page', String(pages));
            return next;
          }, { replace: true, preventScrollReset: true });
          return;
        }
        const belongsToSection = item => isActiveCaseStudy(item)
          && getCaseStudySection(item?.section) === activeSection;
        const recent = recentResponse
          ? (Array.isArray(recentResponse.data?.data) ? recentResponse.data.data : [])
          : items.slice(0, RECENT_ITEMS_COUNT);
        setLibrary({
          key: `${activeSection}:${currentPage}:${retry}`,
          items: items.filter(belongsToSection),
          recent: recent.filter(belongsToSection),
          total: Number(data?.pagination?.total) || items.length,
          pages,
          error: '',
        });
      } catch {
        if (isMounted && !controller.signal.aborted) {
          setLibrary({ key: `${activeSection}:${currentPage}:${retry}`, items: [], recent: [], total: 0, pages: 1,
            error: 'Unable to load case studies right now.' });
        }
      }
    };

    loadCaseStudies();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [activeSection, currentPage, retry, setSearchParams]);

  const toCards = items =>
      [...items]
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
          section: getCaseStudySection(item?.section),
        };
      });
  const cards = toCards(library.items);
  const recentCards = toCards(library.recent);

  const selectSection = section => {
    const next = new URLSearchParams(searchParams);
    if (section === DEFAULT_CASE_STUDY_SECTION) next.delete('section');
    else next.set('section', section);
    next.delete('page');
    setSearchParams(next, { preventScrollReset: true });
  };

  const selectPage = page => {
    const next = new URLSearchParams(searchParams);
    if (page === 1) next.delete('page');
    else next.set('page', String(page));
    setSearchParams(next, { preventScrollReset: true });
  };

  useEffect(() => {
    const container = sliderContainerRef.current;
    if (!container) return undefined;

    const $container = $(container);
    const $leftImage = $container.find('[data-before-image]');
    const $line = $container.find('[data-slider-line]');
    const $handle = $container.find('[data-slider-handle]');
    if (!$leftImage.length || !$line.length || !$handle.length) {
      return undefined;
    }

    const ns = '.caseStudiesComparisonSlider';
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    let dragging = false;
    let currentPercent = 50;
    const initialUserSelect = document.body.style.userSelect;

    const setPosition = percent => {
      currentPercent = clamp(percent, 0, 100);
      $leftImage.css('clip-path', `inset(0 ${100 - currentPercent}% 0 0)`);
      $line.css('left', `${currentPercent}%`);
      $handle.css('left', `${currentPercent}%`);
    };

    const readClientX = event => {
      const touch =
        event.originalEvent?.touches?.[0] || event.originalEvent?.changedTouches?.[0];
      if (touch) return touch.clientX;
      return event.clientX;
    };

    const setPositionFromEvent = event => {
      const clientX = readClientX(event);
      if (typeof clientX !== 'number') return;
      const rect = container.getBoundingClientRect();
      if (!rect.width) return;
      const nextPercent = ((clientX - rect.left) / rect.width) * 100;
      setPosition(nextPercent);
    };

    const startDragging = event => {
      dragging = true;
      document.body.style.userSelect = 'none';
      setPositionFromEvent(event);
      event.preventDefault();
    };

    const moveDragging = event => {
      if (!dragging) return;
      setPositionFromEvent(event);
      event.preventDefault();
    };

    const stopDragging = () => {
      dragging = false;
      document.body.style.userSelect = initialUserSelect;
    };

    const handleResize = () => {
      setPosition(currentPercent);
    };

    $container.on(`mousedown${ns} touchstart${ns}`, startDragging);
    $(window).on(`mousemove${ns} touchmove${ns}`, moveDragging);
    $(window).on(`mouseup${ns} touchend${ns} touchcancel${ns}`, stopDragging);
    $(window).on(`resize${ns}`, handleResize);

    setPosition(50);

    return () => {
      stopDragging();
      $container.off(ns);
      $(window).off(ns);
    };
  }, []);

  const loadingBar = (
    <div role="status" aria-label={`Loading ${sectionLabel}`} className="mt-8 flex items-center justify-center">
      <div className="h-2 w-full max-w-[320px] overflow-hidden rounded-full bg-slate-200">
        <div className="h-full w-2/3 animate-pulse rounded-full bg-slate-400/60" />
      </div>
    </div>
  );

  return (
    <section className="bg-[#f3f1ec] text-slate-900">
      <SEO
        title={`${sectionLabel} | NIT Care`}
        description="Real patient case studies and Natural Immunotherapy recovery stories from NIT Care."
        canonical="/case-studies"
        image={caseStudyAfterImage}
      />
      {/* before and after image effect */}
    
        <div
          ref={sliderContainerRef}
          className="relative h-[40vh] min-h-[320px] w-full overflow-hidden  shadow-[0_28px_70px_-45px_rgba(0,0,0,0.8)] sm:h-[52vh]"
        >
          <img
            src={caseStudyAfterImage}
            className="absolute inset-0 h-full w-full object-cover"
            alt="After"
            draggable="false"
            fetchPriority="high"
            decoding="async"
          />
          <img
            src={caseStudyBeforeImage}
            data-before-image
            className="absolute inset-0 z-20 h-full w-full object-cover"
            alt="Before"
            draggable="false"
            fetchPriority="high"
            decoding="async"
            style={{ clipPath: 'inset(0 50% 0 0)' }}
          />

          <div className="absolute inset-0 z-30 bg-black/20" />

          <nav
            aria-label="Breadcrumb"
            className="absolute left-4 top-4 z-50 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 sm:left-6"
          >
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link to="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li className="text-white/50">&gt;</li>
              <li className="text-white">Case Studies</li>
            </ol>
          </nav>

          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center px-4 text-center">
            <p
              className="max-w-5xl text-3xl font-semibold leading-[1.2] text-white sm:text-4xl lg:text-3xl"
              style={{
                textShadow:
                  '0 0 1px rgba(15,122,36,0.96), 0 0 7px rgba(15,122,36,0.76), 0 10px 24px rgba(0,0,0,0.56)',
              }}
            >
              Real Cases. Measurable Recovery. The Science of Natural Immunotherapy in Action.
            </p>
          </div>

          <div
            data-slider-line
            className="pointer-events-none absolute bottom-0 top-0 z-50 w-[3px] -translate-x-1/2 bg-[#ff5f00]"
            style={{ left: '50%' }}
          />
          <button
            type="button"
            aria-label="Drag to compare before and after images"
            data-slider-handle
            className="absolute left-1/2 top-1/3 z-[60] flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-white bg-[#ff5f00] text-xl font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
          >
            <span aria-hidden="true">&harr;</span>
          </button>
        </div>
     

      <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1a6d27] via-[#1f8f35] to-[#6ebe3a] p-8 text-white shadow-[0_28px_70px_-45px_rgba(0,0,0,0.8)] sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/80">NIT Research</p>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Case Studies</h1>
          <p className="mt-3 max-w-2xl text-sm text-white/90 sm:text-base">
            Explore active research case studies with methodology, observations, data analysis, and outcomes.
          </p>
          <div role="group" aria-label="Case study sections" className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {CASE_STUDY_SECTIONS.map(section => (
              <button
                key={section.value}
                type="button"
                aria-pressed={activeSection === section.value}
                aria-controls="case-study-results"
                onClick={() => selectSection(section.value)}
                className={`min-h-12 rounded-2xl border px-5 py-3 text-left text-sm font-semibold leading-relaxed transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-center ${
                  activeSection === section.value
                    ? 'border-white bg-white text-[#176b27] shadow-sm'
                    : 'border-white/60 bg-white/5 text-white hover:bg-white/15'
                }`}
              >
                {section.label}
              </button>
            ))}
          </div>
        </div>

        <div id="case-study-results" aria-busy={loading} aria-label={sectionLabel}>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold sm:text-2xl">{sectionLabel}</h2>
          {!loading && !error && <p className="text-sm text-slate-500">{library.total} published {library.total === 1 ? 'study' : 'studies'}</p>}
        </div>
        {loading && loadingBar}
        {!loading && error && (
          <div role="alert" className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            <p>{error}</p>
            <button type="button" className="mt-3 rounded-full border border-red-300 px-4 py-2" onClick={() => setRetry(value => value + 1)}>Try again</button>
          </div>
        )}
        {!loading && !error && cards.length === 0 && (
          <p className="mt-8 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-500">
            No published case studies in this section yet.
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
                {cards.map(card => (
                  <CaseStudyCard key={`all-${card.id}`} card={card} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectPage(Math.max(1, currentPage - 1))}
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
                        onClick={() => selectPage(page)}
                        aria-current={isActive ? 'page' : undefined}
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
                    onClick={() => selectPage(Math.min(totalPages, currentPage + 1))}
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
      </div>
    </section>
  );
};

export default CaseStudies;
