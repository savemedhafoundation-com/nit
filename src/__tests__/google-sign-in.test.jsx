import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GoogleSignIn from '../components/GoogleSignIn';
import { googleIdToken } from '../lib/googleAuth';
import { loginGooglePatient } from '../services/api';
import { getPatientToken, clearPatientSession } from '../utils/patientSession';

vi.mock('../lib/googleAuth', () => ({ googleIdToken: vi.fn() }));
vi.mock('../services/api', () => ({ loginGooglePatient: vi.fn() }));

function mount() {
  render(<MemoryRouter><Routes><Route path="/" element={<GoogleSignIn />} /><Route path="/dashboard" element={<h1>Patient dashboard</h1>} /></Routes></MemoryRouter>);
}

describe('Google sign-in', () => {
  beforeEach(() => { vi.resetAllMocks(); clearPatientSession(); googleIdToken.mockResolvedValue('firebase-token'); });
  it('exchanges a Firebase token for the patient session', async () => {
    loginGooglePatient.mockResolvedValue({ token: 'patient-session', role: 'patient' });
    mount();
    await userEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(await screen.findByRole('heading', { name: 'Patient dashboard' })).toBeInTheDocument();
    expect(loginGooglePatient).toHaveBeenCalledWith({ idToken: 'firebase-token' }, expect.any(AbortSignal));
    expect(getPatientToken()).toBe('patient-session');
  });
  it('requires the existing password before linking and clears it after success', async () => {
    loginGooglePatient.mockRejectedValueOnce({ response: { data: { code: 'PASSWORD_REQUIRED', message: 'Existing password required' } } }).mockResolvedValueOnce({ token: 'linked-session', role: 'patient' });
    mount();
    await userEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
    await userEvent.type(await screen.findByLabelText('Existing NIT password'), 'existing-password');
    await userEvent.click(screen.getByRole('button', { name: 'Connect Google account' }));
    expect(await screen.findByRole('heading', { name: 'Patient dashboard' })).toBeInTheDocument();
    expect(loginGooglePatient).toHaveBeenLastCalledWith({ idToken: 'firebase-token', password: 'existing-password' }, expect.any(AbortSignal));
    expect(googleIdToken).toHaveBeenCalledTimes(1);
  });
  it('shows popup cancellation without creating a patient session', async () => {
    googleIdToken.mockRejectedValue({ code: 'auth/popup-closed-by-user' });
    mount();
    await userEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('cancelled');
    expect(loginGooglePatient).not.toHaveBeenCalled();
    expect(getPatientToken()).toBe('');
  });
});
