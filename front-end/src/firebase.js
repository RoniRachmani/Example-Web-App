import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';

// Public by design: this identifies the Firebase project, it isn't a secret.
const firebaseConfig = {
  apiKey: "AIzaSyBOvRp1nW0P7L6-A5gdGZtOoZxVQyfX_aU",
  authDomain: "full-stack-react-493e2.firebaseapp.com",
  projectId: "full-stack-react-493e2",
  storageBucket: "full-stack-react-493e2.firebasestorage.app",
  messagingSenderId: "899179658141",
  appId: "1:899179658141:web:f2c9005f4ce13eaa1e8d74",
  measurementId: "G-4WEWF7PCTH"
};

const app = initializeApp(firebaseConfig);

// Email/password auth only: omitting browserPopupRedirectResolver prevents the
// SDK from injecting apis.google.com/js/api.js (which violates our CSP) and lets
// the bundler tree-shake popup/redirect code out of the bundle.
export const auth = initializeAuth(app, {
  persistence: [
    indexedDBLocalPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
  ],
});
