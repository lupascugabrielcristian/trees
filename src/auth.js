import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth';
import { getStorage, ref, uploadBytes, getBlob } from 'firebase/storage';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = Object.values(config).every(Boolean) ? initializeApp({ ...config, storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET }) : null;
const auth = app ? getAuth(app) : null;

export function watchAuth(callback) {
  if (auth) return onAuthStateChanged(auth, callback);
  callback(null);
}

export function login(email, password) {
  if (!auth) throw new Error('Firebase is not configured. See the README for setup.');
  return signInWithEmailAndPassword(auth, email, password);
}

export function register(email, password) {
  if (!auth) throw new Error('Firebase is not configured. See the README for setup.');
  return createUserWithEmailAndPassword(auth, email, password);
}

export function sendLoginLink(email) {
  if (!auth) throw new Error('Firebase is not configured. See the README for setup.');
  const url = new URL(import.meta.env.BASE_URL, window.location.origin).href;
  return sendSignInLinkToEmail(auth, email, { url, handleCodeInApp: true });
}

export function isLoginLink() {
  return Boolean(auth && isSignInWithEmailLink(auth, window.location.href));
}

export function completeLoginLink(email) {
  return signInWithEmailLink(auth, email, window.location.href);
}

export function logout() {
  return signOut(auth);
}

export async function saveCloudBackup(data, userId) {
  if (!app || !import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) throw new Error('Firebase Storage is not configured. See the README for setup.');
  if (!auth.currentUser || auth.currentUser.uid !== userId) throw new Error('Your account changed. Please try again.');
  await uploadBytes(ref(getStorage(app), `backups/${userId}/grove.db`), data, { contentType: 'application/json' });
}

export async function loadCloudBackup(userId) {
  if (!app || !import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) throw new Error('Firebase Storage is not configured. See the README for setup.');
  if (!auth.currentUser || auth.currentUser.uid !== userId) throw new Error('Your account changed. Please try again.');
  let timeout;
  try {
    const backup = await Promise.race([
      getBlob(ref(getStorage(app), `backups/${userId}/grove.db`), 10 * 1024 * 1024),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error('Cloud download timed out. Check your connection and the Storage bucket CORS configuration.')), 15000);
      }),
    ]);
    if (!auth.currentUser || auth.currentUser.uid !== userId) throw new Error('Your account changed. Please try again.');
    return backup;
  } finally {
    clearTimeout(timeout);
  }
}
