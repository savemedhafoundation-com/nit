import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  app: { name: 'patient-auth' },
  auth: { name: 'temporary-patient-auth' },
  memoryPersistence: { type: 'NONE' },
  popupResolver: {},
  getApps: vi.fn(),
  initializeApp: vi.fn(),
  initializeAuth: vi.fn(),
  setCustomParameters: vi.fn(),
  signInWithPopup: vi.fn(),
  getIdToken: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('firebase/app', () => ({ getApps: sdk.getApps, initializeApp: sdk.initializeApp }));
vi.mock('firebase/auth', () => ({
  initializeAuth: sdk.initializeAuth,
  inMemoryPersistence: sdk.memoryPersistence,
  browserPopupRedirectResolver: sdk.popupResolver,
  GoogleAuthProvider: class {
    setCustomParameters = sdk.setCustomParameters;
  },
  signInWithPopup: sdk.signInWithPopup,
  signOut: sdk.signOut,
}));

let googleIdToken;
let storageWrite;
let log;
let warn;
let error;

beforeEach(async () => {
  vi.resetModules();
  vi.resetAllMocks();
  sdk.getApps.mockReturnValue([]);
  sdk.initializeApp.mockReturnValue(sdk.app);
  sdk.initializeAuth.mockReturnValue(sdk.auth);
  sdk.getIdToken.mockResolvedValue('temporary-firebase-token');
  sdk.signInWithPopup.mockResolvedValue({ user: { getIdToken: sdk.getIdToken } });
  sdk.signOut.mockResolvedValue(undefined);
  storageWrite = vi.spyOn(Storage.prototype, 'setItem');
  log = vi.spyOn(console, 'log').mockImplementation(() => {});
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  error = vi.spyOn(console, 'error').mockImplementation(() => {});
  ({ googleIdToken } = await import('../lib/googleAuth'));
});

function expectNoPrivatePersistenceOrLogging() {
  expect(storageWrite).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
}

describe('Firebase Google popup boundary', () => {
  it('uses in-memory authentication, requests account selection, and releases the provider session', async () => {
    await expect(googleIdToken()).resolves.toBe('temporary-firebase-token');
    expect(sdk.initializeApp).toHaveBeenCalledWith(expect.objectContaining({ projectId: 'nitauth', authDomain: 'nitauth.firebaseapp.com' }), 'patient-auth');
    expect(sdk.initializeAuth).toHaveBeenCalledWith(sdk.app, { persistence: sdk.memoryPersistence, popupRedirectResolver: sdk.popupResolver });
    expect(sdk.setCustomParameters).toHaveBeenCalledWith({ prompt: 'select_account' });
    expect(sdk.signInWithPopup).toHaveBeenCalledWith(sdk.auth, expect.any(Object));
    expect(sdk.getIdToken).toHaveBeenCalledOnce();
    expect(sdk.signOut).toHaveBeenCalledWith(sdk.auth);
    expectNoPrivatePersistenceOrLogging();
  });

  it('preserves popup cancellation and still clears the temporary Firebase session', async () => {
    const cancellation = { code: 'auth/popup-closed-by-user' };
    sdk.signInWithPopup.mockRejectedValueOnce(cancellation);
    await expect(googleIdToken()).rejects.toBe(cancellation);
    expect(sdk.getIdToken).not.toHaveBeenCalled();
    expect(sdk.signOut).toHaveBeenCalledWith(sdk.auth);
    expectNoPrivatePersistenceOrLogging();
  });

  it('reuses the named Firebase app and auth instance across successive popup attempts', async () => {
    sdk.getApps.mockReturnValue([{ name: 'unrelated-app' }, sdk.app]);
    await googleIdToken();
    await googleIdToken();
    expect(sdk.initializeApp).not.toHaveBeenCalled();
    expect(sdk.initializeAuth).toHaveBeenCalledOnce();
    expect(sdk.signInWithPopup).toHaveBeenCalledTimes(2);
    expect(sdk.signOut).toHaveBeenCalledTimes(2);
    expectNoPrivatePersistenceOrLogging();
  });

  it('keeps the original token failure when cleanup also encounters a network error', async () => {
    const expired = { code: 'auth/user-token-expired' };
    sdk.getIdToken.mockRejectedValueOnce(expired);
    sdk.signOut.mockRejectedValueOnce(new Error('cleanup connection failed'));
    await expect(googleIdToken()).rejects.toBe(expired);
    expect(sdk.signOut).toHaveBeenCalledWith(sdk.auth);
    expectNoPrivatePersistenceOrLogging();
  });
});
