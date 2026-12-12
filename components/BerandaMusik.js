"use client";
import { useEffect, useMemo, useState } from "react";
import { useMusik, hariWIB, Ikon } from "./MusikProvider";
import { toast } from "../lib/toast";
import MusikPage from "./MusikPage";

// Beranda /musik: Obor, Lagu jam segini, Selera kamu, Lanjutkan, lalu pencarian & daftar.
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const HARI = ["S", "S", "R", "K", "J", "S", "M"];

function bacaLog() {
  try { return JSON.parse(localStorage.getItem("zylra-log") || "[]"); } catch (e) { return []; }
}
function bacaObor() {
  try { return JSON.parse(localStorage.getItem("zylra-obor") || '{"hitung":0,"hari":null}'); } catch (e) { return { hitung: 0, hari: null }; }
}
const jamWIB = (ts) => new Date(ts + 7 * 3600000).getUTCHours();

export default function BerandaMusik() {
  const m = useMusik();
  const [log, setLog] = useState(null);
  const [obor, setObor] = useState(null);
  const [detailObor, setDetailObor] = useState(false);
  const [sekarang] = useState(() => Date.now());

  function muat() { setLog(bacaLog()); setObor(bacaObor()); }
  useEffect(() => {
    muat();
    window.addEventListener("zylra-log", muat);
    return () => window.removeEventListener("zylra-log", muat);
  }, []);

  const hariIni = hariWIB(sekarang);
  const nyala = !!obor && obor.hari === hariIni;

  // Hitungan per lagu (semua waktu)
  const hitung = useMemo(() => {
    const peta = new Map();
    (log || []).forEach((e) => {
      const r = peta.get(e.key) || { ...e, n: 0, terakhir: 0 };
      r.n += 1; r.terakhir = Math.max(r.terakhir, e.t);
      peta.set(e.key, r);
    });
    return [...peta.values()];
  }, [log]);

  const akrab = [...hitung].sort((a, b) => b.n - a.n).slice(0, 25);
  const top12 = akrab.slice(0, 12).map((x) => x.key);
  const terbaru = [...hitung].sort((a, b) => b.terakhir - a.terakhir).filter((x) => !top12.includes(x.key)).slice(0, 13);
  const campur = [...akrab.slice(0, 12), ...terbaru];
  const seminggu = sekarang - 7 * 86400000;
  const baru = [...hitung].filter((x) => x.terakhir >= seminggu).sort((a, b) => b.terakhir - a.terakhir).slice(0, 8);

  // Lagu jam segini: lagu yang sering diputar sekitar jam sekarang (±1 jam WIB)
  const jamIni = jamWIB(sekarang);
  const segini = useMemo(() => {
    const peta = new Map();
    (log || []).forEach((e) => {
      const j = jamWIB(e.t);
      if (Math.abs(j - jamIni) <= 1 || Math.abs(j - jamIni) >= 23) {
        const r = peta.get(e.key) || { ...e, n: 0 };
        r.n += 1; peta.set(e.key, r);
      }
    });
    return [...peta.values()].sort((a, b) => b.n - a.n);
  }, [log, jamIni]);

  // Hari yang ada catatan putar (untuk detail Obor)
  const hariDengar = useMemo(() => new Set((log || []).map((e) => hariWIB(e.t))), [log]);

  function ulangiObor() {
    if (!confirm("Mulai ulang hitungan Obor dari 0?")) return;
    localStorage.setItem("zylra-obor", JSON.stringify({ hitung: 0, hari: null }));
    window.dispatchEvent(new Event("zylra-log"));
  }

  function klikObor() {
    if (!nyala) toast("Hujan nih, nyalain lagi apinya yuk, puter 1 lagu aja");
    else setDetailObor(true);
  }

  return (
    <div className="bm-wrap">
      <style>{BM_CSS}</style>

      {detailObor ? (
        <DetailObor
          hitung={obor?.hitung || 0}
          nyala={nyala}
          hariDengar={hariDengar}
          onTutup={() => setDetailObor(false)}
          onUlang={ulangiObor}
        />
      ) : null}

      {/* ===== OBOR ===== */}
      <button className={"bm-obor" + (nyala ? " nyala" : " padam")} onClick={klikObor} aria-label="Obor hari beruntun">
        <div className="bm-api-tempat">
          {!nyala ? <><span className="bm-awan" /><span className="bm-tetes" style={{ "--i": 0 }} /><span className="bm-tetes" style={{ "--i": 1 }} /><span className="bm-tetes" style={{ "--i": 2 }} /><span className="bm-tetes" style={{ "--i": 3 }} /><span className="bm-tetes" style={{ "--i": 4 }} /><span className="bm-tetes" style={{ "--i": 5 }} /><span className="bm-tetes" style={{ "--i": 6 }} /><span className="bm-tetes" style={{ "--i": 7 }} /><span className="bm-tetes" style={{ "--i": 8 }} /><span className="bm-tetes" style={{ "--i": 9 }} /><span className="bm-tetes" style={{ "--i": 10 }} /><span className="bm-tetes" style={{ "--i": 11 }} /></> : null}
          <div className="bm-api">
            <svg viewBox="0 0 64 80" width="64" height="80" aria-hidden="true">
              <path d="M32 4c4 14 14 20 14 36 0 6-2 10-4 13 2-8-4-12-8-18-3 8-12 12-12 24 0 2 0 4 1 6-8-4-12-12-12-22C11 26 26 22 32 4z" fill={nyala ? "#ff7a1a" : "#6b7280"} />
              <path d="M32 40c2 6 6 9 6 16 0 4-2 7-6 9-4-2-6-5-6-9 0-7 4-10 6-16z" fill={nyala ? "#ffd27a" : "#9ca3af"} />
            </svg>
            {nyala ? <><span className="bm-bara b1" /><span className="bm-bara b2" /><span className="bm-bara b3" /><span className="bm-bara b4" /></> : null}
          </div>
        </div>
        <div className="bm-obor-teks">
          <div className={"bm-angka" + (nyala ? " baru" : "")}>{obor?.hitung ?? 0}</div>
          <div className="bm-label">hari beruntun</div>
          <div className="bm-pesan">{nyala ? "Apimu menyala, lanjutkan besok!" : "Dengarkan satu lagu hari ini supaya apinya tidak padam"}</div>
        </div>
        <span className="bm-panah"><Ikon n="next" size={18} /></span>
      </button>

      {/* ===== LAGU JAM SEGINI ===== */}
      <section className="bm-bagian">
        <div className="bm-judul-bagian">Sekitar pukul {String(jamIni).padStart(2, "0")}.00</div>
        {segini.length ? (
          <button className="bm-kartu-h" onClick={() => m.putar(segini.slice(0, 25), 0)}>
            {segini[0].sampul ? <img src={segini[0].sampul} alt="" /> : <div className="bm-cover-kosong" />}
            <div className="bm-kartu-info">
              <b>{segini[0].nama}</b>
              <span>{segini[0].artis}</span>
              <small>{segini.length} lagu di jam ini</small>
            </div>
          </button>
        ) : <div className="bm-kosong">Belum ada riwayat di jam ini.</div>}
      </section>

      {/* ===== SELERA KAMU ===== */}
      <section className="bm-bagian">
        <div className="bm-judul-bagian">Selera kamu</div>
        <div className="bm-tiga">
          <SeleraKartu label="Akrab" jumlah={akrab.length} onKlik={() => m.putar(akrab, 0)} cover={akrab[0]?.sampul} />
          <SeleraKartu label="Campur" jumlah={campur.length} onKlik={() => m.putar(campur, 0)} cover={campur[0]?.sampul} />
          <SeleraKartu label="Baru" jumlah={baru.length} onKlik={() => m.putar(baru, 0)} cover={baru[0]?.sampul} />
        </div>
      </section>

      {/* ===== LANJUTKAN ===== */}
      {m.riwayat?.length ? (
        <section className="bm-bagian">
          <div className="bm-judul-bagian">Lanjutkan</div>
          <div className="bm-lanjut">
            {m.riwayat[0].sampul ? <img src={m.riwayat[0].sampul} alt="" /> : <div className="bm-cover-kosong" />}
            <div className="bm-lanjut-info">
              <b>{m.riwayat[0].nama}</b>
              <span>{m.riwayat[0].artis}</span>
              <button className="bm-tombol" onClick={() => m.putar(m.riwayat, 0)}><Ikon n="play" size={16} /> Lanjutkan</button>
            </div>
          </div>
        </section>
      ) : null}

      {/* ===== PENCARIAN, LAGU GW, DAFTAR (yang sudah ada) ===== */}
      <MusikPage />
    </div>
  );
}

