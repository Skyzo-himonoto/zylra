// Service worker: menampilkan notifikasi push dari Zylra.
self.addEventListener("push", (event) => {
  let data = { judul: "Zylra", isi: "Ada info baru" };
  try { data = event.data.json(); } catch (e) {}
  event.waitUntil(self.registration.showNotification(data.judul, { body: data.isi }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/home"));
});
