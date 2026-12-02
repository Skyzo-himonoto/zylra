// Konfigurasi Firebase untuk web. Kunci web memang boleh di frontend;
// keamanan dijaga oleh Authentication dan aturan Firestore (firestore.rules).
import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBDtUzgKhrJNUfLvLSlrY5shpT5aYljus4",
  authDomain: "zylra-8e4c3.firebaseapp.com",
  projectId: "zylra-8e4c3",
  storageBucket: "zylra-8e4c3.firebasestorage.app",
  messagingSenderId: "513335956957",
  appId: "1:513335956957:web:0f4d6321a3b02227ebd234",
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
