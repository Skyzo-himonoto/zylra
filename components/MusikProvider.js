"use client";
import { judulBersih, artisTampilan } from "../lib/judulBersih";
import { detailPeerTube } from "../lib/peertube";
import { bacaCache, simpanCache, terangDariArtis } from "../lib/coverTerang";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { toast } from "../lib/toast";
import Lirik from "./Lirik";

// ===== Konstanta & normalisasi =====
export const H = "https://discoveryprovider.audius.co";
export const APP = "app_name=ZYLRA";
export const LAGU_GW_ID = "1691726205";

// Lagu milik Zylra: 1 lagu = 2 file (audio mp3 + video mp4), disinkronkan lewat currentTime
export const LAGU_ZYLRA = {
  key: "l:zylra-pagi",
  src: "local",
  nama: "Zylra Pagi",
  artis: "Zylra",
  sampul: "/covers/zylra-pagi.jpg",
  audio: "/audio/zylra-pagi.mp3",
  video: "/media/zylra-pagi.mp4",
  durasi: 0,
  plays: 0,
};

// Hapus HTML dan entitas supaya teks yang tampil selalu teks polos
export const bersihkan = (s) =>
  String(s ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

export const normAudius = (t) => ({
  key: "a:" + t.id,
  src: "audius",
  aid: t.id,
  nama: bersihkan(t.title),
  artis: bersihkan(t.user?.name || ""),
  sampul: t.artwork?.["480x480"] || t.artwork?.["150x150"] || "",
  durasi: Number(t.duration) || 0,
  plays: Number(t.play_count) || 0,
  audio: `${H}/v1/tracks/${t.id}/stream?${APP}`,
});

export const normYT = (v) => ({
  key: "y:" + v.id,
  src: "yt",
  ytId: v.id,
  nama: bersihkan(v.title),
  artis: bersihkan(v.channel || ""),
  sampul: v.thumb || "",
  durasi: 0,
  plays: 0,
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
  volume: "M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z",
  muted: "M3 9v6h4l5 4V5L7 9H3zm13.6 3l2.1-2.1-1.4-1.4-2.1 2.1-2.1-2.1-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4z",
  dots: "M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  lyrics: "M4 5h16v11H8l-4 4V5z",
  queue: "M4 6h12v2H4zm0 5h12v2H4zm0 5h8v2H4zm13-7l4 3-4 3z",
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
const KEY_LOG = "zylra-log";
const KEY_OBOR = "zylra-obor";
const KEY_MODE = "zylra-av-mode";
const normJudul = (s) => bersihkan(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Tanggal WIB "YYYY-MM-DD" dari timestamp
export const hariWIB = (ts = Date.now()) => new Date(ts + 7 * 3600000).toISOString().slice(0, 10);

// Catat satu lagu yang mulai diputar + perbarui hitungan Obor
function catatLog(t) {
  try {
    const now = Date.now();
    const log = JSON.parse(localStorage.getItem(KEY_LOG) || "[]");
    log.push({ t: now, key: t.key, src: t.src, aid: t.aid || null, ytId: t.ytId || null, nama: t.nama, artis: t.artis, sampul: t.sampul, durasi: t.durasi || 0, audio: t.audio || null });
    localStorage.setItem(KEY_LOG, JSON.stringify(log.slice(-1500)));

    const obor = JSON.parse(localStorage.getItem(KEY_OBOR) || '{"hitung":0,"hari":null}');
    const hariIni = hariWIB(now);
    if (obor.hari !== hariIni) {
      localStorage.setItem(KEY_OBOR, JSON.stringify({ hitung: (obor.hitung || 0) + 1, hari: hariIni }));
    }
    window.dispatchEvent(new Event("zylra-log"));
  } catch (e) {}
}

export default function MusikProvider({ children }) {
  const audio = useRef(null);
  const videoRef = useRef(null);
  const queueRef = useRef([]);
  const idxRef = useRef(-1);
  const repeatRef = useRef("off");
  const shuffleRef = useRef(false);
  const nextRef = useRef(() => {});
  const trackRef = useRef(null);
  const tanganiYTRef = useRef(() => {});
  const frame = useRef(null);
  const sudahMuat = useRef(false);

  const [track, setTrack] = useState(null);
  const [main, setMain] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [ptErr, setPtErr] = useState(false); // PeerTube gagal diputar -> pesan + pilih sumber lain
  const ptPendingRef = useRef(null); // key lagu PeerTube yang sedang di-resolve (diset sinkron, tidak menunggu render)
  const [posisi, setPosisi] = useState(0);
  const [durasi, setDurasi] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("off");
  const [full, setFull] = useState(false);
  const [suka, setSuka] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [blokir, setBlokir] = useState([]);
  const [mode, setMode] = useState("audio");
  const [ytSiap, setYtSiap] = useState(false);
  const [volume, setVolumeState] = useState(100);
  const [muted, setMuted] = useState(false);
  const [miniAktif, setMiniAktif] = useState(false);
  const [miniLeaving, setMiniLeaving] = useState(false);
  const [miniAnim, setMiniAnim] = useState("naik");
  const barTimerRef = useRef(null);
  const [miniPos, setMiniPos] = useState({ x: 10, y: 60 });
  const [miniHidden, setMiniHidden] = useState(false);
  const [dockRect, setDockRect] = useState(null);
  const [slotRect, setSlotRect] = useState(null);
  const [fabDrag, setFabDrag] = useState(false);
  const barRef = useRef(null);
  const hostRef = useRef(null);
  const fabRef = useRef(null);
  const fabGeserRef = useRef(null);
  const volumeRef = useRef(100);
  const fullRef = useRef(false);
  const ignorePopRef = useRef(false);
  const pathname = usePathname();
  useEffect(() => { fullRef.current = full; }, [full]);
  // Back HP saat player penuh terbuka: tutup player dulu, tetap di /musik
  useEffect(() => {
    function saatPop() {
      if (ignorePopRef.current) { ignorePopRef.current = false; return; }
      if (fullRef.current) { fullRef.current = false; setFull(false); }
    }
    window.addEventListener("popstate", saatPop);
    return () => window.removeEventListener("popstate", saatPop);
  }, []);
  const posisiRef = useRef(0);
  useEffect(() => {
    if (window.__zylraProviderAktif) console.warn("MusikProvider terpasang lebih dari sekali. Pastikan hanya ada di app/layout.js.");
    window.__zylraProviderAktif = true;
    return () => { window.__zylraProviderAktif = false; };
  }, []);

  useEffect(() => {
    try {
      const simpan = JSON.parse(localStorage.getItem("zylra-mini-pos") || "null");
      if (simpan && typeof simpan.x === "number" && typeof simpan.y === "number") setMiniPos({ x: simpan.x, y: Math.min(simpan.y, Math.max(0, window.innerHeight - 160)) });
    } catch (e) {}
  }, []);
  const resumeRef = useRef(0);

  // ----- muat & simpan -----
  useEffect(() => {
    try {
      setSuka(JSON.parse(localStorage.getItem(KEY_SUKA) || "[]"));
      setRiwayat(JSON.parse(localStorage.getItem(KEY_RIWAYAT) || "[]"));
      const simpan = localStorage.getItem(KEY_MODE);
      if (simpan === "audio" || simpan === "video") setMode(simpan);
    } catch (e) {}
    sudahMuat.current = true;
  }, []);
  useEffect(() => { if (sudahMuat.current) localStorage.setItem(KEY_SUKA, JSON.stringify(suka)); }, [suka]);
  useEffect(() => { if (sudahMuat.current) localStorage.setItem(KEY_RIWAYAT, JSON.stringify(riwayat)); }, [riwayat]);

  useEffect(() => { trackRef.current = track; }, [track]);

  // ----- elemen audio tunggal (sumber waktu utama) -----
  useEffect(() => {
    const a = new Audio();
    a.preload = "auto";
    audio.current = a;
    const on = {
      timeupdate: () => {
        const t = a.currentTime || 0;
        setPosisi(t);
        // Video ikut audio: kalau meleset lebih dari 0,3 detik, dikoreksi
        const v = videoRef.current;
        if ((trackRef.current?.src === "local" || trackRef.current?.src === "peertube") && v && Math.abs(v.currentTime - t) > 0.3) v.currentTime = t;
        try {
          if (a.duration && isFinite(a.duration)) navigator.mediaSession.setPositionState({ duration: a.duration, position: t, playbackRate: 1 });
        } catch (e) {}
      },
      durationchange: () => setDurasi(a.duration && isFinite(a.duration) ? a.duration : 0),
      play: () => { setMain(true); setMemuat(false); },
      pause: () => setMain(false),
      waiting: () => setMemuat(true),
      canplay: () => setMemuat(false),
      playing: () => setMemuat(false),
      error: () => { if (trackRef.current?.src === "peertube") { setPtErr(true); setMemuat(false); } },
      ended: () => nextRef.current(),
    };
    Object.entries(on).forEach(([k, f]) => a.addEventListener(k, f));
    return () => { Object.entries(on).forEach(([k, f]) => a.removeEventListener(k, f)); a.pause(); };
  }, []);

  // Sinkron video lokal: ikut play/pause audio dan ikut waktu audio (tanpa reload)
  useEffect(() => {
    const v = videoRef.current;
    const a = audio.current;
    if (!track || (track.src !== "local" && track.src !== "peertube") || !v || !a) return;
    if (Math.abs(v.currentTime - a.currentTime) > 0.25) v.currentTime = a.currentTime;
    if (main && mode === "video" && v.paused) v.play().catch(() => {});
    if ((!main || mode === "audio") && !v.paused) v.pause();
  }, [track?.key, main, mode]);

  useEffect(() => { document.body.dataset.player = track ? "1" : "0"; }, [track]);

  useEffect(() => {
    if (!track) return;
    setRiwayat((r) => [track, ...r.filter((x) => x.key !== track.key)].slice(0, 20));
  }, [track?.key]);

  // ----- Media Session -----
  function sinkronMedia(t) {
    if (!("mediaSession" in navigator) || !t) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: judulBersih(t.nama, t.artis).judul, artist: judulBersih(t.nama, t.artis).artis,
      artwork: t.sampul ? [{ src: t.sampul, sizes: "720x720", type: "image/jpeg" }] : [],
    });
    navigator.mediaSession.setActionHandler("play", toggle);
    navigator.mediaSession.setActionHandler("pause", toggle);
    navigator.mediaSession.setActionHandler("nexttrack", next);
    navigator.mediaSession.setActionHandler("previoustrack", prev);
    try {
      navigator.mediaSession.setActionHandler("seekto", (d) => {
        const a = audio.current;
        if (a && d && typeof d.seekTime === "number" && t.src !== "yt") a.currentTime = d.seekTime;
      });
    } catch (e) {}
  }

  // playbackState mengikuti status pemutaran; saat tidak ada lagu, notifikasi dibersihkan
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    if (!track) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = "none";
      return;
    }
    navigator.mediaSession.playbackState = main ? "playing" : "paused";
  }, [track?.key, main]);

  // ----- PeerTube: ambil URL MP4 (1080p) dulu, lalu diputar lewat <audio> + <video> tersinkron (jalur lokal) -----
  async function resolvePeerTube(t) {
    setMemuat(true);
    const d = await detailPeerTube(t.host, t.uuid);
    if (ptPendingRef.current !== t.key) return; // lagu sudah ganti saat menunggu
    if (!d || !d.mp4Url) { setPtErr(true); setMemuat(false); return; }
    const tt = { ...t, mp4: d.mp4Url, audio: d.mp4Url, video: d.mp4Url, audioOnlyUrl: d.audioOnlyUrl };
    setTrack(tt);
    trackRef.current = tt;
    const a = audio.current;
    a.src = d.mp4Url;
    a.volume = volumeRef.current / 100;
    setDurasi(t.durasi || 0);
    setPosisi(0);
    a.play().catch(() => {});
  }

  // ----- inti pemutaran -----
  function mulai(t) {
    const a = audio.current;
    if (!t) return;
    setPtErr(false);
    ptPendingRef.current = null;
    if (t.src === "peertube") { ptPendingRef.current = t.key; setTrack(t); resolvePeerTube(t); return; }
    if (t.src === "yt") {
      console.log("PLAY VIDEO: " + t.nama);
      setYtSiap(false);
      resumeRef.current = 0;
      clearTimeout(barTimerRef.current);
      setMiniAktif(true);
      setMiniLeaving(false);
      setMiniHidden(false);
      setMiniAnim("naik");
      a.pause();
      a.removeAttribute("src");
      a.load();
      setMain(true);
      setMemuat(false);
      setPosisi(0);
      setDurasi(0);
    } else {
      // Audius dan lagu lokal sama-sama lewat <audio>; lagu lokal juga punya <video> yang ikut
      a.src = t.audio;
      a.volume = volumeRef.current / 100;
      setMemuat(true);
      a.play().catch(() => {});
      setPosisi(0);
      setDurasi(t.durasi || 0);
    }
    setTrack(t);
    sinkronMedia(t);
    catatLog(t);
  }

  function cariPengganti(t) {
    if (!t) return null;
    const k = normJudul(t.nama);
    return queueRef.current.find((x) => x.src === "audius" && normJudul(x.nama) === k) || null;
  }

  function putar(daftar, i) {
    const t = daftar[i];
    if (t?.src === "yt" && blokir.includes(t.ytId)) {
      const pengganti = cariPengganti(t);
      toast("Video ini tidak bisa diputar di dalam aplikasi, coba lagu AUDIO-nya");
      if (pengganti) {
        queueRef.current = daftar;
        idxRef.current = daftar.indexOf(pengganti);
        mulai(pengganti);
      }
      return;
    }
    queueRef.current = daftar;
    idxRef.current = i;
    mulai(t);
  }

  function tanganiYT() {
    const t = trackRef.current;
    if (!t || t.src !== "yt") return;
    setBlokir((b) => (b.includes(t.ytId) ? b : [...b, t.ytId]));
    const pengganti = cariPengganti(t);
    if (pengganti) {
      toast("Video ini tidak bisa diputar di dalam aplikasi, coba lagu AUDIO-nya");
      idxRef.current = queueRef.current.indexOf(pengganti);
      mulai(pengganti);
    } else {
      toast("Video ini tidak bisa diputar di dalam aplikasi");
      berhenti();
    }
  }
  tanganiYTRef.current = tanganiYT;

  // Pesan dari iframe YouTube (hanya dari domain YouTube)
  useEffect(() => {
    function onMsg(e) {
      if (!String(e.origin || "").includes("youtube")) return;
      let d = e.data;
      if (typeof d === "string") { try { d = JSON.parse(d); } catch (err) { return; } }
      if (!d) return;
      if (window.localStorage.getItem("zylra-debug") === "1") console.log("[yt]", d.event, d.info ?? "", d.data ?? "");
      if (d.event === "onReady") {
        setYtSiap(true);
        console.log("PLAYER READY");
        frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*");
        frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "*");
        if (resumeRef.current > 0) {
          console.log(`SEEK DIPANGGIL: ${resumeRef.current} dari resumeSetelahFullPlayer`);
          frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "seekTo", args: [resumeRef.current, true] }), "*");
          resumeRef.current = 0;
        }
        frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [volumeRef.current] }), "*");
      }
      if (d.event === "onStateChange" && [1, 2, 3, 5].includes(d.info)) setYtSiap(true);
      if (d.event === "onStateChange") console.log("PLAYER STATE: " + ({ "-1": "unstarted", "0": "ended", "1": "playing", "2": "paused", "3": "buffering", "5": "cued" }[String(d.info)] ?? d.info));
      if (d.event === "onError") tanganiYTRef.current();
      if (d.event === "onStateChange") {
        if (d.info === 1) { setMain(true); setMemuat(false); }
        if (d.info === 2) setMain(false);
        if (d.info === 3) setMemuat(true);
        if (d.info === 0) nextRef.current();
      }
      if (d.event === "infoDelivery" && d.info) {
        if (typeof d.info.muted === "boolean") setMuted(d.info.muted);
        if (typeof d.info.currentTime === "number") setPosisi(d.info.currentTime);
        if (typeof d.info.duration === "number" && d.info.duration > 0) {
          setDurasi(d.info.duration);
          try { navigator.mediaSession.setPositionState({ duration: d.info.duration, position: d.info.currentTime || 0, playbackRate: 1 }); } catch (err) {}
        }
      }
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  function kirimListening() {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening" }), "*");
  }

  posisiRef.current = posisi;

  function toggle() {
    const t = trackRef.current;
    if (!t) return;
    if (t.src === "yt") {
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
    setMiniAktif(false);
    setMiniHidden(false);
    setFabDrag(false);
    setMain(false);
    setMemuat(false);
    setFull(false);
  }

  function next() {
    const q = queueRef.current;
    if (!q.length) return;
    const t = trackRef.current;
    if (repeatRef.current === "one" && t?.src !== "yt") {
      audio.current.currentTime = 0;
      if (videoRef.current) videoRef.current.currentTime = 0;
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
    const t = trackRef.current;
    if (t?.src !== "yt" && audio.current.currentTime > 3) {
      audio.current.currentTime = 0;
      if (videoRef.current) videoRef.current.currentTime = 0;
      return;
    }
    if (!q.length) return;
    let n = idxRef.current - 1;
    if (n < 0) n = repeatRef.current === "all" ? q.length - 1 : 0;
    idxRef.current = n;
    mulai(q[n]);
  }

  // Satu fungsi seek untuk semua sumber
  function seek(detik, sumber = "tidakDiketahui") {
    console.log(`SEEK DIPANGGIL: ${detik} dari ${sumber}`);
    const t = trackRef.current;
    if (!t) return;
    if (t.src === "yt") {
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "seekTo", args: [detik, true] }), "*");
    } else {
      audio.current.currentTime = detik;
      if ((t.src === "local" || t.src === "peertube") && videoRef.current) videoRef.current.currentTime = detik;
    }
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

  const sudahSuka = (t) => !!t && suka.some((x) => x.key === t.key);
  function toggleSuka(t) {
    if (!t) return;
    setSuka((s) => (s.some((x) => x.key === t.key) ? s.filter((x) => x.key !== t.key) : [t, ...s]));
  }

  // Mode Audio/Video: hanya ganti tampilan, waktu tetap sama
  function pilihMode(baru) {
    if (baru === "video" && (!trackRef.current || trackRef.current.src === "audius")) {
      toast("Lagu ini cuma ada Audio-nya");
      return;
    }
    setMode(baru);
    try { localStorage.setItem(KEY_MODE, baru); } catch (e) {}
  }
  const punyaVideo = !!track && (track.src === "yt" || track.src === "local" || track.src === "peertube");
  const modeAktif = punyaVideo ? mode : "audio";

  // Satu-satunya cara menutup player penuh: v / swipe. Kembali ke /musik, musik tetap jalan.
  function tutupPemutar() {
    if (!fullRef.current) return;
    fullRef.current = false;
    setFull(false);
    if (window.history.state && window.history.state.zylraFull) {
      ignorePopRef.current = true;
      window.history.back();
    }
  }

  function toggleMute() {
    const t = trackRef.current;
    if (!t) return;
    if (t.src === "yt") {
      const fungsi = muted ? "unMute" : "mute";
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: fungsi, args: [] }), "*");
      setMuted(!muted);
      return;
    }
    audio.current.muted = !audio.current.muted;
    setMuted(audio.current.muted);
  }

  function setVolume(v) {
    const n = Math.max(0, Math.min(100, Number(v) || 0));
    volumeRef.current = n;
    setVolumeState(n);
    if (audio.current) audio.current.volume = n / 100;
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [n] }), "*");
  }

  // Posisi iframe YouTube: satu elemen yang sama, hanya gayanya yang berubah (tidak reload)
  // Sembunyikan Mini Bar jadi FAB. Lagu tetap jalan; untuk YouTube, pemutar dilepas dan posisinya disimpan.
  function sembunyikanMini() {
    const t = trackRef.current;
    if (t?.src === "yt") {
      resumeRef.current = posisiRef.current;
      setMain(false);
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*");
    }
    setMiniLeaving(true);
    setMiniAnim("keFab");
    clearTimeout(barTimerRef.current);
    barTimerRef.current = setTimeout(() => {
      setMiniHidden(true);
      setMiniLeaving(false);
    }, 300);
  }

  // FAB diklik: Mini Bar tumbuh dari pojok kanan bawah ke posisi terakhir
  function tampilkanMini() {
    clearTimeout(barTimerRef.current);
    setMiniLeaving(false);
    setMiniAnim("dariFab");
    setMiniHidden(false);
  }

  // Satu iframe untuk semua tampilan: hanya gayanya yang berubah, tidak reload
  const slotPenuh = !!(full && track && track.src === "yt" && slotRect);
  const gayaHost = slotPenuh
    ? { left: slotRect.left, top: slotRect.top, width: slotRect.width, height: slotRect.height, right: "auto", bottom: "auto", aspectRatio: "auto", minHeight: 0, borderRadius: 16, boxShadow: "none", zIndex: 95, touchAction: "none" }
    : (full && modeAktif === "video")
    ? { left: 12, right: 12, top: "calc(56px + env(safe-area-inset-top, 0px))", bottom: "auto", width: "auto", height: "auto", aspectRatio: "16 / 9", minHeight: 0, borderRadius: 16, boxShadow: "none", zIndex: 95, touchAction: "none" }
    : full
      ? { left: miniPos.x + 10, right: "auto", top: `calc(${miniPos.y + 8}px + env(safe-area-inset-top, 0px))`, bottom: "auto", width: 56, height: 56, borderRadius: 12, boxShadow: "none", zIndex: 95 }
      : dockRect
        ? { left: dockRect.left, right: "auto", top: dockRect.top, bottom: "auto", width: dockRect.width, height: dockRect.height, borderRadius: "50%", boxShadow: "none", zIndex: 51 }
        : { left: 16, right: "auto", top: "calc(100vh - 80px)", bottom: "auto", width: 48, height: 48, borderRadius: 12, boxShadow: "none", zIndex: 51 };

  const nilai = {
    muted, toggleMute, dockRect, setDockRect, slotRect, setSlotRect, ptErr,
    track, main, memuat, posisi, durasi, full, shuffle, repeat, suka, riwayat, blokir,
    mode: modeAktif, pilihMode, punyaVideo, volume, setVolume,
    putar, toggle, next, prev, seek, berhenti, toggleShuffle, cycleRepeat,
    sudahSuka, toggleSuka,
    antrian: queueRef.current, indeks: idxRef.current,
    bukaFull: () => {
      setFull(true);
      setMiniHidden(false);
      try { window.history.pushState({ ...(window.history.state || {}), zylraFull: 1 }, "", window.location.href); } catch (e) {}
    },
    tutupFull: () => tutupPemutar(),
  };

  const yt = track?.src === "yt";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const lokal = track?.src === "local" || track?.src === "peertube";
  return (
    <Ctx.Provider value={nilai}>
      {children}

      {/* Lagu YouTube: satu iframe resmi. Tampil di slot cover Dock, atau di player penuh (Mode Video / Mode Audio). */}
      {track && yt && typeof document !== "undefined" ? createPortal(
        <div ref={hostRef} className={slotPenuh ? "mus-yt mus-yt-cover" : "mus-yt"} style={{ ...gayaHost, background: "#000" }} onClick={toggle} role="presentation">
          <iframe
            ref={frame}
            key={track.ytId}
            title={track.nama}
            src={`https://www.youtube.com/embed/${encodeURIComponent(track.ytId)}?autoplay=1&enablejsapi=1&origin=${encodeURIComponent(origin)}&controls=0&modestbranding=1&rel=0&fs=0&disablekb=1&playsinline=1&iv_load_policy=3`}
            allow="autoplay; encrypted-media; picture-in-picture"
            onLoad={kirimListening}
            style={{ width: "100%", height: "100%", minHeight: 0, border: 0, display: "block", opacity: 1, pointerEvents: "none", background: "#000" }}
          />
          {full && modeAktif === "video" && !ytSiap ? (
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#cfd3da", fontSize: 14, zIndex: 3, pointerEvents: "none" }}>
              Memuat video...
            </div>
          ) : null}
        </div>,
        document.body
      ) : null}

      {track && lokal ? (
        <div className={"mus-yt " + (full && modeAktif === "video" ? "mus-yt-full" : "mus-yt-hidden")}>
          <video
            ref={videoRef}
            key={track.key}
            src={track.video}
            onError={() => { if (trackRef.current?.src === "peertube") { setPtErr(true); setMemuat(false); } }}
            muted
            playsInline
            preload="auto"
            className="mus-vid"
            onClick={toggle}
          />
        </div>
      ) : null}

      {track && full ? <FullPlayer /> : null}
    </Ctx.Provider>
  );
}

