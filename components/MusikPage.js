"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { toast } from "../lib/toast";
import { useMusik, normAudius, normYT, fmtDur, Ikon, H, APP, LAGU_ZYLRA } from "./MusikProvider";
import { cariPeerTube, keTrackPeerTube } from "../lib/peertube";
import { judulBersih } from "../lib/judulBersih";
import KnotLoader from "./KnotLoader";

const CHIP = [
  { k: "semua", t: "Semua" },
  { k: "lagu", t: "Lagu" },
  { k: "playlist", t: "Playlist" },
  { k: "trending", t: "Trending" },
  { k: "lofi", t: "Lo-Fi" },
  { k: "pop", t: "Pop" },
  { k: "indie", t: "Indie" },
];
const GENRE = { lofi: "lo-fi", pop: "pop", indie: "indie" };

async function ambil(url, opsi = {}) {
  const r = await fetch(url, opsi);
  if (!r.ok) throw new Error("gagal " + r.status);
  return r.json();
}

// Video: urutan dari /api/search dipakai apa adanya (sudah final di server).
async function cariVideo(q) {
  const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { cache: "no-store" });
  const j = await r.json().catch(() => null);
  if (!r.ok) return { items: [], pesan: j?.message || "Video YouTube belum tersedia" };
  const daftar = Array.isArray(j) ? j : [];
  return {
    items: daftar.map((v) => normYT({ id: v.videoId, title: v.title, channel: v.artist, thumb: v.cover })),
    pesan: "",
  };
}

// Audio: urutan asli dari Audius, tidak di-sort ulang.
async function cariAudio(q) {
  const j = await ambil(`${H}/v1/tracks/search?query=${encodeURIComponent(q)}&limit=30&${APP}`, { cache: "no-store" });
  return (j.data || []).map(normAudius);
}

const fmtJumlah = (n) =>
  n >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " jt"
  : n >= 1e3 ? Math.round(n / 1e3) + " rb"
  : String(n);

