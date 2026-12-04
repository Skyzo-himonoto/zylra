// Pengiriman Web Push (server). Kunci VAPID ada di Vercel.
import webpush from "web-push";

export function siapkanPush() {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) throw new Error("Kunci VAPID belum diatur");
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@zylra.app", pub, priv);
  return webpush;
}
