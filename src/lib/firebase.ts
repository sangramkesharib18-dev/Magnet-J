import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

let memoryBearerToken: string | null = null;

export function setMemoryAuthToken(token: string | null) {
  memoryBearerToken = token;
}

export function getMemoryAuthToken(): string | null {
  return memoryBearerToken;
}

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);

export const logOut = async () => {
  memoryBearerToken = null;
  if (auth.currentUser) {
    await signOut(auth);
  }
};

export async function getActiveAuthToken(): Promise<string | null> {
  await auth.authStateReady();
  if (auth.currentUser) {
    return auth.currentUser.getIdToken();
  }
  return memoryBearerToken;
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = await getActiveAuthToken();
  if (!token) {
    throw new Error('User must be signed in.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
