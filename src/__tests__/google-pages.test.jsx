import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError } from 'axios';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from '../App';
import api from '../utils/api';
import { googleIdToken } from '../lib/googleAuth';
import { clearPatientSession, getPatientToken } from '../utils/patientSession';

vi.mock('../lib/googleAuth', () => ({ googleIdToken: vi.fn() }));
vi.mock('../pages/Home', () => ({ default: () => <p>Home</p> }));
vi.mock('../components/Navbar', () => ({ default: () => null }));
vi.mock('../components/Footer', () => ({ default: () => null }));
vi.mock('../components/AIChatBot', () => ({ default: () => null }));

const originalAdapter = api.defaults.adapter;
const profile = { _id: 'user-a', role: 'patient', patient: { patientCode: 'NIT-GOOGLE-PATIENT', name: 'Google Patient', email: 'patient@example.test', phone: '', dateOfBirth: null, sex: 'unknown' } };
const success = { token: 'patient-session', role: 'patient' };
const tokenFor = seconds => `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }))}.signature`;
let calls;
let googleResponse;

function response(config, status, data) {
  const result = { config, status, statusText: 'OK', headers: {}, data };
  if (status >= 400) throw new AxiosError('Request rejected', 'ERR_BAD_REQUEST', config, null, result);
  return result;
}
function passwordRequired(config) {
  return response(config, 409, { code: 'PASSWORD_REQUIRED', message: 'Enter your existing NIT password to connect this Google account.' });
}
function mount(path = '/login') {
  return render(<HelmetProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></HelmetProvider>);
}
const googleCalls = () => calls.filter(config => config.url === '/auth/google');

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  clearPatientSession(); localStorage.clear(); sessionStorage.clear();
  calls = [];
  googleIdToken.mockResolvedValue(tokenFor(3600));
  googleResponse = config => response(config, 200, success);
  api.defaults.adapter = async config => {
    calls.push(config);
    if (config.url === '/auth/google') return googleResponse(config);
    if (config.url === '/patient/profile') return response(config, 200, profile);
    if (config.url === '/auth/logout') return response(config, 200, {});
    if (['/auth/login', '/auth/register'].includes(config.url)) return response(config, 200, success);
    return response(config, 404, { message: 'Unknown test endpoint' });
  };
});
afterEach(() => { api.defaults.adapter = originalAdapter; clearPatientSession(); vi.useRealTimers(); });

