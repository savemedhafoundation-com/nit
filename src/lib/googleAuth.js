import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const config = {
  apiKey: 'AIzaSyCPq5Mqu_7eS1CHXu9eLEZFhfy8iWDksqo',
  authDomain: 'nitauth.firebaseapp.com',
  projectId: 'nitauth',
  storageBucket: 'nitauth.firebasestorage.app',
  messagingSenderId: '391701091719',
  appId: '1:391701091719:web:eced42dcaf1385b9776f22',
};
let auth;
export async function googleIdToken() {
  if (!auth) {
    const app = getApps().find(app => app.name === 'patient-auth') || initializeApp(config, 'patient-auth');
    auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, provider);
    return await result.user.getIdToken();
  } finally {
    // Firebase stays in memory only; release its temporary provider session.
    await signOut(auth).catch(() => {});
  }
}
