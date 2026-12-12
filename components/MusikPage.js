"use client";
import { useEffect, useState } from "react";
import { useMusik, normAudius, normYT, fmtDur, Ikon, H, APP, LAGU_GW_ID } from "./MusikProvider";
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

async function ambil(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("gagal " + r.status);
  return r.json();
}

// ===== Pencarian relevan: skor kecocokan judul, artis, kata, popularitas =====
const bersih = (s) =>
  String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
const KATA_VERSI = ["cover", "remix", "slowed", "sped", "nightcore", "acoustic", "instrumental", "karaoke"];

function jarakEdit(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
// Kata cocok, termasuk salah ketik 1 huruf (deny ~ denny)
function subSekuens(pendek, panjang) {
  let i = 0;
  for (const c of panjang) if (c === pendek[i]) i++;
  return i === pendek.length;
}
function kataCocok(tok, daftarKata) {
  if (daftarKata.includes(tok)) return true;
  // Salah ketik: toleransi 1 huruf (4-6 huruf) atau 2 huruf (7+ huruf)
  if (tok.length >= 4) {
    const batas = tok.length >= 7 ? 2 : 1;
    if (daftarKata.some((k) => k.length >= 4 && jarakEdit(tok, k) <= batas)) return true;
  }
  // Singkatan: huruf depan sama dan hurufnya berurutan di nama (dny -> denny)
  if (tok.length >= 2) {
    return daftarKata.some((k) => k.length > tok.length && k[0] === tok[0] && subSekuens(tok, k));
  }
  return false;
}

function skor(item, kueri) {
  const kq = bersih(kueri);
  if (!kq) return 0;
  const judul = bersih(item.nama);
  const artis = bersih(item.artis);
  const toks = kq.split(" ").filter(Boolean);
  const kataJudul = judul.split(" ");
  const kataArtis = artis.split(" ");
  const kataSemua = [...kataJudul, ...kataArtis];

  const cocok = toks.filter((t) => kataCocok(t, kataSemua)).length;
  if (cocok === 0) return 0;

  let s = 0;
  // Judul paling penting: "about you" harus lebih tinggi dari lagu yang cuma mengandung kata "about"
  if (judul === kq) s += 120;
  else if (judul.startsWith(kq)) s += 90;
  else if (judul.includes(kq)) s += 50;
  // Nama artis (termasuk singkatan / salah ketik)
  if (toks.some((t) => kataCocok(t, kataArtis))) s += 40;
  // Semua kata tercakup
  s += (cocok / toks.length) * 40;
  // Popularitas hanya penentu kecil
  s += Math.min(10, (item.plays || 0) / 10000);

  // Versi cover/remix diturunkan kalau tidak dicari
  KATA_VERSI.forEach((v) => {
    if (judul.includes(v) && !kq.includes(v)) s -= 40;
  });
  return s;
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
  const [daftar, setDaftar] = useState(null);
  const [laguGw, setLaguGw] = useState(null);
  const [bukaPl, setBukaPl] = useState(null);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 400);
    return () => clearTimeout(t);
  }, [input]);

  useEffect(() => {
    ambil(`${H}/v1/tracks/${LAGU_GW_ID}?${APP}`).then((j) => setLaguGw(j.data)).catch(() => setLaguGw(false));
  }, []);

  useEffect(() => {
    let batal = false;
    (async () => {
      setPesan("");
      setDaftar(null);
      try {
        let hasil = [];
        if (q) {
          // Cari di Audius (limit 30; kalau hasil relevannya sedikit, ulangi dengan 100)
          const cariAud = async (limit) =>
            ((await ambil(`${H}/v1/tracks/search?query=${encodeURIComponent(q)}&limit=${limit}&${APP}`)).data || []).map(normAudius);
          const [a, v] = await Promise.allSettled([cariAud(30), ambil(`/api/youtube?q=${encodeURIComponent(q)}`)]);
          let audio = a.status === "fulfilled" ? a.value : [];
          const relevan = audio.filter((x) => skor(x, q) > 0).length;
          if (relevan < 5) {
            try {
              const lebih = await cariAud(100);
              const sudah = new Set(audio.map((x) => x.key));
              audio = [...audio, ...lebih.filter((x) => !sudah.has(x.key))];
            } catch (e) {}
          }
          let video = v.status === "fulfilled" && v.value.items ? v.value.items.map(normYT) : [];
          if (chip === "lagu") video = [];
          hasil = [...audio, ...video]
            .map((x) => ({ x, s: skor(x, q) }))
            .filter((p) => p.s > 0)
            .sort((p1, p2) => p2.s - p1.s)
            .slice(0, 20)
            .map((p) => p.x);
        } else if (chip === "playlist") {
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
          setDaftar(hasil);
          if (!hasil.length && q) setPesan("Tidak ketemu. Coba judul atau artis lain.");
          else if (!hasil.length) setPesan("Belum ada lagu di kategori ini.");
        }
      } catch (e) {
        if (!batal) { setDaftar([]); setPesan("Musik belum bisa dimuat. Cek koneksi internet."); }
      }
    })();
    return () => { batal = true; };
  }, [q, chip]);

  const suka = m.suka || [];
  const riwayat = m.riwayat || [];
  const judulFeed = q ? "Hasil pencarian" : CHIP.find((c) => c.k === chip)?.t;
  // Video yang diblokir pemiliknya disembunyikan dari daftar
  const tampil = (daftar || []).filter((x) => !(x.src === "yt" && (m.blokir || []).includes(x.ytId)));

  return (
    <div className="mus-page">
      <style>{`
        .mus-row { grid-template-columns: 22px 52px minmax(0,1fr) auto auto auto; }
        .mus-cover-wrap { position: relative; width: 52px; height: 52px; flex-shrink: 0; }
        .mus-cover-wrap .mus-cover { width: 52px; height: 52px; }
        .mus-play-overlay { display: none; }
        .mus-kanan { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
        .mus-relevan { font-size: 12px; color: var(--muted); margin: 2px 0 8px; }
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

      {!q && chip === "semua" ? (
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
          {q && daftar && tampil.length ? <div className="mus-relevan">Hasil paling relevan untuk "{q}"</div> : null}
          {daftar === null ? <KnotLoader label="Memuat…" full={false} /> : (
            <>
              {pesan ? <div className="mus-kosong">{pesan}</div> : null}
              {tampil.length ? <Daftar lagu={tampil} /> : null}
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}

// Daftar lagu: nomor, sampul, judul, artis (+ jumlah diputar), badge, durasi, suka, putar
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
            <div className="mus-cover-wrap">
              {t.sampul ? <img className="mus-cover" src={t.sampul} alt="" loading="lazy" /> : <div className="mus-cover kosong" />}
              <span className="mus-play-overlay"><Ikon n="play" size={18} /></span>
            </div>
            <div className="mus-meta">
              <b>{t.nama}</b>
              <span>{t.artis}{t.plays ? ` · ${fmtJumlah(t.plays)} diputar` : ""}</span>
            </div>
            <div className="mus-kanan">
              <span className={"mus-badge " + (t.src === "yt" ? "vid" : "aud")}>{t.src === "yt" ? "VIDEO" : "AUDIO"}</span>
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
