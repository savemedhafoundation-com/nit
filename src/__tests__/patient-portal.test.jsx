import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from '../App';
import * as services from '../services/api';
import { clearPatientSession, getPatientToken, savePatientSession } from '../utils/patientSession';

vi.mock('../services/api', () => ({ registerPatient: vi.fn(), loginPatient: vi.fn(), getPatientProfile: vi.fn(), logoutPatient: vi.fn(), getPatientHistory: vi.fn(), appendPatientHistory: vi.fn(), getPatientTreatmentPlans: vi.fn(), getPatientTreatmentVersions: vi.fn() }));
vi.mock('../pages/Home', () => ({ default: () => <p>Home</p> }));
vi.mock('../components/Navbar', () => ({ default: () => null }));
vi.mock('../components/Footer', () => ({ default: () => null }));
vi.mock('../components/AIChatBot', () => ({ default: () => null }));

const profile = { _id: 'user-a', name: 'Test Patient', role: 'patient', patient: { _id: 'patient-a', patientCode: 'NIT-0123456789ABCDEF01234567', name: 'Test Patient', email: 'patient@example.test', phone: '919876543210', dateOfBirth: null, sex: 'unknown' } };
const historyPage = data => ({ data, pagination: { page: 1, limit: 20, total: data.length, pages: data.length ? 1 : 0 } });
function mount(path) { return render(<HelmetProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></HelmetProvider>); }

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  clearPatientSession(); localStorage.clear(); sessionStorage.clear();
  services.getPatientProfile.mockResolvedValue(profile);
  services.getPatientHistory.mockResolvedValue(historyPage([]));
  services.logoutPatient.mockResolvedValue({});
  services.getPatientTreatmentPlans.mockResolvedValue(historyPage([]));
  services.loginPatient.mockResolvedValue({ token: 'patient-token', role: 'patient' });
  services.registerPatient.mockResolvedValue({ token: 'patient-token', patientCode: profile.patient.patientCode });
});
afterEach(() => clearPatientSession());

describe('connected patient portal', () => {
  it('protects direct dashboard links and returns to history after login', async () => {
    const user = userEvent.setup(); mount('/dashboard/history');
    expect(await screen.findByRole('heading', { name: 'Patient Portal' })).toBeVisible();
    expect(services.getPatientProfile).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Email'), 'patient@example.test');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Login', exact: true }));
    expect(await screen.findByRole('heading', { name: 'Patient history' })).toBeVisible();
    expect(services.loginPatient).toHaveBeenCalledWith({ email: 'patient@example.test', password: 'password123' });
    expect(getPatientToken()).toBe('patient-token');
  });

  it('registers demographics and shows the server-issued Patient ID without storing medical records locally', async () => {
    const user = userEvent.setup(); mount('/register');
    await screen.findByRole('heading', { name: 'Create a Patient Account' });
    await user.type(screen.getByLabelText('Full name'), 'Test Patient');
    await user.type(screen.getByLabelText('Email'), 'patient@example.test');
    await user.type(screen.getByLabelText('Phone number (optional)'), '919876543210');
    await user.type(screen.getByLabelText('Password', { exact: true }), 'test passphrase 123');
    await user.type(screen.getByLabelText('Confirm password'), 'test passphrase 123');
    await user.click(screen.getByRole('button', { name: 'Register', exact: true }));
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    expect(services.registerPatient).toHaveBeenCalledWith(expect.objectContaining({ phone: '919876543210', sex: 'unknown', dateOfBirth: '' }));
    expect(localStorage.length).toBe(0);
    expect(Object.keys(sessionStorage)).toEqual(['nit_patient_token']);
    await waitFor(() => expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow'));
  });

  it('loads the same server record after remount and clears the portal on logout', async () => {
    savePatientSession('saved-token');
    const first = mount('/dashboard');
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    first.unmount();
    mount('/dashboard');
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Patient Portal' })).toBeVisible();
    expect(services.logoutPatient).toHaveBeenCalled();
    expect(getPatientToken()).toBe('');
    expect(screen.queryByText(profile.patient.patientCode)).not.toBeInTheDocument();
  });

  it('saves history and can append a correction without losing the original', async () => {
    savePatientSession('saved-token');
    const entry = { _id: 'entry-a', type: 'allergy', title: 'Food allergy', details: 'Original details', source: 'patient-reported', occurredOn: null };
    services.getPatientHistory.mockResolvedValueOnce(historyPage([])).mockResolvedValue(historyPage([entry]));
    services.appendPatientHistory.mockResolvedValue(entry);
    const user = userEvent.setup(); mount('/dashboard/history');
    await screen.findByRole('heading', { name: 'Patient history' });
    await user.selectOptions(screen.getByLabelText('History type'), 'allergy');
    await user.type(screen.getByLabelText('Title'), entry.title);
    await user.type(screen.getByLabelText('Details'), entry.details);
    await user.click(screen.getByRole('button', { name: 'Add history' }));
    expect(await screen.findByText('Original details')).toBeVisible();
    expect(services.appendPatientHistory).toHaveBeenCalledWith(expect.objectContaining({ title: entry.title, type: 'allergy', clientRequestId: expect.any(String) }));
    await user.click(screen.getByRole('button', { name: 'Add correction to Food allergy' }));
    await user.clear(screen.getByLabelText('Details')); await user.type(screen.getByLabelText('Details'), 'Corrected details');
    await user.click(screen.getByRole('button', { name: 'Save correction' }));
    await waitFor(() => expect(services.appendPatientHistory).toHaveBeenLastCalledWith(expect.objectContaining({ amends: entry._id, details: 'Corrected details' })));
    expect(screen.getByText('Original details')).toBeVisible();
  });

  it('discards the previous patient view when the authenticated account changes', async () => {
    savePatientSession('first-account'); mount('/dashboard');
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
    services.getPatientProfile.mockResolvedValueOnce({ ...profile, patient: { ...profile.patient, name: 'Second Patient', patientCode: 'NIT-SECOND' } });
    act(() => savePatientSession('second-account'));
    expect(await screen.findByText('NIT-SECOND')).toBeVisible();
    expect(screen.queryByText(profile.patient.patientCode)).not.toBeInTheDocument();
  });

  it('connects the protected treatment-plan route and dashboard navigation', async () => {
    savePatientSession('saved-token'); mount('/dashboard/treatment-plans');
    expect(await screen.findByRole('heading', { name: 'My treatment plans' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'My treatment plans' })).toHaveAttribute('href', '/dashboard/treatment-plans');
    expect(await screen.findByText('No signed treatment plans yet.')).toBeVisible();
  });

  it('expires an invalid session but retains a valid session on temporary network errors', async () => {
    savePatientSession('expired');
    services.getPatientProfile.mockRejectedValueOnce({ response: { status: 401 } });
    const first = mount('/dashboard');
    expect(await screen.findByRole('heading', { name: 'Patient Portal' })).toBeVisible();
    expect(getPatientToken()).toBe(''); first.unmount();
    savePatientSession('valid'); services.getPatientProfile.mockRejectedValueOnce(new Error('offline'));
    mount('/dashboard');
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load');
    expect(getPatientToken()).toBe('valid');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(profile.patient.patientCode)).toBeVisible();
  });
});
