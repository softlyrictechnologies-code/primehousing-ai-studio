import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

const getEnv = (key) => {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    return import.meta.env[key];
  }
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  return '';
};

export const resolveAppCheckSiteKey = (rawKey = getEnv('VITE_FIREBASE_APP_CHECK_SITE_KEY')) => {
  const clean = String(rawKey || '').trim();
  if (!clean || clean.startsWith('MY_') || clean.startsWith('YOUR_')) {
    return '';
  }
  return clean;
};

const firebaseConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY') || 'AIzaSyAyz1if2QntTkbcXc6cucm3QvlGRxTRxlM',
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN') || 'prime-housing-72330.firebaseapp.com',
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID') || 'prime-housing-72330',
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET') || 'prime-housing-72330.firebasestorage.app',
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || '109727454488',
  appId: getEnv('VITE_FIREBASE_APP_ID') || '1:109727454488:web:9e5e35eddb61c577343a6d',
  measurementId: getEnv('VITE_FIREBASE_MEASUREMENT_ID') || 'G-5QC8ZG3WCC',
};

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID =
  String(getEnv('VITE_FIRESTORE_DATABASE_ID') || getEnv('VITE_FIREBASE_DATABASE_ID') || '').trim() ||
  '(default)';

const existingApps = getApps();
export const app = existingApps.length > 0 ? existingApps[0] : initializeApp(firebaseConfig);

function createFirestoreDb(firebaseApp) {
  const useNamedDb = FIRESTORE_DATABASE_ID && FIRESTORE_DATABASE_ID !== '(default)';
  if (typeof initializeFirestore === 'function') {
    try {
      return useNamedDb
        ? initializeFirestore(
            firebaseApp,
            { experimentalForceLongPolling: true },
            FIRESTORE_DATABASE_ID
          )
        : initializeFirestore(firebaseApp, {
            experimentalForceLongPolling: true,
          });
    } catch {
      // Reuse existing Firestore instance if already initialized
    }
  }
  return useNamedDb ? getFirestore(firebaseApp, FIRESTORE_DATABASE_ID) : getFirestore(firebaseApp);
}

export const db = createFirestoreDb(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

let appCheckInstance = null;
const appCheckSiteKey = resolveAppCheckSiteKey();
if (typeof window !== 'undefined' && appCheckSiteKey) {
  try {
    appCheckInstance = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (error) {
    console.warn('[Firebase:AppCheck] Initialization skipped:', error);
  }
}

export const appCheck = appCheckInstance;
