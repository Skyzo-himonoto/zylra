// Pemberitahuan singkat. Panggil: toast("Absen tercatat") atau toast("Gagal menyimpan", "err")
export function toast(pesan, tipe = "ok") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("zylra-toast", { detail: { pesan, tipe, id: Date.now() + Math.random() } }));
}