// ===== Mini player atas: 72px, background cover diblur + redup, lirik 2 baris, tanpa iframe =====
// ===== Full player: tombol tanpa kotak, pil Audio/Video mengambang di cover, kontrol satu baris di tengah =====
function FullPlayer() {
  const m = useMusik();
  const t = m.track;
  const yt = t.src === "yt";
  const suka = m.sudahSuka(t);
  const [geser, setGeser] = useState(null);
  const coverRef = useRef(null);
  const pos = geser ?? m.posisi;
  const sisa = Math.max(0, (m.durasi || 0) - pos);
  const berikut = m.antrian && m.indeks >= 0 ? m.antrian[m.indeks + 1] : null;
  const segeraHadir = () => {};
  const videoAktif = m.punyaVideo && m.mode === "video";
  // Cover terang? (rata-rata luminance 16x16). Kalau gagal dibaca (mis. CORS), tetap mode gelap.
  const [terang, setTerang] = useState(false);
  useEffect(() => {
    const src = m.track?.sampul;
    const artisTrack = judulBersih(m.track?.nama, m.track?.artis).artis;
    const fallback = () => {
      const manual = terangDariArtis(artisTrack);
      setTerang(manual === true);
    };
    if (!src) { setTerang(false); return; }
    const sudah = bacaCache(src);
    if (sudah !== undefined) { setTerang(sudah); return; }
    let batal = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 16; c.height = 16;
        const x = c.getContext("2d");
        x.drawImage(img, 0, 0, 16, 16);
        const d = x.getImageData(0, 0, 16, 16).data;
        const Ls = [];
        for (let i = 0; i < d.length; i += 4) Ls.push((0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255);
        Ls.sort((a, b) => a - b);
        const hasil = Ls[Ls.length >> 1] > 0.55; // median: cover pink di atas + gelap di bawah tidak lagi dianggap terang
        simpanCache(src, hasil);
        if (!batal) setTerang(hasil);
      } catch (e) { if (!batal) fallback(); } // CORS diblokir: pakai daftar manual
    };
    img.onerror = () => { if (!batal) fallback(); };
    img.src = src;
    return () => { batal = true; };
  }, [m.track?.sampul, m.track?.nama, m.track?.artis]);
  const slotRef = useRef(null);
  useEffect(() => {
    const ukur = () => {
      const el = slotRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width) m.setSlotRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    const id = setTimeout(ukur, 300);
    ukur();
    window.addEventListener("resize", ukur);
    return () => { clearTimeout(id); window.removeEventListener("resize", ukur); };
  }, [videoAktif, t?.key]);
  useEffect(() => () => m.setSlotRect(null), []);
  // Drag via TOUCH (passive: false) supaya browser tidak ambil gesture untuk scroll dashboard.
  // Mulai 5px vertikal. Commit: dy > 35px atau velocity > 0.2px/ms ke bawah -> Dock. Selain itu -> Full.
  const fpRef = useRef(null);
  const mRef = useRef(m);
  mRef.current = m;
  useEffect(() => {
    const fp = fpRef.current;
    if (!fp) return;
    const permukaan = () => [fp, ...Array.from(document.querySelectorAll(".mus-yt"))];
    const kunciBodyLama = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // dashboard di belakang tidak ikut scroll
    const SNAP = "translate 150ms cubic-bezier(0.2, 0.8, 0.3, 1)";
    let d = null, aktif = false, y = 0, frame = 0, timer = 0, sudahCommit = false;
    function set(v) { permukaan().forEach((el) => { el.style.translate = `0 ${v}px`; }); }
    function frameFn() { frame = 0; set(y); }
    function mulai(e) {
      const t = e.touches[0];
      d = { x: t.clientX, y: t.clientY, t: performance.now() };
      aktif = false;
      sudahCommit = false;
    }
    function gerak(e) {
      if (!d) return;
      const t = e.touches[0];
      const dy = t.clientY - d.y, dx = t.clientX - d.x;
      if (!aktif) {
        if (dy > 5 && dy > Math.abs(dx)) {
          aktif = true;
          permukaan().forEach((el) => { el.style.transition = "none"; el.style.willChange = "transform"; });
        } else return;
      }
      if (e.cancelable) e.preventDefault(); // browser TIDAK boleh scroll dashboard selama drag player
      y = Math.max(0, dy);
      if (!frame) frame = requestAnimationFrame(frameFn);
    }
    function selesai(e) {
      if (!d) return;
      const was = aktif;
      const t = e.changedTouches && e.changedTouches[0];
      const dy = t ? t.clientY - d.y : y;
      const kecepatan = dy / Math.max(1, performance.now() - d.t);
      d = null;
      if (!was || sudahCommit) return;
      if (dy > 35 || (dy > 10 && kecepatan > 0.2)) {
        // Commit: lanjut turun 150ms, lalu KUNCI jadi Dock. Tidak ada posisi tengah.
        sudahCommit = true;
        permukaan().forEach((el) => { el.style.transition = SNAP; });
        y = window.innerHeight; set(y);
        timer = setTimeout(() => {
          permukaan().forEach((el) => { el.style.translate = ""; el.style.transition = ""; el.style.willChange = ""; });
          console.log("CLOSE SWIPE: ciut ke Dock");
          mRef.current.tutupFull();
        }, 150);
        return;
      }
      // Balik ke Full: translate direset ke 0
      permukaan().forEach((el) => { el.style.transition = SNAP; });
      y = 0; set(0);
      timer = setTimeout(() => {
        permukaan().forEach((el) => { el.style.translate = ""; el.style.transition = ""; el.style.willChange = ""; });
      }, 160);
    }
    const hostEls = Array.from(document.querySelectorAll(".mus-yt"));
    const semua = [fp, ...hostEls];
    semua.forEach((el) => {
      el.addEventListener("touchstart", mulai, { passive: true });
      el.addEventListener("touchmove", gerak, { passive: false });
      el.addEventListener("touchend", selesai);
      el.addEventListener("touchcancel", selesai);
    });
    return () => {
      semua.forEach((el) => {
        el.removeEventListener("touchstart", mulai);
        el.removeEventListener("touchmove", gerak);
        el.removeEventListener("touchend", selesai);
        el.removeEventListener("touchcancel", selesai);
      });
      if (frame) cancelAnimationFrame(frame);
      if (timer) clearTimeout(timer);
      document.body.style.overflow = kunciBodyLama;
      permukaan().forEach((el) => { el.style.translate = ""; el.style.transition = ""; el.style.willChange = ""; });
    };
  }, []);

  const toggleEl = (
    <div className="fp-toggle-pill">
      <button className={m.mode === "audio" ? "aktif" : ""} onClick={() => m.pilihMode("audio")}>Audio</button>
      <button className={m.mode === "video" ? "aktif" : ""} onClick={() => m.pilihMode("video")} disabled={!m.punyaVideo}>Video</button>
    </div>
  );

  const gayaFp = t.sampul
    ? { backgroundImage: `linear-gradient(rgba(10,10,10,0.55), #0a0a0a 70%), url("${t.sampul}")`, backgroundSize: "cover", backgroundPosition: "center top" }
    : {};
  const ikon = { background: "transparent", border: 0, boxShadow: "none", color: "var(--fp-ink)", padding: 0, display: "grid", placeItems: "center", flexShrink: 0 };

  return (
    <>
    <div ref={fpRef} className={terang ? "fp terang" : "fp"} style={{ background: "#000", isolation: "isolate", paddingBottom: "calc(90px + env(safe-area-inset-bottom, 0px))", touchAction: "none", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }} onDragStart={(e) => e.preventDefault()}>
      {t.sampul ? (
        <>
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: -1, backgroundImage: `url("${t.sampul}")`, backgroundSize: "cover", backgroundPosition: "center", filter: "blur(40px) saturate(1.3)", transform: "scale(1.2)", opacity: 0.85, pointerEvents: "none" }} />
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: -1, background: terang ? "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.25) 100%)" : "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.35) 100%)", pointerEvents: "none" }} />
        </>
      ) : null}
      <div aria-hidden="true" style={{ width: 40, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.35)", margin: "4px auto 8px", touchAction: "none" }} />
      <div className="fp-atas">
        <span style={{ width: 48, height: 48, display: "inline-block", flexShrink: 0 }} />
        <div className="fp-atas-teks"><small>Lagu sekarang</small><b>Zylra Music</b></div>
        <div className="fp-atas-kanan" style={{ display: "flex" }}>
          <button onClick={segeraHadir} aria-label="Lirik" style={{ ...ikon, width: 36, height: 40 }}><Ikon n="lyrics" size={20} /></button>
          <button onClick={segeraHadir} aria-label="Antrean" style={{ ...ikon, width: 36, height: 40 }}><Ikon n="queue" size={20} /></button>
          <button onClick={m.toggleMute} aria-label={m.muted ? "Nyalakan suara" : "Bisukan"} style={{ ...ikon, width: 36, height: 40 }}><Ikon n={m.muted ? "muted" : "volume"} size={20} /></button>
        </div>
      </div>

      {videoAktif ? (
        <>
          <div ref={slotRef} className="fp-video-slot" />
          <div className="fp-toggle">{toggleEl}</div>
        </>
      ) : (
        <div className="fp-cover-wrap" style={{ position: "relative", marginBottom: 0, marginTop: 0 }}>
          {t.sampul ? <img ref={slotRef} className="fp-cover" src={t.sampul} alt="" draggable={false} /> : <img ref={slotRef} className="fp-cover fp-cover-ph" src="/icons/icon-192.png" alt="" draggable={false} />}
          <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>{toggleEl}</div>
        {!m.punyaVideo ? <p className="fp-toggle-note">{t.src === "audius" ? "Video tidak tersedia untuk lagu Audius" : "Video tidak tersedia untuk lagu ini"}</p> : null}
        </div>
      )}

      <div key={m.track?.key} className="fp-judul fp-ganti">
        <div className="fp-judul-teks">
          <b>{judulBersih(t.nama, t.artis).judul}</b>
          <span>{artisTampilan(t.nama, t.artis)}</span>
        </div>
        <button className={"fp-love" + (suka ? " aktif" : "")} onClick={() => m.toggleSuka(t)} aria-label="Suka" style={{ ...ikon, width: 44, height: 44 }}>
          <Ikon n="heart" size={24} />
        </button>
      </div>
      <Lirik judul={judulBersih(t.nama, t.artis).judul} artis={judulBersih(t.nama, t.artis).artis} durasi={m.durasi} posisi={m.posisi} />
      {m.ptErr ? (
          <div className="fp-pt-err">
            <p>Video PeerTube ini tidak bisa diputar, coba sumber Audius / YouTube.</p>
            <button onClick={() => m.berhenti()}>Pilih sumber lain</button>
          </div>
        ) : null}
        {t.src === "peertube" ? (
          <div className="fp-pt-atribusi">
            <a href={t.url} target="_blank" rel="noopener noreferrer">Lihat di PeerTube</a>
            <span> · {t.artis}@{t.host}</span>
          </div>
        ) : null}
        {m.memuat ? <div className="fp-memuat">Mengambil audio...</div> : null}

      <div className="fp-progres">
        <input
          type="range" min="0" max={m.durasi || 0} step="1" value={Math.floor(pos)}
          disabled={!m.durasi}
          onChange={(e) => setGeser(Number(e.target.value))}
          onPointerUp={() => { if (geser !== null) { m.seek(geser, "progressFullPlayer"); setGeser(null); } }}
          onTouchEnd={() => { if (geser !== null) { m.seek(geser, "progressFullPlayer"); setGeser(null); } }}
          aria-label="Posisi lagu"
          style={{ "--p": (m.durasi ? (pos / m.durasi) * 100 : 0) + "%" }}
        />
        <div className="fp-waktu">
          <span>{fmtDur(pos)}</span>
          <span className="fp-kualitas">{yt ? "YouTube" : t.src === "local" ? "Zylra" : t.src === "peertube" ? "PeerTube" : "Audius"}</span>
          <span>-{fmtDur(sisa)}</span>
        </div>
      </div>

      {/* Satu baris di tengah: Lirik - Prev - Play/Pause - Next - Pengaturan. Jarak 28px, tanpa kotak. */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 28, margin: "16px 0 18px" }}>
        <button onClick={segeraHadir} aria-label="Lirik" style={{ ...ikon, width: 40, height: 40 }}><Ikon n="lyrics" size={22} /></button>
        <button onClick={m.prev} aria-label="Sebelumnya" style={{ ...ikon, width: 44, height: 44 }}><Ikon n="prev" size={30} /></button>
        <button onClick={m.toggle} aria-label={m.main ? "Jeda" : "Putar"} style={{ ...ikon, width: 56, height: 56 }}><Ikon n={m.main ? "pause" : "play"} size={44} /></button>
        <button onClick={m.next} aria-label="Berikutnya" style={{ ...ikon, width: 44, height: 44 }}><Ikon n="next" size={30} /></button>
        <button onClick={segeraHadir} aria-label="Pengaturan" style={{ ...ikon, width: 40, height: 40 }}><Ikon n="queue" size={22} /></button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 14px" }}>
        <Ikon n={m.volume === 0 ? "muted" : "volume"} size={18} />
        <input type="range" min="0" max="100" step="1" value={m.volume} onChange={(e) => m.setVolume(Number(e.target.value))} aria-label="Volume" style={{ flex: 1, minWidth: 0, width: "100%", accentColor: "#ffffff" }} />
        <span style={{ fontSize: 12, color: "#9ca3af", minWidth: 36, textAlign: "right" }}>{m.volume}%</span>
      </div>

      <div key={berikut?.key || "none"} className="fp-berikut fp-ganti" onClick={segeraHadir} role="button" style={{ marginBottom: 0 }}>
        {berikut?.sampul ? <img src={berikut.sampul} alt="" /> : <div className="fp-berikut-kosong" />}
        <div className="fp-berikut-teks">
          <small>Setelah ini</small>
          <b>{berikut ? berikut.nama : "Tidak ada lagu berikutnya"}</b>
        </div>
        <span onClick={(e) => { e.stopPropagation(); m.toggleShuffle(); }} className={"fp-mini-ikon" + (m.shuffle ? " aktif" : "")} role="button" aria-label="Acak"><Ikon n="shuffle" size={20} /></span>
        <span onClick={(e) => { e.stopPropagation(); m.cycleRepeat(); }} className={"fp-mini-ikon" + (m.repeat !== "off" ? " aktif" : "")} role="button" aria-label="Ulang"><Ikon n="repeat" size={20} />{m.repeat === "one" ? <i className="fp-satu">1</i> : null}</span>
      </div>
    </div>
    </>
  );
}
