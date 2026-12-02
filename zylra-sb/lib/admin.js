// Firebase Admin untuk server (API route). Kredensial dibaca dari variabel rahasia di Vercel.
// JANGAN taruh file kunci di folder proyek atau di chat.
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function ambilApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT belum diatur");
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

export const adminApp = () => ambilApp();
export const adminAuth = () => getAuth(ambilApp());
export const adminDb = () => getFirestore(ambilApp());