describe('Google sign-in on the connected patient pages', () => {
  it.each(['/login', '/register'])('connects the Google CTA on %s through the patient API and private profile', async path => {
    const user = userEvent.setup(); mount(path);
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    expect(googleIdToken).toHaveBeenCalledTimes(1);
    expect(JSON.parse(googleCalls()[0].data)).toEqual({ idToken: expect.any(String) });
    expect(googleCalls()[0].timeout).toBe(30000);
    expect(googleCalls()[0].signal).toBeInstanceOf(AbortSignal);
    expect(calls.find(config => config.url === '/patient/profile').headers.get('Authorization')).toBe('Bearer patient-session');
    expect(getPatientToken()).toBe('patient-session');
    expect(localStorage.length).toBe(0);
    expect(Object.keys(sessionStorage)).toEqual(['nit_patient_token']);
  });

  it('requires the existing patient password before connecting a matching email', async () => {
    googleResponse = config => JSON.parse(config.data).password === 'existing-password'
      ? response(config, 200, success) : passwordRequired(config);
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    await user.type(await screen.findByLabelText('Existing NIT password'), 'existing-password');
    expect(getPatientToken()).toBe('');
    expect(calls.some(config => config.url === '/patient/profile')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Connect Google account' }));
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    expect(JSON.parse(googleCalls()[1].data)).toEqual({ idToken: JSON.parse(googleCalls()[0].data).idToken, password: 'existing-password' });
    expect(googleIdToken).toHaveBeenCalledTimes(1);
  });

  it('clears a wrong confirmation password while preserving the Google attempt for retry', async () => {
    googleResponse = passwordRequired;
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    await user.type(await screen.findByLabelText('Existing NIT password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Connect Google account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter your existing NIT password');
    expect(screen.getByLabelText('Existing NIT password')).toHaveValue('');
    expect(getPatientToken()).toBe('');
  });

  it.each([
    [{ token: 'staff-token', role: 'admin' }, 'Staff accounts use the staff sign-in page'],
    [{ token: 'staff-token', role: 'clinician' }, 'Staff accounts use the staff sign-in page'],
    [{ token: ' ', role: 'patient' }, 'Unable to complete sign-in'],
    [{ token: 42, role: 'patient' }, 'Unable to complete sign-in'],
  ])('rejects an invalid patient-session response', async (data, message) => {
    googleResponse = config => response(config, 200, data);
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(getPatientToken()).toBe('');
    expect(sessionStorage.getItem('nit_patient_token')).toBeNull();
    expect(calls.some(config => config.url === '/patient/profile')).toBe(false);
  });

  it.each([
    ['auth/popup-closed-by-user', 'cancelled'],
    ['auth/popup-blocked', 'Allow pop-ups'],
    ['auth/unauthorized-domain', 'not enabled for this website domain'],
    ['auth/network-request-failed', 'Unable to connect to Google'],
  ])('explains provider error %s without submitting a patient exchange', async (code, message) => {
    googleIdToken.mockRejectedValueOnce({ code });
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(googleCalls()).toHaveLength(0);
    expect(getPatientToken()).toBe('');
  });

  it('forgets the pending token/password on cancel and starts a fresh Google selection', async () => {
    googleResponse = passwordRequired;
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    await user.type(await screen.findByLabelText('Existing NIT password'), 'private-password');
    await user.click(screen.getByRole('button', { name: 'Cancel', exact: true }));
    expect(screen.queryByLabelText('Existing NIT password')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    await screen.findByLabelText('Existing NIT password');
    expect(googleIdToken).toHaveBeenCalledTimes(2);
    expect(JSON.parse(googleCalls()[1].data)).not.toHaveProperty('password');
  });

  it.each([401, 403])('clears pending Google confirmation after API status %i', async status => {
    googleResponse = config => googleCalls().length === 1 ? passwordRequired(config) : response(config, status, { message: 'Use your existing account sign-in method.' });
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    await user.type(await screen.findByLabelText('Existing NIT password'), 'existing-password');
    await user.click(screen.getByRole('button', { name: 'Connect Google account' }));
    await screen.findByRole('button', { name: 'Continue with Google' });
    expect(screen.queryByLabelText('Existing NIT password')).not.toBeInTheDocument();
    expect(getPatientToken()).toBe('');
  });

  it('refuses an expired pending link and clears its password before another exchange', async () => {
    googleResponse = passwordRequired;
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    await user.type(await screen.findByLabelText('Existing NIT password'), 'private-password');
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 5 * 60 * 1000 + 1);
    await user.click(screen.getByRole('button', { name: 'Connect Google account' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Google sign-in expired');
    expect(screen.queryByLabelText('Existing NIT password')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
    expect(getPatientToken()).toBe('');
    expect(googleCalls()).toHaveLength(1);
  });

  it('cancels an in-flight confirmation so its late response cannot sign in', async () => {
    let finish;
    googleResponse = config => googleCalls().length === 1 ? passwordRequired(config) : new Promise(resolve => { finish = () => resolve(response(config, 200, success)); });
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    await user.type(await screen.findByLabelText('Existing NIT password'), 'existing-password');
    await user.click(screen.getByRole('button', { name: 'Connect Google account' }));
    await waitFor(() => expect(finish).toBeTypeOf('function'));
    await user.click(screen.getByRole('button', { name: 'Cancel', exact: true }));
    expect(googleCalls()[1].signal.aborted).toBe(true);
    await act(async () => { finish(); });
    expect(getPatientToken()).toBe('');
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
    expect(calls.some(config => config.url === '/patient/profile')).toBe(false);
  });
});
