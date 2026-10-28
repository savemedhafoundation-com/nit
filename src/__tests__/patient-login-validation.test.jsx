import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Login from '../pages/Login';
import Register from '../pages/Register';
import { loginPatient, registerPatient } from '../services/api';
import { clearPatientSession, getPatientToken } from '../utils/patientSession';

// The Google-specific workflow is independently covered by google-sign-in.test.jsx.
vi.mock('../components/GoogleSignIn', () => ({ default: () => null }));
vi.mock('../services/api', () => ({ loginPatient: vi.fn(), registerPatient: vi.fn() }));

function mount(surface = 'login') {
  render(<HelmetProvider><MemoryRouter initialEntries={[`/${surface}`]}><Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/dashboard" element={<h1>Signed-in patient area</h1>} />
  </Routes></MemoryRouter></HelmetProvider>);
}
async function fillLogin(user) {
  await user.type(screen.getByLabelText('Email'), 'patient@example.test');
  await user.type(screen.getByLabelText('Password'), 'password123');
}
async function fillRegistration(user, password = 'test passphrase 123') {
  await user.type(screen.getByLabelText('Full name'), 'Test Patient');
  await user.type(screen.getByLabelText('Email'), 'patient@example.test');
  await user.type(screen.getByLabelText('Password', { exact: true }), password);
  await user.type(screen.getByLabelText('Confirm password'), password);
}

beforeEach(() => {
  clearPatientSession();
  loginPatient.mockResolvedValue({ token: 'patient-token', role: 'patient' });
  registerPatient.mockResolvedValue({ token: 'patient-token', role: 'patient' });
});
afterEach(() => clearPatientSession());

describe('email/password patient sign-in validation', () => {
  it.each(['admin', 'clinician'])('keeps a successful %s sign-in outside the patient portal', async role => {
    loginPatient.mockResolvedValueOnce({ token: 'staff-token', role });
    const user = userEvent.setup(); mount(); await fillLogin(user);
    await user.click(screen.getByRole('button', { name: 'Login', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Staff accounts use the staff sign-in page');
    expect(getPatientToken()).toBe('');
    expect(sessionStorage.getItem('nit_patient_token')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Signed-in patient area' })).not.toBeInTheDocument();
  });

  it.each([
    ['login', undefined], ['login', '   '], ['register', 42], ['register', ''],
  ])('rejects a malformed session from %s', async (surface, token) => {
    const user = userEvent.setup(); mount(surface);
    if (surface === 'login') {
      loginPatient.mockResolvedValueOnce({ role: 'patient', token });
      await fillLogin(user);
      await user.click(screen.getByRole('button', { name: 'Login', exact: true }));
    } else {
      registerPatient.mockResolvedValueOnce({ token });
      await fillRegistration(user);
      await user.click(screen.getByRole('button', { name: 'Register', exact: true }));
    }
    expect(await screen.findByRole('alert')).toHaveTextContent(/Unable to .*sign.in/);
    expect(getPatientToken()).toBe('');
    expect(sessionStorage.getItem('nit_patient_token')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Signed-in patient area' })).not.toBeInTheDocument();
  });

  it.each([new Error('offline'), { response: { status: 503, data: { message: 'Internal error' } } }])('describes sign-in network/service failure without blaming the password', async failure => {
    loginPatient.mockRejectedValueOnce(failure);
    const user = userEvent.setup(); mount(); await fillLogin(user);
    await user.click(screen.getByRole('button', { name: 'Login', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to connect to the sign-in service right now');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Invalid email or password');
    expect(getPatientToken()).toBe('');
  });

  it('preserves the server sign-in rate-limit message', async () => {
    loginPatient.mockRejectedValueOnce({ response: { status: 429, data: { message: 'Please wait before trying again.' } } });
    const user = userEvent.setup(); mount(); await fillLogin(user);
    await user.click(screen.getByRole('button', { name: 'Login', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please wait before trying again.');
  });

  it('describes a registration connection failure and leaves the form available', async () => {
    registerPatient.mockRejectedValueOnce(new Error('offline'));
    const user = userEvent.setup(); mount('register'); await fillRegistration(user);
    await user.click(screen.getByRole('button', { name: 'Register', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to connect to the registration service right now');
    expect(screen.getByRole('button', { name: 'Register', exact: true })).toBeEnabled();
  });

  it('allows registration without an optional phone number', async () => {
    const user = userEvent.setup(); mount('register'); await fillRegistration(user);
    expect(screen.getByLabelText('Phone number (optional)')).not.toBeRequired();
    await user.click(screen.getByRole('button', { name: 'Register', exact: true }));
    expect(await screen.findByRole('heading', { name: 'Signed-in patient area' })).toBeVisible();
    expect(registerPatient).toHaveBeenCalledWith(expect.objectContaining({ phone: '', password: 'test passphrase 123' }));
  });

  it.each([
    ['😀'.repeat(8), 'Use a passphrase with at least 15 characters.'],
    ['😀'.repeat(19), 'This passphrase is too long. Try fewer characters or emoji.'],
  ])('rejects registration outside the Unicode password policy', async (password, message) => {
    const user = userEvent.setup(); mount('register'); await fillRegistration(user, password);
    await user.click(screen.getByRole('button', { name: 'Register', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(registerPatient).not.toHaveBeenCalled();
  });
});
