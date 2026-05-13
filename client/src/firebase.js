import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

/** Prefer `.env`; never commit real keys — use Firebase Console Project settings → Web app SDK snippet. */
const firebaseConfig = {
  apiKey: "AIzaSyDi2w0GbZyvtbmjU_w3-nhJGnizBKZoIS0",
  authDomain: "project-5315f.firebaseapp.com",
  projectId: "project-5315f",
  storageBucket: "project-5315f.firebasestorage.app",
  messagingSenderId: "180525463080",
  appId: "1:180525463080:web:0f41018ede53fcf4ce671d",
  measurementId: "G-NMESGX8DQP"
};

const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId', 'messagingSenderId'];
const hasValidFirebaseConfig = requiredKeys.every((key) => Boolean(firebaseConfig[key]));

let auth = null;
if (hasValidFirebaseConfig) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
} else {
  console.warn(
    'Firebase config is incomplete. Set REACT_APP_FIREBASE_* in client `.env` and restart `npm start`.'
  );
}

export { auth, hasValidFirebaseConfig };
