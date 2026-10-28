let memoryToken = '';
// Called once before rendering; snapshots used by React stay read-only.
export function migratePatientSession() {
  try {
    const legacy = localStorage.getItem('token');
    if (legacy && !sessionStorage.getItem('nit_patient_token')) {
      sessionStorage.setItem('nit_patient_token', legacy);
      memoryToken = legacy;
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  } catch { /* A new sign-in can establish an in-memory session. */ }
}
export function getPatientToken() {
  try { return sessionStorage.getItem('nit_patient_token') || memoryToken; }
  catch { return memoryToken; }
}
export function savePatientSession(token) {
  memoryToken = token;
  try { sessionStorage.setItem('nit_patient_token', token); localStorage.removeItem('token'); localStorage.removeItem('user'); } catch { /* Memory session works when storage is unavailable. */ }
  window.dispatchEvent(new Event('auth-change'));
}
export function clearPatientSession() {
  memoryToken = '';
  try { sessionStorage.removeItem('nit_patient_token'); localStorage.removeItem('token'); localStorage.removeItem('user'); } catch { /* Clear the in-memory session regardless. */ }
  window.dispatchEvent(new Event('auth-change'));
}
export function subscribePatientSession(listener) {
  window.addEventListener('auth-change', listener);
  window.addEventListener('storage', listener);
  return () => { window.removeEventListener('auth-change', listener); window.removeEventListener('storage', listener); };
}
