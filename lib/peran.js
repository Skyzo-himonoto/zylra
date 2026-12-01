// Peran pengguna. Admin diatur manual di Firestore: users/{uid}.role = "admin".
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

// Pastikan dokumen profil ada (role default "anggota"). Tidak mengubah role yang sudah ada.
export async function pastikanProfil(user) {
  const ref = doc(db, "users", user.uid);
  const s = await getDoc(ref);
  if (!s.exists()) {
    await setDoc(ref, { nama: user.displayName || "", email: user.email || "", role: "anggota", created_at: serverTimestamp() });
    return "anggota";
  }
  return s.data().role || "anggota";
}

export async function ambilRole(uid) {
  const s = await getDoc(doc(db, "users", uid));
  return s.exists() ? s.data().role || "anggota" : "anggota";
}
