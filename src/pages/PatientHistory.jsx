import { useCallback, useEffect, useState } from 'react';
import { appendPatientHistory, getPatientHistory } from '../services/api';
import SEO from '../components/SEO';

const types = ['diagnosis', 'previous-treatment', 'allergy', 'medication', 'baseline', 'other'];
const empty = () => ({ type: 'diagnosis', title: '', details: '', occurredOn: '', amends: null, clientRequestId: crypto.randomUUID() });

export default function PatientHistory() {
  const [form, setForm] = useState(empty);
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async (signal, nextPage = page) => {
    setLoading(true);
    try { const result = await getPatientHistory(nextPage, signal); if (!signal?.aborted) setData(result); }
    catch { if (!signal?.aborted) setError('Unable to load history. Please retry.'); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [page]);
  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort(); }, [load]);
  async function save(event) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      await appendPatientHistory(form);
      setForm(empty()); setNotice('History saved. Earlier entries are preserved.');
      if (page !== 1) setPage(1); else await load();
    } catch (error) { setError(error.response?.data?.message || 'Unable to save history. You can retry safely.'); }
    finally { setSaving(false); }
  }
  function change(event) { setForm(previous => ({ ...previous, [event.target.name]: event.target.value, clientRequestId: crypto.randomUUID() })); }
  function amend(item) { setForm({ ...empty(), type: item.type, title: item.title, details: item.details, occurredOn: item.occurredOn || '', amends: item._id }); document.getElementById('history-title')?.focus(); }
  const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 p-3';
  return <div className="space-y-6">
    <SEO title="Patient History | NIT Care" canonical="/dashboard/history" noIndex />
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">Patient history</h2>
      <p className="mt-2 text-sm text-slate-600">Record your diagnoses, allergies, medicines, previous treatments and initial report summaries. Your entries are labelled patient-reported for your care team to review.</p>
      <form onSubmit={save} className="mt-5 space-y-4"><fieldset disabled={saving} className="space-y-4">
        <label className="block">History type<select name="type" value={form.type} onChange={change} className={inputClass}>{types.map(type => <option key={type} value={type}>{type.replace('-', ' ')}</option>)}</select></label>
        <label className="block">Title<input id="history-title" name="title" value={form.title} onChange={change} required maxLength={160} className={inputClass} /></label>
        <label className="block">Details<textarea name="details" value={form.details} onChange={change} required maxLength={5000} rows={4} className={inputClass} /></label>
        <label className="block">Date (leave blank if unknown)<input type="date" name="occurredOn" value={form.occurredOn} onChange={change} max={new Date().toISOString().slice(0, 10)} className={inputClass} /></label>
        {form.amends && <p>Saving a correction to an earlier entry. The original will stay in your history.</p>}
        <button type="submit" disabled={saving} className="rounded-lg bg-emerald-700 px-5 py-3 text-white disabled:opacity-50">{saving ? 'Saving…' : form.amends ? 'Save correction' : 'Add history'}</button>
        {form.amends && <button type="button" onClick={() => setForm(empty())} className="ml-4 underline">Cancel correction</button>}
      </fieldset></form>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-4 text-emerald-700">{notice}</p>}
    </section>
    <section className="rounded-2xl bg-white p-6 shadow-sm" aria-label="Saved history">
      {loading ? <p role="status">Loading history…</p> : <>
        {!data?.data.length && <p>No history recorded yet.</p>}
        <ol className="space-y-5">{data?.data.map(item => <li key={item._id} className="border-b border-slate-200 pb-5">
          <h3 className="font-semibold">{item.title}</h3><p className="text-sm text-slate-500">{item.type.replace('-', ' ')} · {item.occurredOn || 'Date unknown'} · {item.source}</p>
          {item.amends && <p className="text-sm font-medium">Correction to an earlier entry</p>}
          <p className="mt-2 whitespace-pre-wrap break-words">{item.details}</p>
          {item.source === 'patient-reported' && <button type="button" onClick={() => amend(item)} className="mt-2 text-sm underline">Add correction to {item.title}</button>}
        </li>)}</ol>
        {data && <div className="mt-4 flex items-center gap-4"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {Math.max(1, data.pagination.pages)}</span><button type="button" disabled={page >= data.pagination.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
      </>}
      <button type="button" onClick={() => { setError(''); void load(); }} className="mt-4 underline">Refresh history</button>
    </section>
  </div>;
}
