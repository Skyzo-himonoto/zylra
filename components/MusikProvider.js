"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";

// ===== Konstanta & normalisasi (dipakai juga oleh MusikPage) =====
export const H = "https://discoveryprovider.audius.co";
export const APP = "app_name=ZYLRA";
export const LAGU_GW_ID = "1691726205"; // Zylra Pagi (@cszylra)

export const normAudius = (t) => ({
  key: "a:" + t.id,
  src: "audius",
  aid: t.id,
  nama: t.title,
  artis: t.user?.name || "",
  sampul: t.artwork?.["480x480"] || t.artwork?.["150x150"] || "",
  durasi: Number(t.duration) || 0,
  audio: `${H}/v1/tracks/${t.id}/stream?${APP}`,
});

export const normYT = (v) => ({
  key: "y:" + v.id,
  src: "yt",
  ytId: v.id,
  nama: v.title,
  artis: v.channel || "",
  sampul: v.thumb || "",
  durasi: 0,
});

export const fmtDur = (d) => {
  const s = Math.floor(Number(d) || 0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// ===== Ikon garis (SVG) =====
const JALUR = {
  prev: "M6 6h2v12H6zM9.5 12L18 6v12z",
  play: "M8 5v14l11-7z",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  next: "M16 6h2v12h-2zM6 6l8.5 6L6 18z",
  close: "M18.3 5.7L12 12l6.3 6.3-1.4 1.4L12 13.4l-6.3 6.3-1.4-1.4L10.6 12 4.3 5.7 5.7 4.3 12 10.6l6.3-6.3z",
  down: "M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z",
  heart: "M12 21s-7.5-4.6-9.6-9C.9 8.6 2.6 5 6.2 5c2.1 0 3.4 1.2 4.1 2.2C11 6.2 12.3 5 14.4 5c3.6 0 5.3 3.6 3.8 7C19.5 16.4 12 21 12 21z",
  shuffle: "M4 7h3l8 10h4M4 17h3l2-2.5M14.5 9.5L16 7h4M17 4l3 3-3 3M17 14l3 3-3 3",
  repeat: "M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z",
};
export function Ikon({ n, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={JALUR[n]} />
    </svg>
  );
}

const Ctx = createContext(null);
export function useMusik() { return useContext(Ctx); }

const KEY_SUKA = "zylra-suka";
const KEY_RIWAYAT = "zylra-riwayat";

export default function MusikProvider({ children }) {
  const audio = useRef(null);
  const queueRef = useRef([]);
  const idxRef = useRef(-1);
  const repeatRef = useRef("off");
  const shuffleRef = useRef(false);
  const nextRef = useRef(() => {});
  const frame = useRef(null);
  const sudahMuat = useRef(false);

  const [track, setTrack] = useState(null);
  const [main, setMain] = useState(false);
  const [posisi, setPosisi] = useState(0);
  const [durasi, setDurasi] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("off");
  const [full, setFull] = useState(false);
  const [suka, setSuka] = useState([]);
  const [riwayat, setRiwayat] = useState([]);

  // ----- muat & simpan Suka + Riwayat (localStorage) -----
  useEffect(() => {
    try {
      setSuka(JSON.parse(localStorage.getItem(KEY_SUKA) || "[]"));
      setRiwayat(JSON.parse(localStorage.getItem(KEY_RIWAYAT) || "[]"));
    } catch (e) {}
    sudahMuat.current = true;
  }, []);
  useEffect(() => {
    if (sudahMuat.current) localStorage.setItem(KEY_SUKA, JSON.stringify(suka));
  }, [suka]);
  useEffect(() => {
    if (sudahMuat.current) localStorage.setItem(KEY_RIWAYAT, JSON.stringify(riwayat));
  }, [riwayat]);

  // ----- elemen audio tunggal -----
  useEffect(() => {
    const a = new Audio();
    a.preload = "auto";
    audio.current = a;
    const on = {
      timeupdate: () => setPosisi(a.currentTime || 0),
      durationchange: () => setDurasi(a.duration && isFinite(a.duration) ? a.duration : 0),
      play: () => setMain(true),
      pause: () => setMain(false),
      ended: () => nextRef.current(),
    };
    Object.entries(on).forEach(([k, f]) => a.addEventListener(k, f));
    return () => { Object.entries(on).forEach(([k, f]) => a.removeEventListener(k, f)); a.pause(); };
  }, []);

  // ----- tanda body saat ada lagu, supaya konten tidak tertutup mini player -----
  useEffect(() => {
    document.body.dataset.player = track ? "1" : "0";
  }, [track]);

  // ----- riwayat: lagu yang diputar masuk ke atas -----
  useEffect(() => {
    if (!track) return;
    setRiwayat((r) => [track, ...r.filter((x) => x.key !== track.key)].slice(0, 20));
  }, [track?.key]);

  // ----- Media Session (kontrol layar kunci) -----
  function sinkronMedia(t) {
    if (!("mediaSession" in navigator) || !t) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.nama, artist: t.artis,
      artwork: t.sampul ? [{ src: t.sampul, sizes: "480x480", type: "image/jpeg" }] : [],
    });
    navigator.mediaSession.setActionHandler("play", toggle);
    navigator.mediaSession.setActionHandler("pause", toggle);
    navigator.mediaSession.setActionHandler("nexttrack", next);
    navigator.mediaSession.setActionHandler("previoustrack", prev);
  }

  // ----- inti pemutaran -----
  function mulai(t) {
    const a = audio.current;
    if (!t) return;
    if (t.src === "yt") {
      // Video: audio dihentikan dulu, pemutar YouTube yang jalan
      a.pause();
      a.removeAttribute("src");
      a.load();
      setMain(true);
      setPosisi(0);
      setDurasi(0);
    } else {
      // Audio: pemutar YouTube dilepas, audio HTML5 yang jalan
      a.src = t.audio;
      a.play().catch(() => {});
      setPosisi(0);
      setDurasi(t.durasi || 0);
    }
    setTrack(t);
    sinkronMedia(t);
  }

  function putar(daftar, i) {
    queueRef.current = daftar;
    idxRef.current = i;
    mulai(daftar[i]);
  }

  function toggle() {
    if (!track) return;
    if (track.src === "yt") {
      const fungsi = main ? "pauseVideo" : "playVideo";
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: fungsi, args: [] }), "*");
      setMain(!main);
      return;
    }
    const a = audio.current;
    a.paused ? a.play().catch(() => {}) : a.pause();
  }

  function berhenti() {
    const a = audio.current;
    a.pause();
    a.removeAttribute("src");
    a.load();
    queueRef.current = [];
    idxRef.current = -1;
    setTrack(null);
    setMain(false);
    setFull(false);
  }

  function next() {
    const q = queueRef.current;
    if (!q.length) return;
    if (repeatRef.current === "one" && track?.src !== "yt") {
      audio.current.currentTime = 0;
      audio.current.play().catch(() => {});
      return;
    }
    let n;
    if (shuffleRef.current && q.length > 1) {
      do { n = Math.floor(Math.random() * q.length); } while (n === idxRef.current);
    } else {
      n = idxRef.current + 1;
    }
    if (n >= q.length) {
      if (repeatRef.current === "all") n = 0;
      else { berhenti(); return; }
    }
    idxRef.current = n;
    mulai(q[n]);
  }
  nextRef.current = next;

  function prev() {
    const q = queueRef.current;
    if (track?.src !== "yt" && audio.current.currentTime > 3) {
      audio.current.currentTime = 0;
      return;
    }
    if (!q.length) return;
    let n = idxRef.current - 1;
    if (n < 0) n = repeatRef.current === "all" ? q.length - 1 : 0;
    idxRef.current = n;
    mulai(q[n]);
  }

  function seek(detik) {
    if (track?.src === "yt" || !track) return;
    audio.current.currentTime = detik;
    setPosisi(detik);
  }

  function toggleShuffle() {
    shuffleRef.current = !shuffleRef.current;
    setShuffle(shuffleRef.current);
  }
  function cycleRepeat() {
    const urut = ["off", "all", "one"];
    const baru = urut[(urut.indexOf(repeatRef.current) + 1) % urut.length];
    repeatRef.current = baru;
    setRepeat(baru);
  }

  // ----- Suka -----
  const sudahSuka = (t) => !!t && suka.some((x) => x.key === t.key);
  function toggleSuka(t) {
    if (!t) return;
    setSuka((s) => (s.some((x) => x.key === t.key) ? s.filter((x) => x.key !== t.key) : [t, ...s]));
  }

  // Audio dan video tidak boleh bunyi bersamaan: sudah diatur di mulai()
  const nilai = {
    track, main, posisi, durasi, full, shuffle, repeat, suka, riwayat,
    putar, toggle, next, prev, seek, berhenti, toggleShuffle, cycleRepeat,
    sudahSuka, toggleSuka,
    bukaFull: () => setFull(true), tutupFull: () => setFull(false),
  };

  const yt = track?.src === "yt";
  return (
    <Ctx.Provider value={nilai}>
      {children}
      {/* Pemutar YouTube: satu iframe saja, posisinya berubah sesuai mode */}
      {track && yt ? (
        <div className={"mus-yt " + (full ? "mus-yt-full" : "mus-yt-mini")}>
          <iframe
            ref={frame}
            key={track.ytId}
            title={track.nama}
            src={`https://www.youtube.com/embed/${encodeURIComponent(track.ytId)}?autoplay=1&enablejsapi=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : null}
      {track && !full ? <MiniPlayer /> : null}
      {track && full ? <FullPlayer /> : null}
    </Ctx.Provider>
  );
}

// ===== Mini player: selalu di bawah, di semua halaman =====
function MiniPlayer() {
  const m = useMusik();
  const t = m.track;
  const persen = m.durasi ? Math.min(100, (m.posisi / m.durasi) * 100) : 0;
  const cover = t.src === "yt" ? (t.sampul || "") : t.sampul;
  return (
    <div className="mus-mini">
      <div className="mus-mini-main" onClick={m.bukaFull} role="button" aria-label="Buka pemutar">
        {cover ? <img src={cover} alt="" /> : <div className="mus-mini-kosong" />}
        <div className="mus-mini-info">
          <b>{t.nama}</b>
          <span>{t.artis}{t.src === "yt" ? " · Video" : ""}</span>
        </div>
      </div>
      <div className="mus-mini-kontrol">
        <button onClick={m.prev} aria-label="Sebelumnya"><Ikon n="prev" /></button>
        <button onClick={m.toggle} aria-label={m.main ? "Jeda" : "Putar"}><Ikon n={m.main ? "pause" : "play"} size={24} /></button>
        <button onClick={m.next} aria-label="Berikutnya"><Ikon n="next" /></button>
        <button onClick={m.berhenti} aria-label="Tutup"><Ikon n="close" size={18} /></button>
      </div>
      <div className="mus-mini-bar"><i style={{ width: persen + "%" }} /></div>
    </div>
  );
}

// ===== Full player: cover besar dan latar blur =====
function FullPlayer() {
  const m = useMusik();
  const t = m.track;
  const yt = t.src === "yt";
  const suka = m.sudahSuka(t);
  return (
    <div className="mus-full">
      <div className="mus-full-bg" style={{ backgroundImage: t.sampul ? `url("${t.sampul}")` : "none" }} />
      <div className="mus-full-isi">
        <div className="mus-full-atas">
          <button onClick={m.tutupFull} aria-label="Tutup"><Ikon n="down" size={28} /></button>
          <span>Sedang diputar</span>
          <span style={{ width: 28 }} />
        </div>

        {yt ? <div className="mus-full-yt-tempat" /> : (
          t.sampul ? <img className="mus-full-cover" src={t.sampul} alt="" /> : <div className="mus-full-cover kosong" />
        )}

        <div className="mus-full-info">
          <b>{t.nama}</b>
          <span>{t.artis}{yt ? " · Video" : ""}</span>
        </div>

        <div className="mus-full-progres">
          <input
            type="range" min="0" max={m.durasi || 0} step="1" value={Math.floor(m.posisi)}
            disabled={yt || !m.durasi}
            onChange={(e) => m.seek(Number(e.target.value))}
            aria-label="Posisi lagu"
          />
          <div className="mus-full-waktu">
            <span>{fmtDur(m.posisi)}</span>
            <span>{yt ? "Video" : fmtDur(m.durasi)}</span>
          </div>
        </div>

        <div className="mus-full-kontrol">
          <button onClick={m.toggleShuffle} className={m.shuffle ? "aktif" : ""} aria-label="Acak"><Ikon n="shuffle" size={22} /></button>
          <button onClick={m.prev} aria-label="Sebelumnya"><Ikon n="prev" size={32} /></button>
          <button onClick={m.toggle} className="besar" aria-label={m.main ? "Jeda" : "Putar"}><Ikon n={m.main ? "pause" : "play"} size={34} /></button>
          <button onClick={m.next} aria-label="Berikutnya"><Ikon n="next" size={32} /></button>
          <button onClick={m.cycleRepeat} className={m.repeat !== "off" ? "aktif" : ""} aria-label="Ulangi">
            <Ikon n="repeat" size={22} />
            {m.repeat === "one" ? <i className="mus-satu">1</i> : null}
          </button>
        </div>

        <div className="mus-full-bawah">
          <button onClick={() => m.toggleSuka(t)} className={suka ? "aktif" : ""}>
            <Ikon n="heart" size={22} /> {suka ? "Disukai" : "Suka"}
          </button>
          <button onClick={m.berhenti}>Hentikan</button>
        </div>
      </div>
    </div>
  );
}
