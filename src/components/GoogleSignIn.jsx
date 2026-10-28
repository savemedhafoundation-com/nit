import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { googleIdToken } from '../lib/googleAuth';
import { loginGooglePatient } from '../services/api';
import { clearPatientSession, savePatientSession } from '../utils/patientSession';
import googleMark from '../assets/google-g.png';

const LINK_WINDOW_MS = 5 * 60 * 1000;
const EXPIRED_MESSAGE = 'Google sign-in expired. Please choose your Google account again.';

function linkExpiry(idToken) {
  const maximum = Date.now() + LINK_WINDOW_MS;
  try {
    const payload = JSON.parse(atob(idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Number.isFinite(payload.exp) ? Math.min(maximum, payload.exp * 1000 - 30000) : maximum;
  } catch { return maximum; }
}

function failureMessage(error) {
  const messages = {
    'auth/popup-closed-by-user': 'Google sign-in was cancelled. You can try again.',
    'auth/cancelled-popup-request': 'Google sign-in was cancelled. You can try again.',
    'auth/popup-blocked': 'Allow pop-ups for this site, then try Google sign-in again.',
    'auth/unauthorized-domain': 'Google sign-in is not enabled for this website domain yet. You can sign in with your email and password.',
    'auth/operation-not-allowed': 'Google sign-in is temporarily unavailable. You can sign in with your email and password.',
    'auth/network-request-failed': 'Unable to connect to Google right now. Please try again shortly.',
    'auth/account-exists-with-different-credential': 'Use your existing sign-in method for this Google account.',
    'auth/user-disabled': 'This Google account cannot sign in. Please contact your care team.',
    'auth/user-token-expired': EXPIRED_MESSAGE,
    'auth/id-token-expired': EXPIRED_MESSAGE,
  };
  if (messages[error.code]) return messages[error.code];
  if (error.response?.status === 401) return EXPIRED_MESSAGE;
  if (!error.response || error.response.status >= 500) return 'Unable to connect to the sign-in service right now. Please try again shortly.';
  return error.response.data?.message || 'Unable to sign in with Google. Please try again.';
}

export default function GoogleSignIn({ disabled = false, onBusyChange }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [password, setPassword] = useState('');
  const operationRef = useRef(0);
  const requestRef = useRef(null);

  const changeBusy = useCallback(value => {
    setBusy(value);
    onBusyChange?.(value);
  }, [onBusyChange]);

  const clearAttempt = useCallback(() => {
    operationRef.current += 1;
    requestRef.current?.abort();
    requestRef.current = null;
    setPending(null);
    setPassword('');
    changeBusy(false);
  }, [changeBusy]);

  useEffect(() => () => {
    operationRef.current += 1;
    requestRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!pending) return undefined;
    const timer = window.setTimeout(() => {
      clearAttempt();
      setError(EXPIRED_MESSAGE);
    }, Math.max(0, pending.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [pending, clearAttempt]);

  async function submit(event) {
    event.preventDefault();
    if (busy || disabled) return;
    if (pending && pending.expiresAt <= Date.now()) {
      clearAttempt(); setError(EXPIRED_MESSAGE); return;
    }
    const operation = ++operationRef.current;
    const controller = new AbortController();
    requestRef.current = controller;
    changeBusy(true); setError('');
    try {
      const idToken = pending?.idToken || await googleIdToken();
      if (operation !== operationRef.current) return;
      if (typeof idToken !== 'string' || !idToken) throw new Error('Invalid Google response');
      let data;
      try {
        data = await loginGooglePatient({ idToken, ...(pending ? { password } : {}) }, controller.signal);
      } catch (exchangeError) {
        if (operation !== operationRef.current) return;
        if (exchangeError.response?.data?.code === 'PASSWORD_REQUIRED') {
          const expiresAt = pending?.expiresAt || linkExpiry(idToken);
          if (expiresAt <= Date.now()) {
            clearAttempt(); setError(EXPIRED_MESSAGE); return;
          }
          setPending({ idToken, expiresAt });
        } else if ([400, 401, 403, 409].includes(exchangeError.response?.status)) {
          setPending(null);
        }
        setPassword('');
        throw exchangeError;
      }
      if (operation !== operationRef.current) return;
      if (typeof data?.token !== 'string' || !data.token.trim()) {
        clearPatientSession(); clearAttempt();
        setError('Unable to complete sign-in. Please try again.'); return;
      }
      if (data.role !== 'patient') {
        clearPatientSession(); clearAttempt();
        setError('Staff accounts use the staff sign-in page. Please use a patient account here.'); return;
      }
      savePatientSession(data.token);
      clearAttempt();
      const destination = location.state?.from;
      navigate(typeof destination === 'string' && (destination === '/dashboard' || destination.startsWith('/dashboard/')) ? destination : '/dashboard', { replace: true });
    } catch (failure) {
      if (operation !== operationRef.current) return;
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-token-expired', 'auth/id-token-expired'].includes(failure.code)) {
        setPending(null); setPassword('');
      }
      setError(failureMessage(failure));
    } finally {
      if (operation === operationRef.current) { requestRef.current = null; changeBusy(false); }
    }
  }

  return <div className="mt-6">
    {pending ? <form onSubmit={submit} className="space-y-3" aria-label="Connect Google to your patient account">
      <p className="text-sm text-slate-600">To connect Google to your existing patient account, confirm its NIT password.</p>
      <label className="block text-sm text-slate-700">Existing NIT password<input type="password" autoComplete="current-password" required disabled={busy || disabled} value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border p-3" /></label>
      <button disabled={busy || disabled} className="w-full rounded-xl border px-4 py-3 font-semibold disabled:opacity-60">{busy ? 'Connecting…' : 'Connect Google account'}</button>
      <button type="button" onClick={() => { clearAttempt(); setError(''); }} className="text-sm underline">Cancel</button>
    </form> : <button type="button" onClick={submit} disabled={busy || disabled} className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"><img src={googleMark} alt="" aria-hidden="true" className="h-5 w-5 shrink-0 object-contain" />{busy ? 'Signing in…' : 'Continue with Google'}</button>}
    {error && <p role="alert" className="mt-3 text-sm text-amber-800">{error}</p>}
  </div>;
}
