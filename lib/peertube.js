// Adapter PeerTube (Sepia Search + instance PeerTube). Hanya memetakan field; tidak mengarang URL.
// Field mengikuti deskripsi di 19E8b. Belum diverifikasi terhadap file JSON asli (belum tersedia di sandbox).

const SEPIA = "https://sepiasearch.org/api/v1/search/videos";

// Di file asli, channel = string (mis. "Main cornic_jean_christophe channel"). Object {displayName} didukung juga.
function channelTeks(c) {
  if (typeof c === "string") return c.trim();
  if (c && typeof c.displayName === "string") return c.displayName.trim();
  return "";
}

// Hasil search -> format lagu Zyra (baris terpisah, badge "PeerTube")
export function petaSearchPeerTube(item) {
  return {
    id: item.uuid,
    judul: item.name || "",
    artis: channelTeks(item.channel),
    cover: item.thumbnailUrl || null,
    durasi: typeof item.duration === "number" ? item.duration : null,
    host: item.host || null,
    url: item.url || null,
    embedUrl: item.embedUrl || null,
    sumber: "PeerTube",
  };
}

// Detail video -> URL pemutaran. Tidak ada audio-only -> audioOnlyUrl = null (tidak dibuat-buat).
export function petaDetailPeerTube(detail) {
  const files = Array.isArray(detail.files) ? detail.files : [];
  const adaAudio = (detail.audioOnlyCount || 0) > 0;
  const audioSaja = adaAudio ? files.find((f) => f.hasAudio && !f.hasVideo) : null;
  const videoAudio = files.filter((f) => f.hasAudio && f.hasVideo && f.fileUrl);
  videoAudio.sort((a, b) => parseInt(b.label, 10) - parseInt(a.label, 10)); // field di file: "label" (mis. "1080p")
  const hls = Array.isArray(detail.streamingPlaylists) && detail.streamingPlaylists[0]
    ? detail.streamingPlaylists[0].playlistUrl || null
    : null;
  return {
    mp4Url: videoAudio[0] ? videoAudio[0].fileUrl : null, // resolusi tertinggi, progresif (native di Chrome)
    hlsUrl: hls,                                          // hanya dipakai kalau hls.js tersedia
    audioOnlyUrl: audioSaja && audioSaja.fileUrl ? audioSaja.fileUrl : null,
  };
}

// Search: null = gagal (CORS / jaringan) -> UI tampilkan "PeerTube: tidak ditemukan", bukan error total
export async function cariPeerTube(query, fetcher = fetch) {
  try {
    // Lewat route server (/api/peertube-search), bukan langsung ke sepiasearch.org dari browser
    const r = await fetcher(`/api/peertube-search?q=${encodeURIComponent(query)}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j.data)) return null;
    return j.data.map(petaSearchPeerTube);
  } catch (e) {
    return null;
  }
}

// Detail: null = gagal -> UI tampilkan "Video PeerTube ini tidak bisa diputar, coba sumber lain"
export async function detailPeerTube(host, uuid, fetcher = fetch) {
  try {
    const r = await fetcher(`https://${host}/api/v1/videos/${uuid}`);
    if (!r.ok) return null;
    return petaDetailPeerTube(await r.json());
  } catch (e) {
    return null;
  }
}

// Hasil search (sudah dipetakan) -> objek track untuk pemutar. URL MP4 diambil saat diputar (detailPeerTube).
export function keTrackPeerTube(p) {
  return {
    key: "p:" + p.id,
    src: "peertube",
    nama: p.judul,
    artis: p.artis,
    sampul: p.cover || "",
    durasi: p.durasi || 0,
    host: p.host,
    uuid: p.id,
    url: p.url,
    audio: null,
    video: null,
    mp4: null,
  };
}
