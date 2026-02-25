import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

const isActiveCaseStudy = item => {
  const status = String(item?.status || '')
    .trim()
    .toLowerCase();
  return status === 'active' || status === 'published';
};

const stripHtml = value => {
  if (!value) return '';
  return String(value)
    .replace(/<(.|\n)*?>/g, ' ')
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

const CaseStudies = () => {
  const [caseStudies, setCaseStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      } catch (_error) {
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
      caseStudies.map(item => {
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
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map(card => (
              <article
                key={card.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_-30px_rgba(0,0,0,0.65)]"
              >
                <div className="relative h-48 bg-slate-100">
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

                <div className="space-y-3 p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    {card.createdAt || 'Date unavailable'}
                  </p>
                  <h2 className="line-clamp-2 text-lg font-semibold text-slate-900">{card.title}</h2>
                  <p className="min-h-[66px] text-sm text-slate-600">{card.excerpt || 'No summary available.'}</p>

                  <Link
                    to={`/case-studies/${card.id}`}
                    className="inline-flex rounded-full bg-[#0f7a24] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
                  >
                    Read Case Study
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default CaseStudies;
