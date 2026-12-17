import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { connectToDB } from './db.js';
import { loadMongoPassword } from './secrets.js';
dotenv.config();

// Verifying ID tokens needs only the project ID and Google's public
// certificates, so there's no service account key. App Engine sets
// GOOGLE_CLOUD_PROJECT; the fallback is the public ID from front-end/src/firebase.js.
initializeApp({
  projectId: process.env.GOOGLE_CLOUD_PROJECT ?? 'full-stack-react-493e2'
});

const PORT = process.env.PORT || 8000;

async function start() {
  await loadMongoPassword();
  const { db } = await connectToDB();
  const app = createApp({ db, verifyIdToken: token => getAuth().verifyIdToken(token) });

  app.listen(PORT, function () {
    console.log('Server is listening on port ' + PORT);
  });
}

start();