function SeleraKartu({ label, jumlah, onKlik, cover }) {
  return (
    <button className="bm-selera" onClick={onKlik} disabled={!jumlah}>
      {cover ? <img src={cover} alt="" /> : <div className="bm-cover-kosong" />}
      <b>{label}</b>
      <span>{jumlah} lagu</span>
    </button>
  );
}

// Detail Obor: kalender 30 hari (orange = didengar, abu-abu = bolong)
function DetailObor({ hitung, nyala, hariDengar, onTutup, onUlang }) {
  const hari = [];
  const now = Date.now();
  for (let i = 29; i >= 0; i--) {
    const ts = now - i * 86400000;
    const k = hariWIB(ts);
    hari.push({ k, dengar: hariDengar.has(k), tgl: new Date(ts + 7 * 3600000) });
  }
  return (
    <div className="bm-detail" role="dialog" aria-modal="true">
      <div className="bm-detail-kepala">
        <button onClick={onTutup} aria-label="Tutup">×</button>
        <b>Hari beruntun</b>
        <span />
      </div>
      <div className="bm-detail-angka">{hitung}</div>
      <div className="bm-detail-sub">{nyala ? "Apimu menyala hari ini" : "Api sedang padam. Dengarkan satu lagu hari ini."}</div>
      <div className="bm-kal-head">{HARI.map((h, i) => <span key={i}>{h}</span>)}</div>
      <div className="bm-kal">
        {hari.map((h) => (
          <div key={h.k} className={"bm-kal-hari" + (h.dengar ? " on" : "")} title={h.k}>
            {h.tgl.getUTCDate()}
          </div>
        ))}
      </div>
      <div className="bm-detail-bawah">
        <span>{BULAN[hari[0].tgl.getUTCMonth()]} – {BULAN[hari[29].tgl.getUTCMonth()]}</span>
        <button onClick={onUlang}>Mulai ulang</button>
      </div>
    </div>
  );
}

