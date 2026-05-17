import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseApp = null;

export function getFirebaseApp() {
  if (firebaseApp) return firebaseApp;
  const { projectId, clientEmail, privateKey } = env.firebase;
  if (!projectId || !clientEmail || !privateKey || privateKey.includes('YOUR_KEY')) {
    return null;
  }
  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert({ projectId, clientEmail, privateKey })
  });
  return firebaseApp;
}

export async function sendPushNotification(token, payload) {
  const app = getFirebaseApp();
  if (!app || !token) return { skipped: true };
  return admin.messaging().send({ token, notification: payload.notification, data: payload.data || {} });
}

