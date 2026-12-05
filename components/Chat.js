"use client";
import { toast } from "../lib/toast";
import { useBahasa } from "../lib/bahasa";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import KnotLoader from "./KnotLoader";

const STIKER = ["🤖", "🏆", "👍", "🔥", "😂", "🎉", "💪", "🙏", "⚡", "🎵", "🥁", "🚀"];

async function token() { const { data } = await supabase.auth.getSession(); return data.session?.access_token; }

// Live chat: ruang publik untuk semua anggota dan ruang privat dengan kode.
export default function Chat({ user, admin }) {
  const { tr } = useBahasa();
  const [rooms, setRooms] = useState(null);
  const [aktif, setAktif] = useState(null);
  const [pesan, setPesan] = useState([]);
  const [teks, setTeks] = useState("");
  const [info, setInfo] = useState("");
  const [kodeGabung, setKodeGabung] = useState("");
  const [namaBaru, setNamaBaru] = useState("");
  const [kodeBaru, setKodeBaru] = useState("");
  const [laporan, setLaporan] = useState([]);
  const akhir = useRef(null);

  async function muatRuang() {
    const { data, error } = await supabase.from("chat_room").select("id, nama, tipe").order("created_at");
    if (error) setInfo("Gagal memuat ruang: " + error.message);
    setRooms(data || []);
    if (!aktif && data?.[0]) setAktif(data[0].id);
  }
  useEffect(() => { muatRuang(); }, []);

  // Muat pesan + langganan realtime untuk ruang aktif
  useEffect(() => {
    if (!aktif) return;
    let batal = false;
    supabase.from("chat_pesan").select("*").eq("room_id", aktif).order("created_at", { ascending: true }).limit(200)
      .then(({ data }) => { if (!batal) setPesan(data || []); });

    const ch = supabase.channel("chat-" + aktif)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_pesan", filter: `room_id=eq.${aktif}` },
        (payload) => setPesan((p) => (p.some((x) => x.id === payload.new.id) ? p : [...p, payload.new])))
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_pesan" },
        (payload) => setPesan((p) => p.filter((x) => x.id !== payload.old.id)))
      .subscribe();

    return () => { batal = true; supabase.removeChannel(ch); };
  }, [aktif]);

  useEffect(() => { akhir.current?.scrollIntoView({ behavior: "smooth" }); }, [pesan]);

  async function kirim(kind, isi) {
    setInfo("");
    const r = await fetch("/api/chat/kirim", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await token()) },
      body: JSON.stringify({ room_id: aktif, kind, isi }),
    });
    const j = await r.json();
    if (!r.ok) { toast(j.error || "Gagal mengirim.", "err"); return setInfo(j.error || "Gagal mengirim."); }
    if (kind === "teks") setTeks("");
  }

  async function hapus(id) {
    const { error } = await supabase.from("chat_pesan").delete().eq("id", id);
    if (error) setInfo("Gagal menghapus: " + error.message);
  }

  async function bekukan(uid, nama) {
    if (!confirm(`Bekukan akun ${nama}? Akun tidak bisa masuk sampai dibuka lagi.`)) return;
    const r = await fetch("/api/admin/akun", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await token()) },
      body: JSON.stringify({ user_id: uid, aksi: "bekukan" }),
    });
    const j = await r.json();
    setInfo(r.ok ? `Akun ${nama} dibekukan.` : j.error);
  }

  async function lapor(id) {
    const alasan = prompt("Alasan melaporkan pesan ini (opsional):") ?? null;
    if (alasan === null) return;
    const r = await fetch("/api/chat/lapor", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await token()) },
      body: JSON.stringify({ pesan_id: id, alasan }),
    });
    setInfo(r.ok ? "Terima kasih, laporan sudah dikirim ke admin." : "Gagal melapor.");
  }

  async function bukaLaporan() {
    const { data } = await supabase.from("chat_laporan").select("id, alasan, pesan_id, created_at").order("created_at", { ascending: false }).limit(30);
    setLaporan(data || []);
  }

  async function gabung(e) {
    e.preventDefault();
    const r = await fetch("/api/chat/room", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await token()) },
      body: JSON.stringify({ aksi: "gabung", kode: kodeGabung }),
    });
    const j = await r.json();
    if (!r.ok) return setInfo(j.error);
    setKodeGabung(""); setInfo(`Bergabung ke ${j.nama}.`); muatRuang();
  }

  async function buatRuang(e) {
    e.preventDefault();
    const r = await fetch("/api/chat/room", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await token()) },
      body: JSON.stringify({ aksi: "buat", nama: namaBaru }),
    });
    const j = await r.json();
    if (!r.ok) return setInfo(j.error);
    setKodeBaru(j.kode); setNamaBaru(""); muatRuang();
  }

  if (rooms === null) return <KnotLoader label="Memuat chat…" full={false} />;
  const ruangAktif = rooms.find((r) => r.id === aktif);

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">{tr("Ruang")}</div>
        <label className="field"><span>{tr("Pilih ruang")}</span>
          <select value={aktif || ""} onChange={(e) => setAktif(e.target.value)}>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.nama}{r.tipe === "privat" ? " (privat)" : ""}</option>)}
          </select>
        </label>
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <h3 className="card-title">{ruangAktif?.nama || "Chat"}</h3>
        <div style={{ maxHeight: 420, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
          {pesan.length === 0 ? <div className="empty">{tr("Belum ada pesan. Mulai diskusi!")}</div> : pesan.map((m) => (
            <div key={m.id} className="note" style={{ alignSelf: m.user_id === user.id ? "flex-end" : "flex-start", maxWidth: "85%" }}>
              <b>{m.user_id === user.id ? "Kamu" : m.nama}</b>
              <div style={{ fontSize: m.kind === "stiker" ? 34 : 15 }}>{m.isi}</div>
              <div style={{ display: "flex", gap: 10, fontSize: 12 }}>
                <span>{new Date(m.created_at).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })}</span>
                {m.user_id !== user.id ? <button onClick={() => lapor(m.id)} style={{ background: "none", border: 0, color: "inherit", padding: 0 }}>Lapor</button> : null}
                {admin ? <button onClick={() => hapus(m.id)} style={{ background: "none", border: 0, color: "#dc2626", padding: 0 }}>{tr("Hapus")}</button> : null}
                {admin && m.user_id !== user.id ? <button onClick={() => bekukan(m.user_id, m.nama)} style={{ background: "none", border: 0, color: "#dc2626", padding: 0 }}>Bekukan</button> : null}
              </div>
            </div>
          ))}
          <div ref={akhir} />
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {STIKER.map((s) => (
            <button key={s} className="icon-btn" onClick={() => kirim("stiker", s)} aria-label={"Stiker " + s}>{s}</button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (teks.trim()) kirim("teks", teks); }} className="row2" style={{ marginTop: 10 }}>
          <input value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={tr("Tulis pesan")} maxLength={300} />
          <button className="btn btn-primary">{tr("Kirim")}</button>
        </form>
        {info ? <div className="note">{info}</div> : null}
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{tr("Ruang privat")}</div>
        <h3 className="card-title">{tr("Masuk dengan kode")}</h3>
        <form onSubmit={gabung} className="row2">
          <input value={kodeGabung} onChange={(e) => setKodeGabung(e.target.value)} placeholder={tr("Kode ruang")} maxLength={12} />
          <button className="btn btn-ghost">{tr("Gabung")}</button>
        </form>
      </div>

      {admin ? (
        <>
          <form className="fitur-card auth-form" onSubmit={buatRuang} style={{ marginTop: 14 }}>
            <div className="eyebrow">{tr("Admin")}</div>
            <h3 className="card-title">{tr("Buat ruang privat")}</h3>
            <label className="field"><span>{tr("Nama ruang")}</span><input value={namaBaru} onChange={(e) => setNamaBaru(e.target.value)} placeholder="Misal: Panitia lomba" required /></label>
            <button className="btn btn-primary btn-block">{tr("Buat ruang")}</button>
            {kodeBaru ? <div className="note">Kode ruang: <b>{kodeBaru}</b>. Bagikan hanya ke yang berhak.</div> : null}
          </form>
          <div className="fitur-card" style={{ marginTop: 14 }}>
            <div className="eyebrow">{tr("Admin")}</div>
            <h3 className="card-title">{tr("Laporan pesan")}</h3>
            <button className="btn btn-ghost" onClick={bukaLaporan}>{tr("Muat laporan")}</button>
            <ul className="list" style={{ marginTop: 10 }}>
              {laporan.map((l) => <li key={l.id}><span>{l.alasan || "Tanpa alasan"}</span><small>{l.pesan_id.slice(0, 8)}</small></li>)}
            </ul>
          </div>
        </>
      ) : null}
    </>
  );
}