const BM_CSS = `
.bm-wrap { display: flex; flex-direction: column; gap: 22px; }
.bm-bagian { display: flex; flex-direction: column; gap: 10px; }
.bm-judul-bagian { font-size: 13px; color: #9ca3af; font-weight: 600; }
.bm-kosong { color: #6b7280; font-size: 13px; padding: 10px 2px; }

/* ----- OBOR ----- */
.bm-obor { position: relative; display: flex; align-items: center; gap: 14px; width: 100%; padding: 16px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.1); background: #121212; color: #f4f4f4; text-align: left; cursor: pointer; overflow: hidden; }
.bm-obor.nyala { background: linear-gradient(180deg, rgba(255,120,0,0.25), rgba(18,18,18,1) 85%); border-color: rgba(255,120,0,0.45); }
.bm-api-tempat { position: relative; width: 84px; height: 96px; flex-shrink: 0; display: grid; place-items: center; }
.bm-api { position: relative; width: 64px; height: 80px; transform-origin: 50% 100%; }
.bm-obor.nyala .bm-api { animation: bmGoyang .6s ease-in-out infinite alternate, bmNaik .8s ease-in-out infinite alternate; }
.bm-obor.nyala .bm-api-tempat::before { content: ""; position: absolute; inset: 10px 4px; border-radius: 50%; background: rgba(255,120,0,0.7); filter: blur(18px); animation: bmGlow 1.2s ease-in-out infinite alternate; }
.bm-api svg { position: relative; display: block; }
.bm-bara { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: #ffb347; left: 50%; bottom: 10px; opacity: 0; }
.bm-bara.b1 { animation: bmBara 1.6s linear infinite; margin-left: -18px; }
.bm-bara.b2 { animation: bmBara 1.6s linear .35s infinite; margin-left: 10px; }
.bm-bara.b3 { animation: bmBara 1.6s linear .7s infinite; margin-left: -4px; }
.bm-bara.b4 { animation: bmBara 1.6s linear 1.05s infinite; margin-left: 16px; }
.bm-obor-teks { flex: 1; min-width: 0; }
.bm-angka { font-size: 40px; font-weight: 800; line-height: 1; color: #9ca3af; }
.bm-angka.baru { color: #ffd27a; animation: bmBaru .4s ease-out both; }
.bm-label { font-size: 14px; color: #d1d5db; margin-top: 2px; }
.bm-pesan { font-size: 13px; color: #9ca3af; margin-top: 6px; line-height: 1.4; }
.bm-panah { color: #9ca3af; flex-shrink: 0; }
/* Hujan (padam): tetes kecil jatuh di dalam kartu */
.bm-obor.padam .bm-api { filter: grayscale(1); opacity: .85; }
.bm-awan { position: absolute; left: 14px; top: 2px; width: 56px; height: 22px; border-radius: 999px; background: rgba(156,163,175,0.55); filter: blur(4px); animation: bmAwan 3s ease-in-out infinite alternate; z-index: 2; }
.bm-tetes { position: absolute; top: -8px; left: calc(var(--i) * 7% + 6%); width: 1px; height: 8px; background: rgba(150,180,255,0.5); animation: bmJatuh calc(1.1s + var(--i) * 0.13s) linear infinite; animation-delay: calc(var(--i) * -0.2s); z-index: 1; }

/* ----- Selera ----- */
.bm-tiga { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.bm-selera { display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: 16px; background: #121212; border: 1px solid rgba(255,255,255,0.08); color: #f4f4f4; text-align: left; cursor: pointer; min-width: 0; }
.bm-selera img, .bm-selera .bm-cover-kosong { width: 100%; aspect-ratio: 1 / 1; border-radius: 12px; object-fit: cover; }
.bm-selera b { font-size: 13px; }
.bm-selera span { font-size: 11px; color: #9ca3af; }
.bm-selera:disabled { opacity: .5; }

/* ----- Kartu horizontal & Lanjutkan ----- */
.bm-kartu-h { display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 16px; background: #121212; border: 1px solid rgba(255,255,255,0.08); color: #f4f4f4; text-align: left; cursor: pointer; width: 100%; }
.bm-kartu-h img, .bm-kartu-h .bm-cover-kosong { width: 64px; height: 64px; border-radius: 12px; object-fit: cover; flex-shrink: 0; }
.bm-kartu-info { min-width: 0; flex: 1; display: flex; flex-direction: column; }
.bm-kartu-info b { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bm-kartu-info span { font-size: 12px; color: #9ca3af; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bm-kartu-info small { font-size: 11px; color: #6b7280; margin-top: 2px; }
.bm-lanjut { display: flex; gap: 14px; align-items: center; padding: 14px; border-radius: 18px; background: #121212; border: 1px solid rgba(255,255,255,0.08); }
.bm-lanjut img, .bm-lanjut .bm-cover-kosong { width: 96px; height: 96px; border-radius: 14px; object-fit: cover; flex-shrink: 0; }
.bm-lanjut-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.bm-lanjut-info b { font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bm-lanjut-info span { font-size: 13px; color: #9ca3af; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bm-tombol { margin-top: 8px; align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 16px; border: 0; border-radius: 999px; background: #f4f4f4; color: #0a0a0a; font: inherit; font-weight: 700; cursor: pointer; }
.bm-cover-kosong { background: #1f1f1f; }

/* ----- Detail Obor ----- */
.bm-detail { position: fixed; inset: 0; z-index: 130; background: #0a0a0a; color: #f4f4f4; padding: calc(12px + env(safe-area-inset-top,0px)) 18px 24px; overflow-y: auto; animation: bmNaikDetail .3s ease-out both; }
.bm-detail-kepala { display: flex; align-items: center; justify-content: space-between; }
.bm-detail-kepala button { width: 40px; height: 40px; border: 0; background: none; color: #f4f4f4; font-size: 26px; cursor: pointer; }
.bm-detail-angka { font-size: 64px; font-weight: 800; text-align: center; margin-top: 8px; color: #ffd27a; }
.bm-detail-sub { text-align: center; color: #9ca3af; font-size: 14px; margin-bottom: 20px; }
.bm-kal-head, .bm-kal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
.bm-kal-head span { text-align: center; font-size: 11px; color: #6b7280; }
.bm-kal { margin-top: 6px; }
.bm-kal-hari { aspect-ratio: 1 / 1; border-radius: 10px; background: #1f1f1f; color: #6b7280; display: grid; place-items: center; font-size: 13px; font-weight: 600; }
.bm-kal-hari.on { background: linear-gradient(180deg, #ff9a3c, #ff5a00); color: #fff; }
.bm-detail-bawah { display: flex; justify-content: space-between; align-items: center; margin-top: 22px; color: #9ca3af; font-size: 13px; }
.bm-detail-bawah button { min-height: 42px; padding: 0 16px; border-radius: 12px; border: 1px solid #ff5a00; background: none; color: #ff8a3c; font: inherit; font-weight: 600; cursor: pointer; }

/* ----- Animasi (transform + opacity saja) ----- */
@keyframes bmGoyang { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
@keyframes bmNaik { from { transform: scale(1); } to { transform: scale(1.12); } }
@keyframes bmGlow { from { opacity: .6; } to { opacity: 1; } }
@keyframes bmBara { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(-46px) translateX(4px); opacity: 0; } }
@keyframes bmBaru { 0% { transform: scale(1.2); } 100% { transform: scale(1); } }
@keyframes bmAwan { from { transform: translateX(-4px); } to { transform: translateX(4px); } }
@keyframes bmJatuh { 0% { transform: translateY(0); opacity: 0; } 10% { opacity: 1; } 100% { transform: translateY(96px); opacity: 0; } }
@keyframes bmNaikDetail { from { transform: translateY(100%); } to { transform: none; } }

@media (prefers-reduced-motion: reduce) {
  .bm-api, .bm-api-tempat::before, .bm-bara, .bm-awan, .bm-tetes, .bm-angka.baru, .bm-detail { animation: none !important; }
  .bm-bara { display: none; }
}
`;
