import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAeuqhWqV898PbstR-7XEC2fI1skhcn94Y',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'sistema-color-comisaria.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'sistema-color-comisaria',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'sistema-color-comisaria.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '336160750244',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:336160750244:web:ded2040fb4844b069dc431',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-GB1DH0WXHF'
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const authReady = signInAnonymously(auth).catch(error => {
  throw new Error(`No se pudo iniciar la sesión anónima de Firebase: ${error.message}`);
});
