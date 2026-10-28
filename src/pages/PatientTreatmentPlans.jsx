import { useCallback, useEffect, useState } from 'react';
import { getPatientTreatmentPlans, getPatientTreatmentVersions } from '../services/api';
import SEO from '../components/SEO';

function PlanRecord({ record, historical = false }) {
  const content = record.content;
  const today = new Date().toISOString().slice(0, 10);
  const status = content.status === 'discontinued' ? 'Discontinued' : content.startsOn > today ? 'Scheduled' : content.endsOn && content.endsOn < today ? 'Ended' : 'Active';
  return <article className="space-y-4 rounded-xl border border-slate-200 p-5" aria-label={`${historical ? 'Historical' : 'Current'} signed version ${record.version}`}>
    <header><h3 className="text-lg font-semibold">{content.title}</h3><p className="text-sm font-medium text-emerald-800">{historical ? 'Historical record' : status} · Version {record.version}</p><p className="text-sm text-slate-600">Signed by {record.signerName} on {new Date(record.signedAt).toLocaleString()}</p></header>
    {record.authorName && <p className="text-sm text-slate-600">Draft authored by {record.authorName}</p>}
    <dl className="grid gap-3 sm:grid-cols-2"><div><dt className="text-sm text-slate-500">Start date</dt><dd>{content.startsOn}</dd></div><div><dt className="text-sm text-slate-500">End date</dt><dd>{content.endsOn || 'Not specified'}</dd></div></dl>
    {content.status === 'discontinued' && <p className="rounded-lg bg-amber-50 p-3">This plan has been discontinued. Reason: {content.stopReason}</p>}
    {historical && <p className="text-sm text-slate-600">This is an earlier signed record. Refer to the current plan and your care team for current instructions.</p>}
    <section><h4 className="font-semibold">Nutrition guidance</h4><p className="whitespace-pre-wrap break-words">{content.nutrition || 'No nutrition guidance recorded.'}</p></section>
    {content.items.length > 0 && <section><h4 className="font-semibold">Boosters and supplements</h4><ul className="mt-3 space-y-4">{content.items.map((item, index) => <li key={index} className="rounded-lg bg-slate-50 p-4"><h5 className="font-semibold">{item.name} ({item.kind})</h5><dl className="mt-2 grid grid-cols-2 gap-2 text-sm">{Object.entries({ Dose: `${item.dose} ${item.unit}`, Route: item.route, Frequency: item.frequency, Duration: item.duration }).map(([label, value]) => <div key={label}><dt className="text-slate-500">{label}</dt><dd>{value}</dd></div>)}</dl>{item.instructions && <p className="mt-3 whitespace-pre-wrap break-words">{item.instructions}</p>}</li>)}</ul></section>}
    {Object.entries({ 'Concurrent treatments': content.concurrentTreatments, 'Adverse events': content.adverseEvents, Notes: content.notes }).map(([label, value]) => value && <section key={label}><h4 className="font-semibold">{label}</h4><p className="whitespace-pre-wrap break-words">{value}</p></section>)}
    <p className="text-sm text-slate-500">Version reason: {record.amendmentReason}</p>
  </article>;
}

function VersionHistory({ plan }) {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getPatientTreatmentVersions(plan._id, page, controller.signal).then(result => { if (!controller.signal.aborted) setData(result); }).catch(() => { if (!controller.signal.aborted) setError('Unable to load signed version history. Please retry.'); });
    return () => controller.abort();
  }, [plan._id, page, attempt]);
  return <section className="mt-4 space-y-3" aria-label="Treatment version history"><h4 className="font-semibold">Signed version history</h4>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p role="status">Loading signed versions…</p>}
    {data?.data.map(record => <details key={record._id} className="rounded-xl border border-slate-200 p-3"><summary className="cursor-pointer font-medium">Version {record.version}{record.version === data.currentVersion ? ' — current signed version' : ' — historical'} · {record.signerName}</summary><PlanRecord record={record} historical={record.version !== data.currentVersion} /></details>)}
    {data && <div className="flex items-center gap-4"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous versions</button><span>Page {page} of {Math.max(1, data.pagination.pages)}</span><button type="button" disabled={page >= data.pagination.pages} onClick={() => setPage(page + 1)}>Next versions</button></div>}
    <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }} className="underline">Refresh versions</button>
  </section>;
}

export default function PatientTreatmentPlans() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const load = useCallback(async signal => {
    setLoading(true); setError('');
    try { const result = await getPatientTreatmentPlans(page, signal); if (!signal?.aborted) setData(result); }
    catch { if (!signal?.aborted) setError('Unable to load your signed treatment plans. Please retry.'); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [page]);
  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort(); }, [load]);
  return <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
    <SEO title="My Treatment Plans | NIT Care" canonical="/dashboard/treatment-plans" noIndex />
    <header><h2 className="text-xl font-semibold">My treatment plans</h2><p className="mt-2 text-sm text-slate-600">Plans signed by your care team appear here. Contact your care team with questions about your instructions or changes to your treatment.</p></header>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {loading ? <p role="status">Loading treatment plans…</p> : <>
      {!data?.data.length && !error && <p>No signed treatment plans yet.</p>}
      {data?.data.map(plan => <section key={plan._id} className="space-y-3"><PlanRecord record={plan.current} /><button type="button" onClick={() => setExpanded(expanded === plan._id ? null : plan._id)} className="underline">{expanded === plan._id ? 'Hide' : 'View'} version history for {plan.current.content.title}</button>{expanded === plan._id && <VersionHistory key={`${plan._id}:${plan.signedVersion}`} plan={plan} />}</section>)}
      {data && <div className="flex items-center gap-4"><button type="button" disabled={page <= 1} onClick={() => { setExpanded(null); setPage(page - 1); }}>Previous plans</button><span>Page {page} of {Math.max(1, data.pagination.pages)}</span><button type="button" disabled={page >= data.pagination.pages} onClick={() => { setExpanded(null); setPage(page + 1); }}>Next plans</button></div>}
    </>}
    <button type="button" onClick={() => load()} className="underline">Refresh plans</button>
  </section>;
}
