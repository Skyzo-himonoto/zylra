"use client";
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
  sampul: "/media/zylra-pagi-cover.jpg",
  audio: "/media/zylra-pagi.mp3",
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
  const [fabDrag, setFabDrag] = useState(false);
  const barRef = useRef(null);
  const hostRef = useRef(null);
  const fabRef = useRef(null);
  const dragRef = useRef(null);
  const fabGeserRef = useRef(null);
  const volumeRef = useRef(100);
  const pathname = usePathname();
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
        if (trackRef.current?.src === "local" && v && Math.abs(v.currentTime - t) > 0.3) v.currentTime = t;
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
      ended: () => nextRef.current(),
    };
    Object.entries(on).forEach(([k, f]) => a.addEventListener(k, f));
    return () => { Object.entries(on).forEach(([k, f]) => a.removeEventListener(k, f)); a.pause(); };
  }, []);

  // Sinkron video lokal: ikut play/pause audio dan ikut waktu audio (tanpa reload)
  useEffect(() => {
    const v = videoRef.current;
    const a = audio.current;
    if (!track || track.src !== "local" || !v || !a) return;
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
      title: t.nama, artist: t.artis,
      artwork: t.sampul ? [{ src: t.sampul, sizes: "720x720", type: "image/jpeg" }] : [],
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
      a.volume = 1;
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
      if (t.src === "local" && videoRef.current) videoRef.current.currentTime = detik;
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
  const punyaVideo = !!track && (track.src === "yt" || track.src === "local");
  const modeAktif = punyaVideo ? mode : "audio";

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
  // ----- Drag Mini Bar (mouse & sentuh). Posisi langsung diubah di DOM supaya halus. -----
  function terapkanPosisi(x, y) {
    const bar = barRef.current;
    const host = hostRef.current;
    if (bar) { bar.style.left = x + "px"; bar.style.top = `calc(${y}px + env(safe-area-inset-top, 0px))`; }
    if (host) { host.style.left = (x + 20) + "px"; host.style.top = `calc(${y + 2}px + env(safe-area-inset-top, 0px))`; }
  }

  function simpanPosisi(x, y) {
    setMiniPos({ x, y });
    try { localStorage.setItem("zylra-mini-pos", JSON.stringify({ x, y })); } catch (e) {}
  }

  function mulaiDragBar(e) {
    if (e.target.closest && e.target.closest("button, input")) return;
    if (e.button !== undefined && e.button !== 0) return;
    const bar = barRef.current;
    if (!bar) return;
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: miniPos.x, oy: miniPos.y, nx: miniPos.x, ny: miniPos.y, id: e.pointerId, mulai: false };
  }

  function geserDragBar(e) {
    const d = dragRef.current;
    if (!d) return;
    if (!d.mulai) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
      d.mulai = true;
      const bar = barRef.current;
      if (bar) { bar.setPointerCapture?.(d.id); bar.style.transition = "none"; }
    }
    d.nx = d.ox + (e.clientX - d.sx);
    d.ny = d.oy + (e.clientY - d.sy);
    terapkanPosisi(d.nx, d.ny);
  }

  function lepasDragBar() {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (!d.mulai) return;
    const bar = barRef.current;
    if (bar) bar.style.transition = "";
    const lebar = window.innerWidth - 20;
    const tengahX = d.nx + lebar / 2;
    const dibuang = d.ny > window.innerHeight - 180 || tengahX < 0 || tengahX > window.innerWidth;
    simpanPosisi(d.nx, Math.min(d.ny, window.innerHeight - 160));
    if (dibuang) sembunyikanMini();
  }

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

  // Tombol Play/Pause di FAB: untuk YouTube, tampilkan Mini Bar lagi (pemutar harus terlihat)
  function toggleDariFab() {
    if (trackRef.current?.src === "yt") { tampilkanMini(); return; }
    toggle();
  }

  // ----- Drag FAB. Dilepas di zona tempat sampah = stop lagu. Ketuk = tampilkan Mini Bar. -----
  function mulaiDragFab(e) {
    const fab = fabRef.current;
    if (!fab) return;
    fab.setPointerCapture?.(e.pointerId);
    fabGeserRef.current = { sx: e.clientX, sy: e.clientY, moved: false, dx: 0, dy: 0, toggle: !!(e.target.closest && e.target.closest("[data-play]")) };
  }

  function geserDragFab(e) {
    const g = fabGeserRef.current;
    const fab = fabRef.current;
    if (!g || !fab) return;
    g.dx = e.clientX - g.sx;
    g.dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(g.dx, g.dy) > 6) { g.moved = true; setFabDrag(true); }
    if (g.moved) fab.style.transform = `translate(${g.dx}px, ${g.dy}px) scale(1.05)`;
  }

  function lepasDragFab(e) {
    const g = fabGeserRef.current;
    const fab = fabRef.current;
    fabGeserRef.current = null;
    setFabDrag(false);
    if (!g) return;
    if (fab) {
      fab.style.transition = "transform .35s cubic-bezier(0.34, 1.56, 0.64, 1)";
      fab.style.transform = "";
      setTimeout(() => { fab.style.transition = ""; }, 360);
    }
    if (!g.moved) {
      if (g.toggle) toggleDariFab(); else tampilkanMini();
      return;
    }
    const pusat = { x: window.innerWidth - 16 - 32 + g.dx, y: window.innerHeight - 92 - 32 + g.dy };
    const diTempatSampah = pusat.y > window.innerHeight - 170 && Math.abs(pusat.x - window.innerWidth / 2) < 70;
    if (diTempatSampah) berhenti();
  }

  // Satu iframe untuk semua tampilan: hanya gayanya yang berubah, tidak reload
  const gayaHost = (full && modeAktif === "video")
    ? { left: 0, right: 0, top: "calc(56px + env(safe-area-inset-top, 0px))", bottom: "auto", width: "100%", height: "auto", aspectRatio: "16 / 9", minHeight: 0, borderRadius: 0, boxShadow: "none", zIndex: 95 }
    : { left: miniPos.x + 10, right: "auto", top: `calc(${miniPos.y + 8}px + env(safe-area-inset-top, 0px))`, bottom: "auto", width: 56, height: 56, borderRadius: 12, boxShadow: "none", zIndex: full ? 95 : 51 };

  const nilai = {
    muted, toggleMute,
    track, main, memuat, posisi, durasi, full, shuffle, repeat, suka, riwayat, blokir,
    mode: modeAktif, pilihMode, punyaVideo, volume, setVolume,
    putar, toggle, next, prev, seek, berhenti, toggleShuffle, cycleRepeat,
    sudahSuka, toggleSuka,
    antrian: queueRef.current, indeks: idxRef.current,
    bukaFull: () => { setFull(true); setMiniHidden(false); },
    tutupFull: () => {
      if (trackRef.current) { setMiniAktif(true); setMiniHidden(false); }
      if (t?.src === "yt") { resumeRef.current = posisiRef.current; setMain(false); }
      setFull(false);
    },
  };

  const yt = track?.src === "yt";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const lokal = track?.src === "local";
  return (
    <Ctx.Provider value={nilai}>
      {children}

      {/* Lagu YouTube (Opsi B): satu iframe resmi, disembunyikan saat mode Audio */}
      {track && yt && (full || (miniAktif && !miniHidden)) && typeof document !== "undefined" ? createPortal(
        <div ref={hostRef} className="mus-yt" style={{ ...gayaHost, background: "#000" }} onClick={toggle} role="presentation">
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
            muted
            playsInline
            preload="auto"
            className="mus-vid"
            onClick={toggle}
          />
        </div>
      ) : null}

      {track && miniAktif && !full && (!miniHidden || miniLeaving) && typeof document !== "undefined" ? createPortal(
        <MiniPlayer
          barRef={barRef}
          diAtasFull={full}
          animasi={miniAnim === "keFab" ? "barKeFab .3s cubic-bezier(0.22, 1, 0.36, 1) both" : miniAnim === "dariFab" ? "barDariFab .3s cubic-bezier(0.22, 1, 0.36, 1) both" : "musNaik .3s ease both"}
          pos={miniPos}
          onSembunyi={sembunyikanMini}
          onDragMulai={mulaiDragBar}
          onDragGeser={geserDragBar}
          onDragLepas={lepasDragBar}
        />,
        document.body
      ) : null}
      {track && !full && miniAktif && miniHidden && typeof document !== "undefined" ? createPortal(
        <MiniFab
          fabRef={fabRef}
          onMulai={mulaiDragFab}
          onGeser={geserDragFab}
          onLepas={lepasDragFab}
        />,
        document.body
      ) : null}
      {fabDrag && typeof document !== "undefined" ? createPortal(<TempatSampah />, document.body) : null}
      {track && full ? <FullPlayer /> : null}
    </Ctx.Provider>
  );
}

