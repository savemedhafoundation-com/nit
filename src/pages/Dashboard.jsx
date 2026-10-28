import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getPatientProfile, logoutPatient } from '../services/api';
import { clearPatientSession } from '../utils/patientSession';
import SEO from '../components/SEO';

export default function Dashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async signal => {
    setLoading(true);
    setError('');
    try {
      const data = await getPatientProfile(signal);
      if (!signal?.aborted) setProfile(data);
    } catch (error) {
      if (signal?.aborted) return;
      if (error.response?.status === 401) { clearPatientSession(); navigate('/login', { replace: true }); }
      else setError(error.response?.status === 403 ? 'This account does not have patient portal access.' : 'Unable to load your patient record. Please retry.');
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [navigate]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  async function signOut() {
    // Capture the request before clearing the local token. Other tabs are revoked server-side.
    const request = logoutPatient();
    clearPatientSession();
    navigate('/login', { replace: true });
    try { await request; } catch { /* Offline logout still clears this tab. */ }
  }
  return (
    <section className="min-h-screen bg-slate-50 px-4 py-10">
      <SEO title="Patient Dashboard | NIT Care" canonical="/dashboard" noIndex />
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm">
          <div><p className="text-sm text-emerald-700">Patient portal</p><h1 className="text-2xl font-semibold">{profile ? `Welcome, ${profile.patient.name}` : 'Your dashboard'}</h1></div>
          <button type="button" onClick={signOut} className="rounded-lg bg-slate-900 px-4 py-2 text-white">Sign out</button>
        </header>
        {loading && <p role="status">Loading your patient record…</p>}
        {error && <div role="alert" className="rounded-xl bg-white p-6"><p>{error}</p><button type="button" onClick={() => load()} className="mt-3 underline">Retry</button></div>}
        {profile && !loading && !error && <>
          <nav aria-label="Patient dashboard" className="flex flex-wrap gap-5"><NavLink end to="/dashboard" className="underline">My profile</NavLink><NavLink to="/dashboard/history" className="underline">Patient history</NavLink><NavLink to="/dashboard/treatment-plans" className="underline">My treatment plans</NavLink></nav>
          <Outlet context={{ profile }} />
        </>}
      </div>
    </section>
  );
}
