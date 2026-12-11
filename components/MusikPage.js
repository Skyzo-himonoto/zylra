"use client";
import { useEffect, useState } from "react";
import { useMusik } from "./MusikProvider";
import KnotLoader from "./KnotLoader";

// Zylra Music di dalam aplikasi: dua tab, YouTube Music dan Audius.
// Audius diputar lewat pemutar global (tetap jalan saat pindah halaman).
// YouTube diputar lewat pemutar YouTube (tidak bisa di latar belakang).
const AUDIUS = "https://api.audius.co/v1";
const APP = "app_name=zylra";
const LAGU_GW_ID = "1691726205"; // Zylra Pagi (@cszylra)

const artwork = (t) => t?.artwork?.["480x480"] || t?.artwork?.["150x150"] || "";
const streamUrl = (t) => t?.stream_url || `${AUDIUS}/tracks/${t.id}/stream?${APP}`;
const kiriman = (t) => ({ id: "a" + t.id, nama: t.title, artis: t.user?.name || "", sampul: artwork(t), audio: streamUrl(t) });

export default function MusikPage() {
  const m = useMusik();
  const [tab, setTab] = useState("audius");

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">Zylra Music</div>
        <h2>Musik</h2>
        <div className="row2" style={{ marginTop: 10 }}>
          <button className={tab === "yt" ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setTab("yt")}>YouTube Music</button>
          <button className={tab === "audius" ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setTab("audius")}>Audius</button>
        </div>
      </div>
      <div style={{ marginTop: 14 }}>
        {tab === "yt" ? <TabYouTube /> : <TabAudius />}
      </div>
    </>
  );
}

function TabAudius() {
  const m = useMusik();
  const [laguGw, setLaguGw] = useState(null);
  const [trending, setTrending] = useState(null);
  const [q, setQ] = useState("");
  const [pesan, setPesan] = useState("");

  async function ambil(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error("Audius tidak bisa dihubungi (" + r.status + ").");
    return r.json();
  }

  async function muatTrending() {
    setPesan("");
    try {
      const j = await ambil(`${AUDIUS}/tracks/trending?genre=lofi&limit=20&${APP}`);
      setTrending(j.data || []);
    } catch (e) { setTrending([]); setPesan(e.message); }
  }

  async function cari(kata) {
    setPesan(""); setTrending(null);
    try {
      const j = await ambil(`${AUDIUS}/tracks/search?query=${encodeURIComponent(kata)}&${APP}`);
      setTrending(j.data || []);
      if (!(j.data || []).length) setPesan("Lagu itu belum ada di Audius. Coba judul atau artis lain.");
    } catch (e) { setTrending([]); setPesan(e.message); }
  }

  useEffect(() => {
    ambil(`${AUDIUS}/tracks/${LAGU_GW_ID}?${APP}`).then((j) => setLaguGw(j.data)).catch(() => setLaguGw(false));
    muatTrending();
  }, []);

  const daftar = (trending || []).map(kiriman);

  return (
    <>
      <div className="fitur-card">
        <div className="eyebrow">Lagu Gw</div>
        {laguGw === null ? <KnotLoader label="Memuat…" full={false} /> : laguGw === false ? <div className="note">Lagu Zylra belum bisa dimuat.</div> : (
          <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 10 }}>
            {artwork(laguGw) ? <img src={artwork(laguGw)} alt="" style={{ width: 84, height: 84, borderRadius: 16, objectFit: "cover" }} /> : null}
            <div style={{ minWidth: 0, flex: 1 }}>
              <b>{laguGw.title}</b>
              <p style={{ margin: "4px 0 10px", fontSize: 13 }}>{laguGw.description || "Lagu latar orisinal untuk Zylra."}</p>
              <button className="btn btn-primary" onClick={() => m.mainkan([kiriman(laguGw)], 0)}>Putar</button>
            </div>
          </div>
        )}
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <form onSubmit={(e) => { e.preventDefault(); const k = q.trim(); k ? cari(k) : muatTrending(); }} className="row2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Judul atau artis" maxLength={80} />
          <button className="btn btn-primary">Cari</button>
        </form>
        {pesan ? <div className="note" style={{ marginTop: 10 }}>{pesan}</div> : null}
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{q.trim() ? "Hasil pencarian" : "Trending lofi"}</div>
        {trending === null ? <KnotLoader label="Memuat…" full={false} /> : daftar.length === 0 ? null : (
          <ul className="list list-cards" style={{ marginTop: 10 }}>
            {daftar.map((t, i) => (
              <li key={t.id} onClick={() => m.mainkan(daftar, i)} style={{ cursor: "pointer" }}>
                {t.sampul ? <img src={t.sampul} alt="" style={{ width: 52, height: 52, borderRadius: 12, objectFit: "cover" }} /> : null}
                <div className="jd-tx">
                  <b>{t.nama}</b>
                  <span>{t.artis}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function TabYouTube() {
  const m = useMusik();
  const [videos, setVideos] = useState(null);
  const [aktif, setAktif] = useState(null);
  const [q, setQ] = useState("");
  const [pesan, setPesan] = useState("");

  async function muat(kata) {
    setPesan(""); setVideos(null);
    try {
      const r = await fetch(kata ? `/api/youtube?q=${encodeURIComponent(kata)}` : "/api/youtube");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Gagal memuat YouTube Music.");
      setVideos(j.items || []);
    } catch (e) { setVideos([]); setPesan(e.message); }
  }

  useEffect(() => { muat(""); }, []);

  function putar(v) {
    m.berhenti(); // hentikan Audius dulu
    setAktif(v.id);
  }

  return (
    <>
      {aktif ? (
        <div className="fitur-card" style={{ marginBottom: 14 }}>
          <iframe
            title="YouTube"
            src={`https://www.youtube.com/embed/${encodeURIComponent(aktif)}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            style={{ width: "100%", aspectRatio: "16 / 9", border: 0, borderRadius: 14, background: "#000" }}
          />
          <div className="note" style={{ marginTop: 8 }}>Pemutar YouTube tidak bisa jalan saat layar dikunci atau aplikasi ditutup.</div>
        </div>
      ) : null}

      <div className="fitur-card">
        <form onSubmit={(e) => { e.preventDefault(); muat(q.trim()); }} className="row2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Judul atau artis" maxLength={80} />
          <button className="btn btn-primary">Cari</button>
        </form>
        {pesan ? <div className="note" style={{ marginTop: 10 }}>{pesan}</div> : null}
      </div>

      <div className="fitur-card" style={{ marginTop: 14 }}>
        <div className="eyebrow">{q.trim() ? "Hasil pencarian" : "Trending"}</div>
        {videos === null ? <KnotLoader label="Memuat…" full={false} /> : videos.length === 0 ? null : (
          <ul className="list list-cards" style={{ marginTop: 10 }}>
            {videos.map((v) => (
              <li key={v.id} onClick={() => putar(v)} style={{ cursor: "pointer" }}>
                {v.thumb ? <img src={v.thumb} alt="" style={{ width: 80, height: 45, borderRadius: 10, objectFit: "cover" }} /> : null}
                <div className="jd-tx">
                  <b>{v.title}</b>
                  <span>{v.channel}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