// ===== Mini player atas: 72px, background cover diblur + redup, lirik 2 baris, tanpa iframe =====
function parseLrcMini(lrc) {
  const hasil = [];
  for (const baris of String(lrc || "").split("\n")) {
    const m = baris.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)$/);
    if (!m) continue;
    const teks = m[4].replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
    if (!teks) continue;
    const ms = m[3] ? Number(m[3].padEnd(3, "0")) : 0;
    hasil.push({ t: Number(m[1]) * 60 + Number(m[2]) + ms / 1000, teks });
  }
  return hasil.sort((x, y) => x.t - y.t);
}

function MiniLirik({ judul, artis, durasi, posisi }) {
  const [baris, setBaris] = useState(null);
  useEffect(() => {
    let batal = false;
    setBaris(null);
    const qs = new URLSearchParams({ artist: artis || "", track: judul || "" });
    if (durasi) qs.set("duration", String(Math.round(durasi)));
    fetch(`/api/lirik?${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => { if (!batal) setBaris(parseLrcMini(j.synced)); })
      .catch(() => { if (!batal) setBaris([]); });
    return () => { batal = true; };
  }, [judul, artis]);

  const gaya = { fontSize: 11, lineHeight: 1.25, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
  if (baris === null) return <div style={{ ...gaya, color: "rgba(255,255,255,0.5)" }}>Memuat lirik…</div>;
  if (!baris.length) return <div style={{ ...gaya, color: "rgba(255,255,255,0.5)" }}>Lirik tidak tersedia</div>;

  let i = -1;
  for (let k = 0; k < baris.length; k++) {
    if (posisi + 0.2 >= baris[k].t) i = k;
    else break;
  }
  const satu = i >= 0 ? baris[i].teks : "♪";
  const dua = i + 1 < baris.length ? baris[i + 1].teks : "";
  return (
    <div>
      <div key={"a" + i} style={{ ...gaya, color: "#ffffff", fontWeight: 700 }}>{satu}</div>
      <div style={{ ...gaya, color: "rgba(255,255,255,0.55)" }}>{dua || "\u00a0"}</div>
    </div>
  );
}

function MiniPlayer({ barRef, pos, onDragMulai, onDragGeser, onDragLepas, onSembunyi, animasi, diAtasFull }) {
  const m = useMusik();
  const t = m.track;
  const yt = t.src === "yt";
  const persen = m.durasi ? Math.min(100, (m.posisi / m.durasi) * 100) : 0;
  const gaya = {
    position: "fixed",
    left: pos.x,
    right: "auto",
    width: "calc(100vw - 20px)",
    top: `calc(${pos.y}px + env(safe-area-inset-top, 0px))`,
    bottom: "auto",
    height: 72,
    zIndex: 50,
    margin: 0,
    padding: 0,
    borderRadius: 18,
    overflow: "hidden",
    background: "#0d0d0d",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 10px 26px rgba(0,0,0,0.4)",
    touchAction: "none",
    userSelect: "none",
    animation: animasi || "musNaik .3s ease both",
  };
  function seekDariBar(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const rasio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (m.durasi) m.seek(rasio * m.durasi, "progressMiniBar");
  }
  const tombol = { color: "#ffffff", background: "transparent", padding: 0, flexShrink: 0, display: "grid", placeItems: "center" };
  const slot = { width: 56, height: 56 };
  return (
    <div ref={barRef} className={"mus-mini" + (yt ? " mus-mini-yt" : "")} style={gaya}
      onPointerDown={onDragMulai} onPointerMove={onDragGeser} onPointerUp={onDragLepas} onPointerCancel={onDragLepas}>
      <style>{`
        @media (max-width: 420px) { .mus-mini-ekstra { display: none !important; } }
        @media (max-width: 420px) { .mus-mini-stop { display: none !important; } }
      `}</style>
      <div aria-hidden="true" style={{
        position: "absolute", inset: -24,
        backgroundImage: t.sampul ? `url("${t.sampul}")` : "none",
        backgroundSize: "cover", backgroundPosition: "center",
        filter: "blur(22px) saturate(1.1)", opacity: 0.35,
      }} />

      <div style={{ position: "relative", height: "100%", display: "flex", alignItems: "center", gap: 12, padding: "0 8px 8px 10px", boxSizing: "border-box" }}>
        {/* KIRI: YouTube = slot 120x68 untuk pemutar. Audio = cover 56x56. */}
        <div onClick={m.bukaFull} role="button" aria-label="Buka pemutar" style={{ ...slot, flexShrink: 0, borderRadius: 12, overflow: "hidden", background: "#000", position: "relative", cursor: "pointer" }}>
          {!yt && t.sampul ? <img src={t.sampul} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : null}
        </div>

        {/* TENGAH: judul + artis (ellipsis) + lirik 2 baris */}
        <div className="mus-mini-teks" onClick={m.bukaFull} style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", cursor: "pointer" }}>
          <b style={{ fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "#ffffff" }}>{t.nama}</b>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.artis}{yt ? " · Video" : ""}</span>
          <MiniLirik judul={t.nama} artis={t.artis} durasi={m.durasi} posisi={m.posisi} />
        </div>

        {/* KANAN: kontrol di dalam bar, jarak 6px, tidak nempel pinggir */}
        <div style={{ display: "flex", alignItems: "center", gap: 0, flexShrink: 0 }}>
          <button className="mus-mini-ekstra" onClick={m.toggleShuffle} aria-label="Acak" style={{ ...tombol, width: 28, height: 40, color: m.shuffle ? "#1ED760" : "#ffffff" }}><Ikon n="shuffle" size={16} /></button>
          <button onClick={m.prev} aria-label="Sebelumnya" style={{ ...tombol, width: 40, height: 40 }}><Ikon n="prev" size={20} /></button>
          <button onClick={m.toggle} aria-label={m.main ? "Jeda" : "Putar"} style={{ ...tombol, width: 48, height: 48, borderRadius: "50%", background: "#ffffff", color: "#0a0a0a" }}><Ikon n={m.main ? "pause" : "play"} size={22} /></button>
          <button onClick={m.next} aria-label="Berikutnya" style={{ ...tombol, width: 40, height: 40 }}><Ikon n="next" size={20} /></button>
          <button className="mus-mini-ekstra" onClick={m.cycleRepeat} aria-label="Ulangi" style={{ ...tombol, width: 28, height: 40, color: m.repeat !== "off" ? "#1ED760" : "#ffffff" }}><Ikon n="repeat" size={16} /></button>
          <button className="mus-mini-stop" onClick={m.berhenti} aria-label="Stop" style={{ ...tombol, width: 24, height: 40, marginLeft: 4, color: "rgba(255,255,255,0.8)" }}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect width="12" height="12" rx="2" fill="currentColor" /></svg>
          </button>
          <button onClick={onSembunyi} aria-label="Sembunyikan" style={{ ...tombol, width: 24, height: 40, marginLeft: 4, color: "rgba(255,255,255,0.8)" }}><Ikon n="close" size={14} /></button>
        </div>
      </div>

      <div onClick={seekDariBar} aria-label="Posisi lagu" role="slider" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 12, cursor: "pointer", display: "flex", alignItems: "flex-end" }}>
        <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.12)" }}>
          <i style={{ display: "block", height: "100%", width: persen + "%", background: "#1ED760", transition: "width .25s linear" }} />
        </div>
      </div>
    </div>
  );
}

// FAB bulat di kanan: thumbnail + ring progress hijau + tombol Play/Pause kecil di tengah
function MiniFab({ fabRef, onMulai, onGeser, onLepas }) {
  const m = useMusik();
  const t = m.track;
  const persen = m.durasi ? Math.min(100, (m.posisi / m.durasi) * 100) : 0;
  const R = 29;
  const K = 2 * Math.PI * R;
  return (
    <div ref={fabRef} role="button" aria-label="Tampilkan pemutar"
      onPointerDown={onMulai} onPointerMove={onGeser} onPointerUp={onLepas} onPointerCancel={onLepas}
      style={{
        position: "fixed", right: 16, bottom: "calc(92px + env(safe-area-inset-bottom, 0px))",
        width: 64, height: 64, borderRadius: "50%", zIndex: 60,
        background: "#141414", boxShadow: "0 10px 26px rgba(0,0,0,0.45)",
        touchAction: "none", userSelect: "none", cursor: "pointer",
        transition: "transform .15s ease", animation: "musNaik .3s ease both",
      }}>
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
        <circle cx="32" cy="32" r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
        <circle cx="32" cy="32" r={R} fill="none" stroke="#1ED760" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={`${(persen / 100) * K} ${K}`} transform="rotate(-90 32 32)" />
      </svg>
      <div style={{ position: "absolute", left: 8, top: 8, width: 48, height: 48, borderRadius: "50%", overflow: "hidden", background: "#000" }}>
        {t.sampul ? <img src={t.sampul} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
      </div>
      <div data-play="1" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: 22, height: 22, borderRadius: "50%", background: "rgba(0,0,0,0.55)", color: "#ffffff", display: "grid", placeItems: "center" }}>
        <Ikon n={m.main ? "pause" : "play"} size={12} />
      </div>
    </div>
  );
}

// Area tempat sampah: muncul saat FAB diseret. Dilepas di sini = stop lagu.
function TempatSampah() {
  return (
    <div aria-hidden="true" style={{
      position: "fixed", left: "50%", bottom: "calc(24px + env(safe-area-inset-bottom, 0px))",
      transform: "translateX(-50%)", width: 72, height: 72, borderRadius: "50%",
      background: "rgba(239,68,68,0.18)", border: "1px solid rgba(239,68,68,0.5)",
      display: "grid", placeItems: "center", zIndex: 62, color: "#f87171",
    }}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
    </div>
  );
}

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
  const segeraHadir = () => toast("Segera hadir di langkah berikutnya");
  const videoAktif = m.punyaVideo && m.mode === "video";

  const toggleEl = (
    <div className="fp-toggle-pill">
      <button className={m.mode === "audio" ? "aktif" : ""} onClick={() => m.pilihMode("audio")}>Audio</button>
      <button className={m.mode === "video" ? "aktif" : ""} onClick={() => m.pilihMode("video")} disabled={!m.punyaVideo}>Video</button>
    </div>
  );

  const gayaFp = t.sampul
    ? { backgroundImage: `linear-gradient(rgba(10,10,10,0.55), #0a0a0a 70%), url("${t.sampul}")`, backgroundSize: "cover", backgroundPosition: "center top" }
    : {};
  const ikon = { background: "transparent", border: 0, boxShadow: "none", color: "#f4f4f4", padding: 0, display: "grid", placeItems: "center", flexShrink: 0 };

  return (
    <div className="fp" style={{ ...gayaFp, paddingBottom: "calc(90px + env(safe-area-inset-bottom, 0px))" }}>
      <div className="fp-atas">
        <button className="fp-tutup" onClick={m.tutupFull} aria-label="Tutup" style={{ ...ikon, width: 48, height: 48 }}><Ikon n="down" size={28} /></button>
        <div className="fp-atas-teks"><small>Lagu sekarang</small><b>Zylra Music</b></div>
        <div className="fp-atas-kanan" style={{ display: "flex" }}>
          <button onClick={m.tutupFull} aria-label="Tutup pemutar" style={{ ...ikon, width: 44, height: 44 }}><Ikon n="close" size={18} /></button>
          <button onClick={segeraHadir} aria-label="Lirik" style={{ ...ikon, width: 36, height: 40 }}><Ikon n="lyrics" size={20} /></button>
          <button onClick={segeraHadir} aria-label="Antrean" style={{ ...ikon, width: 36, height: 40 }}><Ikon n="queue" size={20} /></button>
          <button onClick={m.toggleMute} aria-label={m.muted ? "Nyalakan suara" : "Bisukan"} style={{ ...ikon, width: 36, height: 40 }}><Ikon n={m.muted ? "muted" : "volume"} size={20} /></button>
        </div>
      </div>

      {videoAktif ? (
        <>
          <div className="fp-video-slot" style={{ aspectRatio: "16 / 9", height: "auto" }} />
          <div className="fp-toggle">{toggleEl}</div>
        </>
      ) : (
        <div className="fp-cover-wrap" style={{ position: "relative", marginBottom: 34, marginTop: yt ? 150 : 0 }}>
          {t.sampul ? <img className="fp-cover" src={t.sampul} alt="" /> : <div className="fp-cover kosong" />}
          <div style={{ position: "absolute", left: "50%", bottom: -18, transform: "translateX(-50%)", zIndex: 20 }}>{toggleEl}</div>
        </div>
      )}

      <div className="fp-judul">
        <div className="fp-judul-teks">
          <b>{t.nama}</b>
          <span>{t.artis}</span>
        </div>
        <button className={"fp-love" + (suka ? " aktif" : "")} onClick={() => m.toggleSuka(t)} aria-label="Suka" style={{ ...ikon, width: 44, height: 44 }}>
          <Ikon n="heart" size={24} />
        </button>
      </div>
      <Lirik judul={t.nama} artis={t.artis} durasi={m.durasi} posisi={m.posisi} />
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
          <span className="fp-kualitas">{yt ? "YouTube" : t.src === "local" ? "Zylra" : "Audius"}</span>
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

      <div className="fp-berikut" onClick={segeraHadir} role="button" style={{ marginBottom: 0 }}>
        {berikut?.sampul ? <img src={berikut.sampul} alt="" /> : <div className="fp-berikut-kosong" />}
        <div className="fp-berikut-teks">
          <small>Setelah ini</small>
          <b>{berikut ? berikut.nama : "Tidak ada lagu berikutnya"}</b>
        </div>
        <span onClick={(e) => { e.stopPropagation(); m.toggleShuffle(); }} className={"fp-mini-ikon" + (m.shuffle ? " aktif" : "")} role="button" aria-label="Acak"><Ikon n="shuffle" size={20} /></span>
        <span onClick={(e) => { e.stopPropagation(); m.cycleRepeat(); }} className={"fp-mini-ikon" + (m.repeat !== "off" ? " aktif" : "")} role="button" aria-label="Ulang"><Ikon n="repeat" size={20} />{m.repeat === "one" ? <i className="fp-satu">1</i> : null}</span>
      </div>
    </div>
  );
}
