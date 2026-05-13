const admin = require('firebase-admin');

const initializeFirebaseAdmin = () => {
  if (admin.apps.length > 0) return admin;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY
    ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : undefined;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Missing Firebase Admin credentials in environment variables');
  }

  admin.initializeApp({
    credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
  });

  return admin;
};

const verifyFirebaseToken = async (idToken) => {
  const firebaseAdmin = initializeFirebaseAdmin();
  return firebaseAdmin.auth().verifyIdToken(idToken);
};

module.exports = { verifyFirebaseToken };
