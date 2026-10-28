import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
const success = { token: 'patient-session', role: 'patient' };
const profile = { _id: 'user-a', role: 'patient', patient: { patientCode: 'NIT-CONCURRENCY-PATIENT', name: 'Test Patient', email: 'patient@example.test', phone: '', dateOfBirth: null, sex: 'unknown' } };
let calls;
let emailResponse;
let googleResponse;

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}
const response = (config, data) => ({ config, status: 200, statusText: 'OK', headers: {}, data });
const mount = path => render(<HelmetProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></HelmetProvider>);

async function fillEmailForm(user, path) {
  if (path === '/register') await user.type(await screen.findByLabelText('Full name'), 'Test Patient');
  await user.type(await screen.findByLabelText('Email'), 'patient@example.test');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'test passphrase 123');
  if (path === '/register') await user.type(screen.getByLabelText('Confirm password'), 'test passphrase 123');
}
const emailButton = path => screen.getByRole('button', { name: path === '/login' ? 'Login' : 'Register', exact: true });
const emailCalls = () => calls.filter(config => ['/auth/login', '/auth/register'].includes(config.url));

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  clearPatientSession();
  calls = [];
  googleIdToken.mockReset();
  emailResponse = config => response(config, success);
  googleResponse = config => response(config, success);
  api.defaults.adapter = async config => {
    calls.push(config);
    if (['/auth/login', '/auth/register'].includes(config.url)) return emailResponse(config);
    if (config.url === '/auth/google') return googleResponse(config);
    if (config.url === '/patient/profile') return response(config, profile);
    return response(config, {});
  };
});
afterEach(() => { api.defaults.adapter = originalAdapter; clearPatientSession(); });

describe('patient email and Google authentication concurrency', () => {
  it.each(['/login', '/register'])('blocks Google while the email request on %s is unresolved', async path => {
    const pendingEmail = deferred();
    emailResponse = config => pendingEmail.promise.then(() => response(config, success));
    const user = userEvent.setup(); mount(path); await fillEmailForm(user, path);
    await user.click(emailButton(path));
    await waitFor(() => expect(emailCalls()).toHaveLength(1));
    const googleButton = screen.getByRole('button', { name: 'Continue with Google' });
    expect(googleButton).toBeDisabled();
    expect(screen.getByLabelText('Email')).toBeDisabled();
    await user.click(googleButton);
    expect(googleIdToken).not.toHaveBeenCalled();
    expect(calls.some(config => config.url === '/auth/google')).toBe(false);
    expect(getPatientToken()).toBe('');
    await act(async () => { pendingEmail.resolve(); });
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    expect(emailCalls()).toHaveLength(1);
  });

  it.each(['/login', '/register'])('blocks the email form on %s through the Google popup and exchange', async path => {
    const pendingPopup = deferred();
    const pendingExchange = deferred();
    googleIdToken.mockReturnValueOnce(pendingPopup.promise);
    googleResponse = config => pendingExchange.promise.then(() => response(config, success));
    const user = userEvent.setup(); mount(path); await fillEmailForm(user, path);
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(googleIdToken).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Email')).toBeDisabled();
    expect(screen.getByLabelText('Password', { exact: true })).toBeDisabled();
    expect(emailButton(path)).toBeDisabled();
    await user.click(emailButton(path));
    expect(emailCalls()).toHaveLength(0);
    expect(calls.some(config => config.url === '/auth/google')).toBe(false);

    await act(async () => { pendingPopup.resolve('temporary-firebase-token'); });
    await waitFor(() => expect(calls.filter(config => config.url === '/auth/google')).toHaveLength(1));
    expect(screen.getByLabelText('Email')).toBeDisabled();
    expect(emailButton(path)).toBeDisabled();
    await user.click(emailButton(path));
    expect(emailCalls()).toHaveLength(0);
    expect(getPatientToken()).toBe('');

    await act(async () => { pendingExchange.resolve(); });
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    expect(emailCalls()).toHaveLength(0);
  });
});
