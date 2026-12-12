"use client";
import { useEffect, useMemo, useState } from "react";
import { useMusik, normAudius, normYT, fmtDur, Ikon, H, APP, LAGU_GW_ID } from "./MusikProvider";
import KnotLoader from "./KnotLoader";

// Musik: satu halaman seperti Spotify. Audio (Audius) dan video (YouTube) dalam satu daftar.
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

async function ambil(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("gagal " + r.status);
  return r.json();
}

export default function MusikPage() {
  const m = useMusik();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [chip, setChip] = useState("semua");
  const [daftar, setDaftar] = useState(null);
  const [laguGw, setLaguGw] = useState(null);
  const [bukaPl, setBukaPl] = useState(null); // "suka" | "riwayat" | null
  const [pesan, setPesan] = useState("");

  // Live search: tunggu 400 ms setelah berhenti mengetik
  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 400);
    return () => clearTimeout(t);
  }, [input]);

  // Lagu Gw
  useEffect(() => {
    ambil(`${H}/v1/tracks/${LAGU_GW_ID}?${APP}`).then((j) => setLaguGw(j.data)).catch(() => setLaguGw(false));
  }, []);

  // Muat daftar sesuai pencarian / chip
  useEffect(() => {
    let batal = false;
    (async () => {
      setPesan("");
      setDaftar(null);
      try {
        let audio = [], video = [];
        if (q) {
          const [a, v] = await Promise.allSettled([
            ambil(`${H}/v1/tracks/search?query=${encodeURIComponent(q)}&${APP}`),
            ambil(`/api/youtube?q=${encodeURIComponent(q)}`),
          ]);
          audio = a.status === "fulfilled" ? (a.value.data || []).map(normAudius) : [];
          video = v.status === "fulfilled" && v.value.items ? v.value.items.map(normYT) : [];
          if (chip === "lagu") video = [];
        } else if (chip === "playlist") {
          audio = []; video = [];
        } else {
          const genre = GENRE[chip];
          if (chip === "trending") {
            const [a, v] = await Promise.allSettled([
              ambil(`${H}/v1/tracks/trending?genre=lo-fi&limit=20&${APP}`),
              ambil(`/api/youtube`),
            ]);
            audio = a.status === "fulfilled" ? (a.value.data || []).map(normAudius) : [];
            video = v.status === "fulfilled" && v.value.items ? v.value.items.map(normYT) : [];
          } else if (chip === "semua") {
            const [a, v] = await Promise.allSettled([
              ambil(`${H}/v1/tracks/trending?genre=lo-fi&limit=12&${APP}`),
              ambil(`/api/youtube`),
            ]);
            audio = a.status === "fulfilled" ? (a.value.data || []).map(normAudius) : [];
            video = v.status === "fulfilled" && v.value.items ? v.value.items.slice(0, 8).map(normYT) : [];
          } else {
            const j = await ambil(`${H}/v1/tracks/trending?genre=${encodeURIComponent(genre || "lo-fi")}&limit=20&${APP}`);
            audio = (j.data || []).map(normAudius);
          }
          if (chip === "lagu") video = [];
        }
        // Campur: audio dan video bergantian supaya enak dilihat
        const gabung = [];
        const max = Math.max(audio.length, video.length);
        for (let i = 0; i < max; i++) {
          if (audio[i]) gabung.push(audio[i]);
          if (video[i]) gabung.push(video[i]);
        }
        if (!batal) {
          setDaftar(gabung);
          if (!gabung.length && q) setPesan("Tidak ketemu. Coba judul atau artis lain.");
          else if (!gabung.length) setPesan("Belum ada lagu di kategori ini.");
        }
      } catch (e) {
        if (!batal) { setDaftar([]); setPesan("Musik belum bisa dimuat. Cek koneksi internet."); }
      }
    })();
    return () => { batal = true; };
  }, [q, chip]);

  const suka = m.suka || [];
  const riwayat = m.riwayat || [];

  const kosongSearch = () => { setInput(""); setQ(""); };
  const judulFeed = q ? `Hasil untuk "${q}"` : CHIP.find((c) => c.k === chip)?.t;

  return (
    <div className="mus-page">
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
        {input ? <button type="button" className="mus-x" onClick={kosongSearch} aria-label="Hapus">×</button> : null}
        <button type="submit" className="mus-cari">Cari</button>
      </form>

      <div className="mus-chips">
        {CHIP.map((c) => (
          <button key={c.k} className={"mus-chip" + (chip === c.k && !q ? " aktif" : "")} onClick={() => { setChip(c.k); setQ(""); setInput(""); setBukaPl(null); }}>
            {c.t}
          </button>
        ))}
      </div>

      {/* Bagian khusus saat tidak sedang mencari */}
      {!q && chip === "semua" ? (
        <>
          <section className="mus-kartu mus-gw">
            {laguGw === null ? <KnotLoader label="Memuat…" full={false} /> : laguGw === false ? (
              <div className="mus-kosong">Lagu Zylra belum bisa dimuat.</div>
            ) : (
              <>
                {laguGw.artwork?.["480x480"] ? <img src={laguGw.artwork["480x480"]} alt="" /> : <div className="mus-gw-kosong" />}
                <div className="mus-gw-info">
                  <span className="mus-tag">Lagu Gw</span>
                  <b>{laguGw.title}</b>
                  <p>{laguGw.description || "Lagu latar orisinal untuk Zylra."}</p>
                  <button className="mus-tombol-putar" onClick={() => m.putar([normAudius(laguGw)], 0)}>
                    <Ikon n="play" size={18} /> Putar
                  </button>
                </div>
              </>
            )}
          </section>
        </>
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
            kosong={bukaPl === "suka" ? "Belum ada lagu yang kamu sukai. Ketuk ♡ di lagu." : "Belum ada lagu yang diputar."}
          />
        </section>
      ) : null}

      {chip !== "playlist" || q ? (
        <section className="mus-kartu">
          <div className="mus-eyebrow">{judulFeed}</div>
          {daftar === null ? <KnotLoader label="Memuat…" full={false} /> : (
            <>
              {pesan ? <div className="mus-kosong">{pesan}</div> : null}
              {daftar.length ? <Daftar lagu={daftar} /> : null}
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}

// Daftar lagu seperti Spotify: nomor, cover, judul, artis, badge, durasi, suka, putar
function Daftar({ lagu, kosong }) {
  const m = useMusik();
  if (!lagu.length) return kosong ? <div className="mus-kosong">{kosong}</div> : null;
  return (
    <ul className="mus-list">
      {lagu.map((t, i) => {
        const aktif = m.track?.key === t.key;
        return (
          <li key={t.key + i} className={"mus-row" + (aktif ? " aktif" : "")} onClick={() => m.putar(lagu, i)}>
            <span className="mus-no">{aktif && m.main ? "▶" : i + 1}</span>
            {t.sampul ? <img className="mus-cover" src={t.sampul} alt="" loading="lazy" /> : <div className="mus-cover kosong" />}
            <div className="mus-meta">
              <b>{t.nama}</b>
              <span>{t.artis}</span>
            </div>
            <span className={"mus-badge " + (t.src === "yt" ? "vid" : "aud")}>{t.src === "yt" ? "VIDEO" : "AUDIO"}</span>
            <span className="mus-dur">{t.src === "yt" ? "" : fmtDur(t.durasi)}</span>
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