export default function MusikPage() {
  const m = useMusik();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [chip, setChip] = useState("semua");
  const [grup, setGrup] = useState(null);      // [{ judul, lagu }]
  const [bukaPl, setBukaPl] = useState(null);
  const [pesan, setPesan] = useState("");
  const [impor, setImpor] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [spotify, setSpotify] = useState([]);
  const [spotifyOk, setSpotifyOk] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ytLink, setYtLink] = useState("");
  const [ytSibuk, setYtSibuk] = useState(false);
  const [ytList, setYtList] = useState([]);

  async function muatYt() {
    const { data, error } = await supabase
      .from("youtube_lagu")
      .select("video_id,judul,artis,cover,youtube_url")
      .order("dibuat", { ascending: false });
    if (!error && data) setYtList(data);
  }

  useEffect(() => {
    muatYt();
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      setIsAdmin(["admin", "sekretaris"].includes(p?.role));
    })();
  }, []);

  // Ambil ID video dari link YouTube (tanpa memanggil API)
  function idYt(input) {
    const m = String(input || "").trim().match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  async function tambahYt() {
    const link = ytLink.trim();
    const id = idYt(link);
    if (!id) return toast("Link YouTube tidak valid");
    // Sudah ada di Supabase: pakai yang itu, jangan panggil YouTube lagi
    if (ytList.some((x) => x.video_id === id)) return toast("Video ini sudah ada di daftar");
    setYtSibuk(true);
    try {
      const r = await fetch(`/api/youtube-search?url=${encodeURIComponent(link)}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || "Video tidak bisa ditambahkan");
      const { error } = await supabase.from("youtube_lagu").insert({
        video_id: j.videoId,
        judul: j.judul,
        artis: j.artis,
        cover: j.cover,
        youtube_url: `https://www.youtube.com/watch?v=${j.videoId}`,
      });
      if (error) {
        console.error("Supabase insert youtube_lagu gagal:", error);
        throw new Error(error.code === "23505" ? "Video ini sudah ada" : "Gagal menyimpan: " + (error.message || "kesalahan database"));
      }
      toast("Video ditambahkan");
      setYtLink("");
      muatYt();
    } catch (e) {
      console.error("Tambah video admin gagal:", e);
      toast(e.message || "Gagal menambahkan video");
    } finally {
      setYtSibuk(false);
    }
  }

  // Status login Spotify + pesan hasil dari callback (?spotify=ok / gagal)
  useEffect(() => {
    fetch("/api/spotify/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setSpotifyOk(!!j.terhubung))
      .catch(() => {});
    const u = new URL(window.location.href);
    const st = u.searchParams.get("spotify");
    if (st) {
      const alasan = u.searchParams.get("alasan");
      const pesanGagal = {
        ditolak: "Login Spotify dibatalkan",
        state: "Sesi login Spotify tidak valid, coba lagi",
        token: "Gagal menyambungkan Spotify, coba lagi",
        config: "Spotify belum diatur di server",
      };
      if (st === "ok") { toast("Spotify tersambung"); setSpotifyOk(true); }
      else toast(pesanGagal[alasan] || "Login Spotify gagal");
      u.searchParams.delete("spotify");
      u.searchParams.delete("alasan");
      window.history.replaceState({}, "", u.pathname + (u.search || ""));
    }
  }, []);

  async function muatSpotify() {
    try {
      const r = await fetch("/api/spotify/import", { cache: "no-store" });
      const j = await r.json();
      if (r.ok && Array.isArray(j)) setSpotify(j);
    } catch (e) {}
  }
  useEffect(() => { muatSpotify(); }, []);

  async function importPlaylist() {
    const link = impor.trim();
    if (!link) return toast("Tempel link playlist Spotify dulu");
    setSibuk(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token || "";
      const r = await fetch("/api/spotify/import", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ url: link }),
        cache: "no-store",
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || "Import gagal, coba lagi");
      toast(`Import berhasil, ${j.ditambahkan} lagu ditambahkan`);
      setImpor("");
      muatSpotify();
    } catch (e) {
      toast(e.message || "Import gagal");
    } finally {
      setSibuk(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 500);
    return () => clearTimeout(t);
  }, [input]);

  useEffect(() => {
    let batal = false;
    (async () => {
      setPesan("");
      setGrup(null);
      try {
        let hasil = [];
        if (q) {
          // Pencarian: VIDEO di atas (urutan server), AUDIO di bawah (urutan Audius)
          const [a, v, p] = await Promise.allSettled([cariAudio(q), cariVideo(q), cariPeerTube(q)]);
          let audio = a.status === "fulfilled" ? a.value : [];
          let video = v.status === "fulfilled" ? v.value.items : [];
          const pt = p.status === "fulfilled" && Array.isArray(p.value) ? p.value.map(keTrackPeerTube) : [];
          if (chip === "lagu") video = [];
          const g = [
            { judul: "Video", lagu: video },
            { judul: "Audio", lagu: audio },
            { judul: "PeerTube", lagu: pt, kosongNote: "PeerTube: tidak ditemukan" },
          ].filter((x) => x.lagu.length || x.kosongNote);
          if (!batal) {
            setGrup(g);
            if (!g.some((x) => x.lagu.length)) setPesan("Tidak ketemu. Coba judul atau artis lain.");
          }
          return;
        }
        if (chip === "playlist") {
          hasil = [];
        } else {
          let audio = [], video = [];
          if (chip === "trending" || chip === "semua") {
            const [a, v] = await Promise.allSettled([
              ambil(`${H}/v1/tracks/trending?genre=lo-fi&limit=${chip === "semua" ? 12 : 20}&${APP}`),
              ambil(`/api/youtube`),
            ]);
            audio = a.status === "fulfilled" ? (a.value.data || []).map(normAudius) : [];
            video = v.status === "fulfilled" && v.value.items ? v.value.items.slice(0, chip === "semua" ? 8 : 20).map(normYT) : [];
          } else {
            const j = await ambil(`${H}/v1/tracks/trending?genre=${encodeURIComponent(GENRE[chip] || "lo-fi")}&limit=20&${APP}`);
            audio = (j.data || []).map(normAudius);
          }
          if (chip === "lagu") video = [];
          const max = Math.max(audio.length, video.length);
          for (let i = 0; i < max; i++) {
            if (audio[i]) hasil.push(audio[i]);
            if (video[i]) hasil.push(video[i]);
          }
        }
        if (!batal) {
          setGrup([{ judul: null, lagu: hasil }]);
          if (!hasil.length) setPesan("Belum ada lagu di kategori ini.");
        }
      } catch (e) {
        if (!batal) { setGrup([]); setPesan("Musik belum bisa dimuat. Cek koneksi internet."); }
      }
    })();
    return () => { batal = true; };
  }, [q, chip]);

  const suka = m.suka || [];
  const riwayat = m.riwayat || [];
  const judulFeed = q ? "Hasil pencarian" : CHIP.find((c) => c.k === chip)?.t;

  // Sembunyikan video yang diblokir pemiliknya, tanpa mengubah urutan
  const bukanBlokir = (x) => !(x.src === "yt" && (m.blokir || []).includes(x.ytId));
  const grupTampil = (grup || []).map((g) => ({ ...g, lagu: g.lagu.filter(bukanBlokir) })).filter((g) => g.lagu.length || g.kosongNote);
  const antrian = grupTampil.flatMap((g) => g.lagu);
  let offset = 0;
  const grupDenganOffset = grupTampil.map((g) => {
    const hasil = { ...g, offset };
    offset += g.lagu.length;
    return hasil;
  });

  return (
    <div className="mus-page">
      <style>{`
        .mus-row { grid-template-columns: 22px 52px minmax(0,1fr) auto auto auto; }
        .mus-cover-wrap { position: relative; width: 52px; height: 52px; flex-shrink: 0; }
        .mus-cover-wrap .mus-cover { width: 52px; height: 52px; }
        .mus-play-overlay { display: none; }
        .mus-kanan { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
        .mus-relevan { font-size: 12px; color: var(--muted); margin: 2px 0 8px; }
        .mus-spot { display: flex; align-items: center; gap: 10px; padding: 8px 2px; border-bottom: 1px solid var(--line); }
        .mus-spot:last-child { border-bottom: 0; }
        .mus-spot img, .mus-spot .mus-spot-kosong { width: 52px; height: 52px; border-radius: 12px; object-fit: cover; flex-shrink: 0; background: var(--tint); }
        .mus-spot-info { min-width: 0; flex: 1; }
        .mus-spot-info b { display: block; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .mus-spot-info span { display: block; font-size: 13px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .mus-spot-link { flex-shrink: 0; min-height: 40px; padding: 0 12px; display: inline-flex; align-items: center; border-radius: 999px; border: 1px solid var(--line); color: var(--ink); text-decoration: none; font-size: 13px; font-weight: 600; }
        .mus-spot-dur { font-size: 12px; color: var(--muted); flex-shrink: 0; min-width: 34px; text-align: right; }
        .mus-impor-note { font-size: 12px; color: var(--muted); margin: 4px 0 10px; }
        .mus-grup-judul { font-size: 12px; font-weight: 700; color: var(--muted); margin: 12px 0 4px; letter-spacing: .4px; }
        @media (max-width: 400px) {
          .mus-kartu { padding: 12px; }
          .mus-row { grid-template-columns: 52px minmax(0,1fr) auto auto; gap: 8px; }
          .mus-no, .mus-play { display: none; }
          .mus-kanan { flex-direction: column; align-items: flex-end; gap: 2px; }
          .mus-play-overlay { display: grid; place-items: center; position: absolute; inset: 0; border-radius: 12px; background: rgba(0,0,0,.35); color: #fff; }
          .mus-suka { width: 36px; height: 36px; }
        }
      `}</style>

      <div className="mus-head">
        <div className="mus-eyebrow">Zylra Music</div>
        <h1>Musik</h1>
      </div>

      <form className="mus-search" onSubmit={(e) => { e.preventDefault(); setQ(input.trim()); }}>
        <span className="mus-ikon-cari"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg></span>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Cari judul, artis, atau playlist..."
          maxLength={80}
          autoComplete="off"
          enterKeyHint="search"
        />
        {input ? <button type="button" className="mus-x" onClick={() => { setInput(""); setQ(""); }} aria-label="Hapus">×</button> : null}
        <button type="submit" className="mus-cari">Cari</button>
      </form>

      <div className="mus-chips">
        {CHIP.map((c) => (
          <button key={c.k} className={"mus-chip" + (chip === c.k && !q ? " aktif" : "")} onClick={() => { setChip(c.k); setQ(""); setInput(""); setBukaPl(null); }}>
            {c.t}
          </button>
        ))}
      </div>

      {!q ? (
        <section className="mus-kartu">
          <div className="mus-eyebrow">Video dari admin</div>
          <p className="mus-impor-note">Video YouTube milik kamu sendiri. Diputar lewat pemutar YouTube resmi, bisa Audio atau Video.</p>
          {isAdmin ? (
            <form className="mus-search mus-search-impor" onSubmit={(e) => { e.preventDefault(); tambahYt(); }}>
              <input
                value={ytLink}
                onChange={(e) => setYtLink(e.target.value)}
                placeholder="Tempel link YouTube"
                maxLength={300}
                autoComplete="off"
              />
              <button type="submit" className="mus-cari" disabled={ytSibuk}>{ytSibuk ? "..." : "Tambah"}</button>
            </form>
          ) : null}
          {ytList.length ? (
            <Daftar
              lagu={ytList.map((x) => normYT({ id: x.video_id, title: x.judul, channel: x.artis, thumb: x.cover }))}
              queue={ytList.map((x) => normYT({ id: x.video_id, title: x.judul, channel: x.artis, thumb: x.cover }))}
            />
          ) : <div className="mus-kosong">Belum ada video.</div>}
        </section>
      ) : null}

      {!q ? (
        <section className="mus-kartu mus-impor">
          <div className="mus-eyebrow">Import dari Spotify</div>
          {!spotifyOk ? (
            <>
              <p className="mus-impor-note">Login dengan akun Spotify kamu dulu. Playlist publik dan playlist milik kamu bisa diimport. Lagu tetap diputar di Spotify, bukan di Zylra.</p>
              <button className="mus-tombol-putar" onClick={() => { window.location.href = "/api/spotify/login"; }}>Login Spotify</button>
            </>
          ) : (
            <>
              <p className="mus-impor-note">Tersambung ke Spotify. Hanya tampilan, lagu tetap diputar di Spotify.</p>
              <form className="mus-search mus-search-impor" onSubmit={(e) => { e.preventDefault(); importPlaylist(); }}>
                <input
                  value={impor}
                  onChange={(e) => setImpor(e.target.value)}
                  placeholder="Tempel link playlist Spotify"
                  maxLength={300}
                  autoComplete="off"
                />
                <button type="submit" className="mus-cari" disabled={sibuk}>{sibuk ? "..." : "Import"}</button>
              </form>
            </>
          )}
          {spotify.length ? (
            <div style={{ marginTop: 10 }}>
              {spotify.map((t) => (
                <div className="mus-spot" key={t.spotify_track_id}>
                  {t.cover ? <img src={t.cover} alt="" loading="lazy" /> : <div className="mus-spot-kosong" />}
                  <div className="mus-spot-info">
                    <b>{t.judul}</b>
                    <span>{t.artis}</span>
                  </div>
                  {t.durasi_ms ? <span className="mus-spot-dur">{fmtDur(t.durasi_ms / 1000)}</span> : null}
                  <a className="mus-spot-link" href={t.spotify_url} target="_blank" rel="noopener noreferrer">Buka di Spotify</a>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {!q && chip === "semua" ? (
        <section className="mus-kartu mus-gw">
          <img src={LAGU_ZYLRA.sampul} alt="" />
          <div className="mus-gw-info">
            <span className="mus-tag">Lagu Gw</span>
            <b>{LAGU_ZYLRA.nama}</b>
            <p>Lagu latar orisinal untuk Zylra. Ada versi video dan audio.</p>
            <button className="mus-tombol-putar" onClick={() => m.putar([LAGU_ZYLRA], 0)}>
              <Ikon n="play" size={18} /> Putar
            </button>
          </div>
        </section>
      ) : null}

      {!q && (chip === "semua" || chip === "playlist") ? (
        <section className="mus-grid-pl">
          <button className="mus-pl" onClick={() => setBukaPl(bukaPl === "suka" ? null : "suka")}>
            <div className="mus-pl-cover suka"><Ikon n="heart" size={28} /></div>
            <b>Disukai</b>
            <span>{suka.length} lagu</span>
          </button>
          <button className="mus-pl" onClick={() => setBukaPl(bukaPl === "riwayat" ? null : "riwayat")}>
            <div className="mus-pl-cover riwayat"><Ikon n="repeat" size={28} /></div>
            <b>Terakhir Diputar</b>
            <span>{riwayat.length} lagu</span>
          </button>
        </section>
      ) : null}

      {bukaPl ? (
        <section className="mus-kartu">
          <div className="mus-eyebrow">{bukaPl === "suka" ? "Disukai" : "Terakhir Diputar"}</div>
          <Daftar
            lagu={bukaPl === "suka" ? suka : riwayat}
            queue={bukaPl === "suka" ? suka : riwayat}
            kosong={bukaPl === "suka" ? "Belum ada lagu yang kamu sukai. Ketuk ♡ di lagu." : "Belum ada lagu yang diputar."}
          />
        </section>
      ) : null}

      {chip !== "playlist" || q ? (
        <section className="mus-kartu">
          <div className="mus-eyebrow">{judulFeed}</div>
          {q && grup && antrian.length ? <div className="mus-relevan">Hasil paling relevan untuk "{q}"</div> : null}
          {grup === null ? <KnotLoader label="Memuat…" full={false} /> : (
            <>
              {pesan ? <div className="mus-kosong">{pesan}</div> : null}
              {grupDenganOffset.map((g, i) => (
                <div key={(g.judul || "daftar") + i}>
                  {g.judul ? <div className="mus-grup-judul">{g.judul}</div> : null}
                  <Daftar lagu={g.lagu} queue={antrian} offset={g.offset} cariMode={!!q} kosong={g.kosongNote} />
                </div>
              ))}
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}

// Daftar lagu. "queue" adalah antrian penuh supaya Next/Prev tetap berurutan.
// Queue dari library penuh (untuk klik hasil search): lagu yang diklik dulu, lalu riwayat + lagu lokal, tanpa judul kembar.
function normKunci(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
function buatLibrary(klik, riwayat) {
  const hasil = [], seenKey = new Set(), seenJudul = new Set();
  const tambah = (x) => {
    if (!x || !x.key) return;
    const j = normKunci(x.nama);
    if (seenKey.has(x.key) || seenJudul.has(j)) return;
    seenKey.add(x.key); seenJudul.add(j); hasil.push(x);
  };
  tambah(klik);
  (riwayat || []).forEach(tambah);
  tambah(LAGU_ZYLRA);
  return hasil;
}

// Tampilan baris: untuk YouTube, judul + artis dibersihkan (nama channel tidak dipakai sebagai artis).
function tampilLagu(t) {
  if (t.src !== "yt") return { judul: t.nama, artis: t.artis };
  const b = judulBersih(t.nama, t.artis);
  return { judul: b.judul || t.nama, artis: b.artis };
}

function Daftar({ lagu, queue, offset = 0, kosong, cariMode = false }) {
  const m = useMusik();
  if (!lagu.length) return kosong ? <div className="mus-kosong">{kosong}</div> : null;
  return (
    <ul className="mus-list">
      {lagu.map((t, i) => {
        const aktif = m.track?.key === t.key;
        const tampil = tampilLagu(t);
        return (
          <li key={t.key + i} className={"mus-row" + (aktif ? " aktif" : "")} onClick={() => (cariMode ? m.putar(buatLibrary(t, m.riwayat), 0) : m.putar(queue, offset + i))}>
            <span className="mus-no">{aktif && m.main ? "▶" : i + 1}</span>
            <div className="mus-cover-wrap">
              {t.sampul ? <img className="mus-cover" src={t.sampul} alt="" loading="lazy" /> : <div className="mus-cover kosong" />}
              <span className="mus-play-overlay"><Ikon n="play" size={18} /></span>
            </div>
            <div className="mus-meta">
              <b>{tampil.judul}</b>
              <span>{tampil.artis}{t.plays ? ` · ${fmtJumlah(t.plays)} diputar` : ""}</span>
            </div>
            <div className="mus-kanan">
              <span className={"mus-badge " + (t.src === "yt" ? "vid" : "aud")}>{t.src === "yt" ? "VIDEO" : t.src === "peertube" ? "PEERTUBE" : "AUDIO"}</span>
              <span className="mus-dur">{t.src === "yt" ? "" : fmtDur(t.durasi)}</span>
            </div>
            <button
              className={"mus-suka" + (m.sudahSuka(t) ? " aktif" : "")}
              onClick={(e) => { e.stopPropagation(); m.toggleSuka(t); }}
              aria-label={m.sudahSuka(t) ? "Hapus dari Disukai" : "Suka"}
            >
              <Ikon n="heart" size={18} />
            </button>
            <span className="mus-play" aria-hidden="true"><Ikon n="play" size={16} /></span>
          </li>
        );
      })}
    </ul>
  );
}
