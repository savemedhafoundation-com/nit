import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import SEO from '../components/SEO';
import { CASE_STUDY_READ_TIMEOUT_MS, getCaseStudySection, getCaseStudySectionLabel, getCaseStudiesPath } from '../utils/caseStudySections';
import { wrapCaseStudyTables } from '../utils/caseStudyRichContent';
import { MEDICAL_ORGANIZATION_ID, normalizeUrl, truncateDescription } from '../utils/seo';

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
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
};

const hasHtmlContent = value => stripHtml(value).length > 0;
const hasTables = tables => Array.isArray(tables) && tables.length > 0;
const hasGraphs = graphs => Array.isArray(graphs) && graphs.length > 0;
const hasImages = images => Array.isArray(images) && images.length > 0;
const truncateText = (value, maxLength) => {
  if (!value) return '';
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trim()}...`;
};
const inlineImageTokenPattern = /\bimage\s*(\d+)\b/gi;

const escapeHtmlAttribute = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const renderInlineImageMarkup = (tokenIndex, image) => {
  if (!image?.url) return `image${tokenIndex}`;

  const caption = String(image?.caption || '').trim();
  const altText = String(image?.altText || caption || `Result image ${tokenIndex}`).trim();
  const safeUrl = escapeHtmlAttribute(image.url);
  const safeAlt = escapeHtmlAttribute(altText);
  const safeCaption = escapeHtmlAttribute(caption);

  return `
    <figure class="case-study-inline-image">
      <img src="${safeUrl}" alt="${safeAlt}" loading="lazy" decoding="async" />
      ${caption ? `<figcaption>${safeCaption}</figcaption>` : ''}
    </figure>
  `;
};

const injectInlineImages = (html, images) => {
  if (!hasHtmlContent(html) || !Array.isArray(images) || images.length === 0) return html;

  return String(html).replace(inlineImageTokenPattern, (_match, indexText) => {
    const tokenIndex = Number(indexText);
    const imageIndex = tokenIndex - 1;
    const image = images[imageIndex];
    return renderInlineImageMarkup(tokenIndex, image);
  });
};

const formatDate = value => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const buildGraphRows = graph => {
  const datasets = Array.isArray(graph?.datasets) ? graph.datasets : [];
  const headers = ['Label', ...datasets.map(dataset => dataset?.label || 'Series')];
  const labels = Array.isArray(graph?.labels) ? graph.labels : [];
  const maxDataLength = Math.max(0, ...datasets.map(dataset => dataset?.data?.length || 0), labels.length);

  const rows = Array.from({ length: maxDataLength }, (_, index) => [
    labels[index] ?? `Point ${index + 1}`,
    ...datasets.map(dataset => dataset?.data?.[index] ?? ''),
  ]);

  return { headers, rows };
};

const GraphBars = ({ graph }) => {
  const firstNumericDataset = (Array.isArray(graph?.datasets) ? graph.datasets : []).find(dataset =>
    Array.isArray(dataset?.data) && dataset.data.some(item => Number.isFinite(Number(item)))
  );

  const points = useMemo(() => {
    if (!firstNumericDataset) return [];
    const labels = Array.isArray(graph?.labels) ? graph.labels : [];
    const list = Array.isArray(firstNumericDataset.data) ? firstNumericDataset.data : [];
    return list
      .map((item, index) => ({
        label: labels[index] || `Point ${index + 1}`,
        value: Number(item),
      }))
      .filter(item => Number.isFinite(item.value));
  }, [firstNumericDataset, graph?.labels]);

  if (!firstNumericDataset || points.length === 0) return null;

  const maxValue = Math.max(...points.map(item => item.value), 1);

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
        Quick Visual ({firstNumericDataset.label || 'Series'})
      </p>
      <div className="mt-3 space-y-2">
        {points.map(point => {
          const width = `${Math.max(4, (point.value / maxValue) * 100)}%`;
          return (
            <div key={`${point.label}-${point.value}`} className="grid min-w-0 grid-cols-[minmax(0,80px)_minmax(0,1fr)_48px] items-center gap-2 sm:grid-cols-[110px_minmax(0,1fr)_70px] sm:gap-3">
              <span className="truncate text-xs font-semibold text-slate-600">{point.label}</span>
              <div className="h-2 rounded-full bg-slate-200">
                <div className="h-2 rounded-full bg-gradient-to-r from-[#0f7a24] to-[#79c944]" style={{ width }} />
              </div>
              <span className="break-words text-right text-xs font-semibold text-slate-500">{point.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ── Inline section blocks (no individual cards) ── */

const RichSection = ({ sectionId, title, value, inlineImages }) => {
  const renderedValue = useMemo(() => {
    if (!hasHtmlContent(value)) return '';
    return wrapCaseStudyTables(injectInlineImages(value, inlineImages), title);
  }, [value, inlineImages, title]);

  if (!hasHtmlContent(value)) return null;

  return (
    <div id={sectionId} className="case-study-anchor min-w-0 px-4 py-6 sm:px-8">
      <h2 className="mb-3 text-base font-semibold uppercase tracking-[0.12em] text-[#0f7a24]">{title}</h2>
      <div
        className="case-study-rich text-slate-700"
        dangerouslySetInnerHTML={{ __html: renderedValue }}
      />
    </div>
  );
};

const DataTable = ({ sectionId, title, tables }) => {
  if (!Array.isArray(tables) || tables.length === 0) return null;
  return (
    <div id={sectionId} className="case-study-anchor min-w-0 px-4 py-6 sm:px-8">
      <h2 className="mb-4 text-base font-semibold uppercase tracking-[0.12em] text-[#0f7a24]">{title}</h2>
      <div className="space-y-5">
        {tables.map((table, index) => {
          const headers = Array.isArray(table?.headers) ? table.headers : [];
          const rows = Array.isArray(table?.rows) ? table.rows : [];
          const key = `${title}-${index}`;
          return (
            <div key={key} className="min-w-0 overflow-hidden rounded-xl border border-slate-200">
              <div className="case-study-table-scroll" role="region" aria-label={`${title}, table ${index + 1}`} tabIndex={0}>
                <table className="case-study-table w-full border-collapse text-sm">
                  {headers.length > 0 && (
                    <thead className="bg-slate-50">
                      <tr>
                        {headers.map((header, headerIndex) => (
                          <th key={`${key}-h-${headerIndex}`} className="border-b border-slate-200 px-4 py-3 text-left font-semibold text-slate-700">
                            {header || `Column ${headerIndex + 1}`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {rows.length > 0 ? (
                      rows.map((row, rowIndex) => (
                        <tr key={`${key}-r-${rowIndex}`} className="odd:bg-white even:bg-slate-50/50">
                          {(Array.isArray(row) ? row : []).map((cell, cellIndex) => (
                            <td key={`${key}-c-${rowIndex}-${cellIndex}`} className="border-b border-slate-100 px-4 py-3 text-slate-700">
                              {cell || '-'}
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="px-4 py-3 text-sm text-slate-500">No row data.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const GraphSection = ({ sectionId, graphs }) => {
  if (!Array.isArray(graphs) || graphs.length === 0) return null;

  return (
    <div id={sectionId} className="case-study-anchor min-w-0 px-4 py-6 sm:px-8">
      <h2 className="mb-4 text-base font-semibold uppercase tracking-[0.12em] text-[#0f7a24]">Data Analysis Graphs</h2>
      <div className="space-y-6">
        {graphs.map((graph, index) => {
          const { headers, rows } = buildGraphRows(graph);
          const graphName = stripHtml(graph?.title) || `Graph ${index + 1}`;
          return (
            <article key={`${graphName}-${index}`} className="min-w-0 rounded-xl border border-slate-200 p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-800">{graphName}</h3>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  {graph?.type || 'bar'}
                </span>
              </div>

              <GraphBars graph={graph} />

              <div className="case-study-table-scroll mt-4 rounded-xl border border-slate-200" role="region" aria-label={`${graphName} data`} tabIndex={0}>
                <table className="case-study-table w-full border-collapse text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      {headers.map((header, headerIndex) => (
                        <th key={`${graphName}-h-${headerIndex}`} className="border-b border-slate-200 px-4 py-3 text-left font-semibold text-slate-700">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, rowIndex) => (
                      <tr key={`${graphName}-r-${rowIndex}`} className="odd:bg-white even:bg-slate-50/50">
                        {row.map((cell, cellIndex) => (
                          <td key={`${graphName}-c-${rowIndex}-${cellIndex}`} className="border-b border-slate-100 px-4 py-3 text-slate-700">
                            {String(cell ?? '') || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

const ImagesSection = ({ sectionId, images }) => {
  if (!Array.isArray(images) || images.length === 0) return null;

  return (
    <div id={sectionId} className="case-study-anchor min-w-0 px-4 py-6 sm:px-8">
      <h2 className="mb-4 text-base font-semibold uppercase tracking-[0.12em] text-[#0f7a24]">Result Images</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((image, index) => (
          <figure key={`${image?.publicId || image?.url || index}`} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <div className="h-44">
              <img
                className="h-full w-full object-cover"
                src={image?.url}
                alt={image?.altText || image?.caption || `Result image ${index + 1}`}
                loading="lazy"
                decoding="async"
              />
            </div>
            {(image?.caption || image?.altText) && (
              <figcaption className="px-3 py-2 text-xs text-slate-600">
                {image?.caption || image?.altText}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  );
};

/* ── Page ── */

const Divider = () => <hr className="mx-4 border-slate-100 sm:mx-8" />;

const CaseStudyDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [caseStudy, setCaseStudy] = useState(null);
  const [status, setStatus] = useState({ loading: true, error: '' });
  const [activeSectionId, setActiveSectionId] = useState('');
  const [shareNote, setShareNote] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadCaseStudy = async () => {
      setStatus({ loading: true, error: '' });
      setCaseStudy(null);
      try {
        const { data } = await api.get(`/case-studies/${id}`, { timeout: CASE_STUDY_READ_TIMEOUT_MS });
        if (!isActiveCaseStudy(data)) {
          if (isMounted) {
            setCaseStudy(null);
            setStatus({ loading: false, error: 'This case study is not active yet.' });
          }
          return;
        }
        if (isMounted) {
          setCaseStudy(data);
          setStatus({ loading: false, error: '' });
        }
      } catch {
        if (isMounted) {
          setCaseStudy(null);
          setStatus({ loading: false, error: 'Unable to load this case study right now.' });
        }
      }
    };

    if (!id) {
      setStatus({ loading: false, error: 'Missing case study id.' });
      return undefined;
    }

    loadCaseStudy();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const title = stripHtml(caseStudy?.title) || 'Case Study';
  const studySection = getCaseStudySection(caseStudy ? caseStudy.section : searchParams.get('section'));
  const sectionLabel = getCaseStudySectionLabel(studySection);
  const caseStudiesPath = getCaseStudiesPath(studySection);
  const seoTitle = title === 'Case Study' ? 'Patient Success Story | NIT Care' : `${truncateText(title, 65)} | NIT Care`;
  const seoImage = caseStudy?.result?.images?.[0]?.url || caseStudy?.images?.[0]?.url || '';
  const seoPath = id ? `/case-studies/${id}` : '/case-studies';
  const seoDescription = truncateDescription(
    stripHtml(caseStudy?.abstract) ||
      stripHtml(caseStudy?.introduction) ||
      stripHtml(caseStudy?.discussion) ||
      'Review this Natural Immunotherapy case study and its documented observations, methodology, and outcomes.'
  );
  const caseStudySchema = caseStudy
    ? {
        '@type': 'Article',
        headline: title,
        description: seoDescription,
        url: normalizeUrl(seoPath),
        image: seoImage ? [normalizeUrl(seoImage)] : undefined,
        datePublished: caseStudy.createdAt,
        dateModified: caseStudy.updatedAt || caseStudy.createdAt,
        author: { '@id': MEDICAL_ORGANIZATION_ID },
        publisher: { '@id': MEDICAL_ORGANIZATION_ID },
      }
    : null;
  const createdDate = formatDate(caseStudy?.createdAt);
  const shareUrl = useMemo(() => {
    if (typeof window !== 'undefined') return window.location.href;
    return id ? `/case-studies/${id}` : '/case-studies';
  }, [id]);
  const shareText = `Check out this case study: ${title}`;
  const shareLinks = useMemo(
    () => [
      {
        label: 'WhatsApp',
        href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
      },
      {
        label: 'Facebook',
        href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      },
      {
        label: 'X',
        href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
      },
      {
        label: 'LinkedIn',
        href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      },
      {
        label: 'Telegram',
        href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
      },
      {
        label: 'Email',
        href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
      },
    ],
    [shareText, shareUrl, title]
  );
  const sections = useMemo(() => {
    if (!caseStudy) return [];

    const allSections = [
      { id: 'abstract', title: 'Abstract', type: 'rich', value: caseStudy.abstract },
      { id: 'introduction', title: 'Introduction', type: 'rich', value: caseStudy.introduction },
      { id: 'keywords', title: 'Keywords', type: 'rich', value: caseStudy.keywords },
      { id: 'review-of-literature', title: 'Review of Literature', type: 'rich', value: caseStudy.reviewOfLiterature },
      { id: 'research-gap', title: 'Research Gap', type: 'rich', value: caseStudy.researchGap },
      { id: 'research-objectives', title: 'Research Objectives', type: 'rich', value: caseStudy.researchObjectives },
      { id: 'research-questions', title: 'Research Questions', type: 'rich', value: caseStudy.researchQuestions },
      { id: 'research-hypothesis', title: 'Research Hypothesis', type: 'rich', value: caseStudy.researchHypothesis },
      { id: 'case-description', title: 'Case Description', type: 'rich', value: caseStudy.caseDescription },
      { id: 'methodology', title: 'Methodology', type: 'rich', value: caseStudy?.methodology?.content },
      { id: 'methodology-tables', title: 'Methodology Tables', type: 'table', tables: caseStudy?.methodology?.tables },
      { id: 'observation', title: 'Observation', type: 'rich', value: caseStudy?.observation?.content },
      { id: 'observation-tables', title: 'Observation Tables', type: 'table', tables: caseStudy?.observation?.tables },
      { id: 'data-analysis', title: 'Data Analysis', type: 'rich', value: caseStudy?.dataAnalysis?.content },
      { id: 'data-analysis-tables', title: 'Data Analysis Tables', type: 'table', tables: caseStudy?.dataAnalysis?.tables },
      { id: 'data-analysis-graphs', title: 'Data Analysis Graphs', type: 'graph', graphs: caseStudy?.dataAnalysis?.graphs },
      { id: 'result', title: 'Result', type: 'rich', value: caseStudy?.result?.content },
      { id: 'result-tables', title: 'Result Tables', type: 'table', tables: caseStudy?.result?.tables },
      { id: 'result-images', title: 'Result Images', type: 'image', images: caseStudy?.result?.images },
      { id: 'ethical-consideration', title: 'Ethical Consideration', type: 'rich', value: caseStudy.ethicalConsideration },
      { id: 'discussion', title: 'Discussion', type: 'rich', value: caseStudy.discussion },
      { id: 'expected-outcomes', title: 'Expected Outcomes', type: 'rich', value: caseStudy.expectedOutcomes },
      { id: 'scientific-significance', title: 'Scientific Significance', type: 'rich', value: caseStudy.scientificSignificance },
      { id: 'limitation', title: 'Limitation', type: 'rich', value: caseStudy.limitation },
      { id: 'place-of-research', title: 'Place of Research', type: 'rich', value: caseStudy.placeOfResearch },
      { id: 'conclusion', title: 'Conclusion', type: 'rich', value: caseStudy.conclusion },
    ];

    return allSections.filter(section => {
      if (section.type === 'rich') return hasHtmlContent(section.value);
      if (section.type === 'table') return hasTables(section.tables);
      if (section.type === 'graph') return hasGraphs(section.graphs);
      if (section.type === 'image') return hasImages(section.images);
      return false;
    });
  }, [caseStudy]);

  useEffect(() => {
    if (!sections.length) {
      setActiveSectionId('');
      return undefined;
    }

    setActiveSectionId(sections[0].id);
    const observer = new IntersectionObserver(
      entries => {
        const visibleSections = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visibleSections[0]?.target?.id) {
          setActiveSectionId(visibleSections[0].target.id);
        }
      },
      {
        rootMargin: '-120px 0px -60% 0px',
        threshold: [0.1, 0.25, 0.5, 0.75],
      }
    );

    sections.forEach(section => {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [sections]);

  const scrollToSection = sectionId => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    setActiveSectionId(sectionId);
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShareMore = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      setShareNote('Share menu is not supported on this browser.');
      return;
    }

    try {
      await navigator.share({ title, text: shareText, url: shareUrl });
      setShareNote('Opened your device share menu.');
    } catch {
      setShareNote('');
    }
  };

  const handleCopyLink = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setShareNote('Clipboard is not supported on this browser.');
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareNote('Link copied.');
    } catch {
      setShareNote('Unable to copy link.');
    }
  };

  return (
    <section className="bg-[#f3f1ec] text-slate-900">
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonical={seoPath}
        image={seoImage}
        imageAlt={title}
        type="article"
        schema={caseStudySchema}
      />
      <style>{`
        .case-study-rich {
          overflow-wrap: anywhere;
          min-width: 0;
          max-width: 100%;
        }
        .case-study-table-scroll {
          min-width: 0;
          max-width: 100%;
          overflow-x: auto;
          overscroll-behavior-x: contain;
        }
        .case-study-table-scroll:focus-visible {
          outline: 2px solid #0f7a24;
          outline-offset: -2px;
        }
        .case-study-rich p {
          margin: 0.5rem 0;
          line-height: 1.7;
        }
        .case-study-rich ul {
          list-style: disc;
          padding-left: 1.2rem;
        }
        .case-study-rich ol {
          list-style: decimal;
          padding-left: 1.2rem;
        }
        .case-study-rich .case-study-table-scroll {
          margin-top: 0.75rem;
          margin-bottom: 0.75rem;
        }
        .case-study-rich table {
          width: 100%;
          border-collapse: collapse;
        }
        .case-study-rich th,
        .case-study-rich td {
          border: 1px solid #d7dce2;
          padding: 0.5rem;
          vertical-align: top;
        }
        .case-study-rich th,
        .case-study-rich td,
        .case-study-table th,
        .case-study-table td {
          overflow-wrap: anywhere;
          vertical-align: top;
        }
        @media (max-width: 639px) {
          .case-study-rich th,
          .case-study-rich td,
          .case-study-table th,
          .case-study-table td {
            min-width: 7rem;
            padding: 0.625rem;
          }
        }
        .case-study-rich .case-study-inline-image {
          margin: 0.9rem 0;
          border: 1px solid #d7dce2;
          border-radius: 0.75rem;
          overflow: hidden;
          background: #f8fafc;
        }
        .case-study-rich .case-study-inline-image img {
          display: block;
          width: 100%;
          max-height: 420px;
          object-fit: contain;
          background: #eef2f7;
        }
        .case-study-rich .case-study-inline-image figcaption {
          padding: 0.5rem 0.75rem;
          font-size: 0.75rem;
          color: #64748b;
        }
        .case-study-anchor {
          scroll-margin-top: 104px;
        }
        .case-study-scroll-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .case-study-scroll-hidden::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      `}</style>

      <div className="mx-auto w-full max-w-[1800px] px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#0f7a24]">
                Home
              </Link>
            </li>
            <li className="text-slate-400">/</li>
            <li>
              <Link to={caseStudiesPath} className="hover:text-[#0f7a24]">
                Case Studies
              </Link>
            </li>
            <li className="text-slate-400">/</li>
            <li className="text-slate-700">Details</li>
          </ol>
        </nav>

        <div className="mt-6 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f7a24] via-[#1f8f35] to-[#7ac93c] p-8 text-white shadow-[0_24px_60px_-35px_rgba(0,0,0,0.7)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">NIT Research Case Study</p>
          <h1 className="mt-3 text-2xl font-semibold sm:text-4xl break-words overflow-wrap-anywhere">{title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/85">
            <span>{createdDate || 'Date unavailable'}</span>
            <span className="h-1 w-1 rounded-full bg-white/80" />
            <span>{caseStudy?.status || 'draft'}</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/25 bg-white/10 p-3 backdrop-blur">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75">Study Type</p>
              <p className="mt-1 text-sm font-semibold text-white">{sectionLabel}</p>
            </div>
            <div className="rounded-xl border border-white/25 bg-white/10 p-3 backdrop-blur">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75">Affiliation</p>
              <p className="mt-1 text-sm font-semibold text-white">Save Medha Foundation | Natural Immunotherapy (NIT)</p>
            </div>
            <div className="rounded-xl border border-white/25 bg-white/10 p-3 backdrop-blur">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75">Patient Consent</p>
              <p className="mt-1 text-sm font-semibold text-white">Obtained</p>
            </div>
            <div className="rounded-xl border border-white/25 bg-white/10 p-3 backdrop-blur">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75">Conflict of Interest</p>
              <p className="mt-1 text-sm font-semibold text-white">None</p>
            </div>
          </div>
        </div>

        {status.loading && (
          <div className="mt-8 flex items-center justify-center">
            <div className="h-2 w-full max-w-[320px] overflow-hidden rounded-full bg-slate-200">
              <div className="h-full w-2/3 animate-pulse rounded-full bg-slate-400/60" />
            </div>
          </div>
        )}

        {!status.loading && status.error && (
          <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{status.error}</p>
        )}

        {!status.loading && !status.error && caseStudy && (
          <div className="mt-8 grid min-w-0 grid-cols-1 gap-6 lg:h-[calc(100vh-7rem)] lg:grid-cols-[220px_minmax(0,1fr)_220px] lg:items-start">
            <div className="case-study-scroll-hidden min-w-0 rounded-2xl bg-white shadow-sm overflow-hidden lg:col-start-2 lg:h-[calc(100vh-7rem)] lg:overflow-y-auto">
              {sections.map((section, index) => (
                <Fragment key={section.id}>
                  {section.type === 'rich' && (
                    <RichSection
                      sectionId={section.id}
                      title={section.title}
                      value={section.value}
                      inlineImages={caseStudy?.result?.images}
                    />
                  )}
                  {section.type === 'table' && (
                    <DataTable sectionId={section.id} title={section.title} tables={section.tables} />
                  )}
                  {section.type === 'graph' && <GraphSection sectionId={section.id} graphs={section.graphs} />}
                  {section.type === 'image' && <ImagesSection sectionId={section.id} images={section.images} />}
                  {index < sections.length - 1 && <Divider />}
                </Fragment>
              ))}

              <div className="px-4 py-6 sm:px-8">
                <Link
                  to={caseStudiesPath}
                  className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700 hover:border-[#0f7a24] hover:text-[#0f7a24]"
                >
                  Back to Case Studies
                </Link>
              </div>
            </div>

            <aside className="grid gap-4 lg:contents">
              {sections.length > 0 && (
                <div className="case-study-scroll-hidden rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur lg:col-start-3 lg:row-start-1 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Index</p>
                  <ol className="mt-4 space-y-1">
                    {sections.map((section, index) => {
                      const isActive = activeSectionId === section.id;
                      return (
                        <li key={section.id}>
                          <button
                            type="button"
                            onClick={() => scrollToSection(section.id)}
                            className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                              isActive
                                ? 'bg-green-50 text-[#0f7a24]'
                                : 'text-slate-700 hover:bg-slate-100 hover:text-[#0f7a24]'
                            }`}
                          >
                            <span className="mt-0.5 min-w-7 text-xs font-semibold text-slate-500">{index + 1}.</span>
                            <span className="leading-snug">{section.title}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              <div className="case-study-scroll-hidden mt-4 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur lg:col-start-1 lg:row-start-1 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto lg:mt-0">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Share This Case Study</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {shareLinks.map(item => (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-700 transition hover:border-[#0f7a24] hover:text-[#0f7a24]"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleShareMore}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0f7a24] hover:text-[#0f7a24]"
                  >
                    More Apps
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0f7a24] hover:text-[#0f7a24]"
                  >
                    Copy Link
                  </button>
                </div>

                {shareNote && <p className="mt-3 text-xs text-slate-500">{shareNote}</p>}
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
};

export default CaseStudyDetails;
