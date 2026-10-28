import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AxiosError } from 'axios';
import api from '../utils/api';
import { getPatientProfile, loginPatient, logoutPatient, registerPatient } from '../services/api';
import { clearPatientSession, getPatientToken, savePatientSession } from '../utils/patientSession';

const originalAdapter = api.defaults.adapter;
let calls;
let denied;

beforeEach(() => {
  clearPatientSession();
  calls = [];
  denied = false;
  api.defaults.adapter = async config => {
    calls.push(config);
    const response = { config, status: denied ? 401 : 200, statusText: 'OK', headers: {}, data: {} };
    if (denied) throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, response);
    return response;
  };
});
afterEach(() => { api.defaults.adapter = originalAdapter; clearPatientSession(); });

describe('patient API session transport', () => {
  it('sets a scoped 30-second auth budget without changing the public default', async () => {
    const originalTimeout = api.defaults.timeout;
    await registerPatient({ name: 'Test Patient', email: 'patient@example.test', password: 'test passphrase 123' });
    await loginPatient({ email: 'patient@example.test', password: 'short-old-password' });
    expect(calls.map(config => config.url)).toEqual(['/auth/register', '/auth/login']);
    for (const config of calls) {
      expect(config.timeout).toBe(30000);
      expect(config.headers.get('Authorization')).toBeUndefined();
    }
    expect(api.defaults.timeout).toBe(originalTimeout);
  });

  it('authenticates the private profile and preserves request cancellation', async () => {
    savePatientSession('patient-token');
    const controller = new AbortController();
    await getPatientProfile(controller.signal);
    expect(calls[0].url).toBe('/patient/profile');
    expect(calls[0].headers.get('Authorization')).toBe('Bearer patient-token');
    expect(calls[0].timeout).toBe(30000);
    expect(calls[0].signal).toBe(controller.signal);
  });

  it('captures logout authorization before clearing the patient session', async () => {
    savePatientSession('patient-token');
    const request = logoutPatient();
    clearPatientSession();
    await request;
    expect(calls[0].url).toBe('/auth/logout');
    expect(calls[0].headers.get('Authorization')).toBe('Bearer patient-token');
    expect(calls[0].timeout).toBe(30000);
    expect(getPatientToken()).toBe('');
  });

  it('clears the private session when the API rejects its token', async () => {
    savePatientSession('expired-token'); denied = true;
    await expect(getPatientProfile()).rejects.toMatchObject({ response: { status: 401 } });
    expect(getPatientToken()).toBe('');
  });
});
