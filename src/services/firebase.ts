import { initializeApp, getApps, deleteApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { FirebaseConfigData } from '../types/game';

const STORAGE_KEY = 'hbr_firebase_config_v1';
const LOCAL_MODE_SENTINEL = '__FORCE_LOCAL__';

export const DEFAULT_FIREBASE_CONFIG: FirebaseConfigData = {
  apiKey: 'AIzaSyDnpbr1L8OTzUDcqeFxAR9xoLaIwJQCtek',
  authDomain: 'x20-royale.firebaseapp.com',
  projectId: 'x20-royale',
  storageBucket: 'x20-royale.firebasestorage.app',
  messagingSenderId: '905780587230',
  appId: '1:905780587230:web:1adeb5410f030fa2d8f04f',
};

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;

export function getEnvFirebaseConfig(): FirebaseConfigData | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;
  if (!apiKey || !projectId || !appId) return null;

  return {
    apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId,
  };
}

export function getStoredFirebaseConfig(): FirebaseConfigData | null | typeof LOCAL_MODE_SENTINEL {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    if (raw === LOCAL_MODE_SENTINEL) return LOCAL_MODE_SENTINEL;
    const parsed = JSON.parse(raw) as FirebaseConfigData;
    if (parsed.apiKey && parsed.projectId && parsed.appId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getActiveFirebaseConfig(): FirebaseConfigData | null {
  const stored = getStoredFirebaseConfig();
  if (stored === LOCAL_MODE_SENTINEL) return null;
  return stored || getEnvFirebaseConfig() || DEFAULT_FIREBASE_CONFIG;
}

export function saveFirebaseConfig(config: FirebaseConfigData | null): void {
  if (!config) {
    localStorage.setItem(STORAGE_KEY, LOCAL_MODE_SENTINEL);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }
}

export async function initFirebaseDb(): Promise<Firestore | null> {
  const config = getActiveFirebaseConfig();
  if (!config) {
    dbInstance = null;
    return null;
  }

  try {
    if (getApps().length > 0) {
      await Promise.all(getApps().map((a) => deleteApp(a)));
    }
    appInstance = initializeApp(config);
    dbInstance = getFirestore(appInstance);
    try {
      await enableIndexedDbPersistence(dbInstance);
    } catch {
      // Multi-tab or unsupported browser: Firestore still works in memory
    }
    return dbInstance;
  } catch (err) {
    console.error('Error initializing Firebase:', err);
    dbInstance = null;
    return null;
  }
}

export function getDb(): Firestore | null {
  return dbInstance;
}

export function isFirebaseReady(): boolean {
  return dbInstance !== null;
}
