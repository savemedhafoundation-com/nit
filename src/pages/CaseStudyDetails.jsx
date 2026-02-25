import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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

const hasHtmlContent = value => stripHtml(value).length > 0;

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

  const labels = Array.isArray(graph?.labels) ? graph.labels : [];
  const points = useMemo(() => {
    if (!firstNumericDataset) return [];
    const list = Array.isArray(firstNumericDataset.data) ? firstNumericDataset.data : [];
    return list
      .map((item, index) => ({
        label: labels[index] || `Point ${index + 1}`,
        value: Number(item),
      }))
      .filter(item => Number.isFinite(item.value));
  }, [firstNumericDataset, labels]);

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
            <div key={`${point.label}-${point.value}`} className="grid grid-cols-[110px_1fr_70px] items-center gap-3">
              <span className="truncate text-xs font-semibold text-slate-600">{point.label}</span>
              <div className="h-2 rounded-full bg-slate-200">
                <div className="h-2 rounded-full bg-gradient-to-r from-[#0f7a24] to-[#79c944]" style={{ width }} />
              </div>
              <span className="text-right text-xs font-semibold text-slate-500">{point.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const RichSection = ({ title, value }) => {
  if (!hasHtmlContent(value)) return null;
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <div className="case-study-rich mt-3 text-slate-700" dangerouslySetInnerHTML={{ __html: value }} />
    </section>
  );
};

const DataTable = ({ title, tables }) => {
  if (!Array.isArray(tables) || tables.length === 0) return null;
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <div className="mt-4 space-y-5">
        {tables.map((table, index) => {
          const headers = Array.isArray(table?.headers) ? table.headers : [];
          const rows = Array.isArray(table?.rows) ? table.rows : [];
          const key = `${title}-${index}`;
          return (
            <div key={key} className="overflow-hidden rounded-xl border border-slate-200">
              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse text-sm">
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
    </section>
  );
};

const GraphSection = ({ graphs }) => {
  if (!Array.isArray(graphs) || graphs.length === 0) return null;

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">Data Analysis Graphs</h2>
      <div className="mt-4 space-y-6">
        {graphs.map((graph, index) => {
          const { headers, rows } = buildGraphRows(graph);
          const graphName = stripHtml(graph?.title) || `Graph ${index + 1}`;
          return (
            <article key={`${graphName}-${index}`} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-800">{graphName}</h3>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  {graph?.type || 'bar'}
                </span>
              </div>

              <GraphBars graph={graph} />

              <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full border-collapse text-sm">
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
    </section>
  );
};

const ImagesSection = ({ images }) => {
  if (!Array.isArray(images) || images.length === 0) return null;

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">Result Images</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((image, index) => (
          <figure key={`${image?.publicId || image?.url || index}`} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <div className="h-44">
              <img
                className="h-full w-full object-cover"
                src={image?.url}
                alt={image?.altText || image?.caption || `Result image ${index + 1}`}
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
    </section>
  );
};

const CaseStudyDetails = () => {
  const { id } = useParams();
  const [caseStudy, setCaseStudy] = useState(null);
  const [status, setStatus] = useState({ loading: true, error: '' });

  useEffect(() => {
    let isMounted = true;

    const loadCaseStudy = async () => {
      setStatus({ loading: true, error: '' });
      try {
        const { data } = await api.get(`/case-studies/${id}`);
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
      } catch (_error) {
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
  const createdDate = formatDate(caseStudy?.createdAt);

  return (
    <section className="bg-[#f3f1ec] text-slate-900">
      <style>{`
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
        .case-study-rich table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 0.75rem;
          margin-bottom: 0.75rem;
        }
        .case-study-rich th,
        .case-study-rich td {
          border: 1px solid #d7dce2;
          padding: 0.5rem;
          vertical-align: top;
        }
      `}</style>

      <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#0f7a24]">
                Home
              </Link>
            </li>
            <li className="text-slate-400">/</li>
            <li>
              <Link to="/case-studies" className="hover:text-[#0f7a24]">
                Case Studies
              </Link>
            </li>
            <li className="text-slate-400">/</li>
            <li className="text-slate-700">Details</li>
          </ol>
        </nav>

        <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#0f7a24] via-[#1f8f35] to-[#7ac93c] p-8 text-white shadow-[0_24px_60px_-35px_rgba(0,0,0,0.7)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">NIT Research Case Study</p>
          <h1 className="mt-3 text-2xl font-semibold sm:text-4xl">{title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/85">
            <span>{createdDate || 'Date unavailable'}</span>
            <span className="h-1 w-1 rounded-full bg-white/80" />
            <span>{caseStudy?.status || 'draft'}</span>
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
          <div className="mt-8 space-y-6">
            <RichSection title="Abstract" value={caseStudy.abstract} />
            <RichSection title="Introduction" value={caseStudy.introduction} />
            <RichSection title="Keywords" value={caseStudy.keywords} />
            <RichSection title="Review of Literature" value={caseStudy.reviewOfLiterature} />
            <RichSection title="Research Gap" value={caseStudy.researchGap} />
            <RichSection title="Research Objectives" value={caseStudy.researchObjectives} />
            <RichSection title="Research Questions" value={caseStudy.researchQuestions} />
            <RichSection title="Research Hypothesis" value={caseStudy.researchHypothesis} />
            <RichSection title="Case Description" value={caseStudy.caseDescription} />

            <RichSection title="Methodology" value={caseStudy?.methodology?.content} />
            <DataTable title="Methodology Tables" tables={caseStudy?.methodology?.tables} />

            <RichSection title="Observation" value={caseStudy?.observation?.content} />
            <DataTable title="Observation Tables" tables={caseStudy?.observation?.tables} />

            <RichSection title="Data Analysis" value={caseStudy?.dataAnalysis?.content} />
            <DataTable title="Data Analysis Tables" tables={caseStudy?.dataAnalysis?.tables} />
            <GraphSection graphs={caseStudy?.dataAnalysis?.graphs} />

            <RichSection title="Result" value={caseStudy?.result?.content} />
            <DataTable title="Result Tables" tables={caseStudy?.result?.tables} />
            <ImagesSection images={caseStudy?.result?.images} />

            <RichSection title="Ethical Consideration" value={caseStudy.ethicalConsideration} />
            <RichSection title="Discussion" value={caseStudy.discussion} />
            <RichSection title="Expected Outcomes" value={caseStudy.expectedOutcomes} />
            <RichSection title="Scientific Significance" value={caseStudy.scientificSignificance} />
            <RichSection title="Limitation" value={caseStudy.limitation} />
            <RichSection title="Place of Research" value={caseStudy.placeOfResearch} />
            <RichSection title="Conclusion" value={caseStudy.conclusion} />

            <div className="pt-2">
              <Link
                to="/case-studies"
                className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
              >
                Back to Case Studies
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default CaseStudyDetails;
