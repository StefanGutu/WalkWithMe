/**
 * Firebase Configuration
 *
 * Pentru a configura Firebase:
 * 1. Mergi la https://console.firebase.google.com/
 * 2. Creează un proiect nou sau selectează unul existent
 * 3. Adaugă o aplicație Web
 * 4. Copiază configurația și înlocuiește valorile de mai jos
 * 5. Activează Authentication > Sign-in method > Email/Password
 */

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import Constants from 'expo-constants';

// Firebase configuration
// IMPORTANT: Configurează variabilele în fișierul .env
// Valorile sunt citite prin app.config.js din .env
const firebaseConfig = {
  apiKey: Constants.expoConfig?.extra?.firebaseApiKey,
  authDomain: Constants.expoConfig?.extra?.firebaseAuthDomain,
  projectId: Constants.expoConfig?.extra?.firebaseProjectId,
  storageBucket: Constants.expoConfig?.extra?.firebaseStorageBucket,
  messagingSenderId: Constants.expoConfig?.extra?.firebaseMessagingSenderId,
  appId: Constants.expoConfig?.extra?.firebaseAppId,
};

// Initialize Firebase only once
let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

// Initialize Auth for Web
// Firebase Web SDK gestionează automat persistența în browser (localStorage)
const auth: Auth = getAuth(app);

// Initialize Firestore
const db: Firestore = getFirestore(app);

export { app, auth, db };
