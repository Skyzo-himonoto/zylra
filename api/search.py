# Pencarian lagu Zylra lewat YouTube Data API resmi.
# Hanya mengembalikan metadata video (id, judul, artis, cover, durasi).
# Tidak ada link stream. Pemutaran tetap lewat iframe YouTube resmi.
import json
import math
import os
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler

API = "https://www.googleapis.com/youtube/v3"
CACHE = {}          # kata kunci -> (waktu, hasil); hanya hasil pencarian, bukan link stream
CACHE_DETIK = 600   # 10 menit
PENALTI = ["remix", "cover", "karaoke", "sped up", "slowed", "live", "reaction"]
KUOTA_HABIS = ("quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded")


class Gagal(Exception):
    def __init__(self, status, kode, pesan):
        super().__init__(pesan)
        self.status, self.kode, self.pesan = status, kode, pesan


def norm(s):
    s = unicodedata.normalize("NFD", s or "")
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"[^a-z0-9]+", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def ada_kata(teks, kata):
    # Cocokkan kata utuh, bukan potongan (supaya "live" tidak kena "delivery")
    return f" {kata} " in f" {teks} "


def inti_judul(judul):
    # "Numb (Official Music Video)" -> "numb"; "Numb - Linkin Park" -> "numb"
    t = re.sub(r"\([^)]*\)|\[[^\]]*\]", "", judul or "")
    return norm(t.split(" - ")[0])


def iso_ke_detik(d):
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", d or "")
    if not m:
        return 0
    h, mn, s = (int(x) if x else 0 for x in m.groups())
    return h * 3600 + mn * 60 + s


def kena_penalti(v, q):
    nj, nq = norm(v["judul"]), norm(q)
    return any(ada_kata(nj, w) and not ada_kata(nq, w) for w in PENALTI)


def skor(v, q):
    nq, nj, nc = norm(q), norm(v["judul"]), norm(v["channel"])
    toks = [t for t in nq.split() if t]
    if not toks:
        return 0
    s = 0
    if inti_judul(v["judul"]) == nq:
        s += 100                       # judul persis sama
    elif nj.startswith(nq):
        s += 50                        # judul diawali query
    if ada_kata(nc, "official") or ada_kata(nc, "vevo") or nc.endswith("topic"):
        s += 40                        # channel resmi / VEVO / channel audio artis
    if ada_kata(nj, "official video") or ada_kata(nj, "official audio"):
        s += 30
    if any(len(t) >= 3 and ada_kata(nc, t) for t in toks):
        s += 20                        # nama artis cocok dengan query
    if kena_penalti(v, q):
        s -= 100                       # remix / cover / live dst.
    s += min(15, math.log10(v["views"] + 1) * 2)  # views: penambah kecil saja
    return s


def ambil(url):
    try:
        with urllib.request.urlopen(url, timeout=8) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        try:
            info = json.loads(e.read().decode("utf-8")).get("error", {})
        except Exception:
            info = {}
        alasan = ""
        for x in info.get("errors", []):
            alasan = x.get("reason", alasan)
        if alasan in KUOTA_HABIS:
            raise Gagal(429, "quota", "Kuota YouTube hari ini habis, coba lagi besok")
        if alasan in ("keyInvalid", "keyExpired", "badRequest") or e.code in (400, 401):
            raise Gagal(500, "key", "API key YouTube tidak valid")
        raise Gagal(502, "gagal", "Pencarian video gagal, coba lagi")
    except Exception:
        raise Gagal(502, "gagal", "Pencarian video gagal, coba lagi")


def cari(q):
    kunci = q.lower()
    simpan = CACHE.get(kunci)
    if simpan and time.time() - simpan[0] < CACHE_DETIK:
        return simpan[1]

    key = os.environ.get("YOUTUBE_API_KEY")
    if not key:
        raise Gagal(500, "config", "YOUTUBE_API_KEY belum diatur di server")

    cari_url = f"{API}/search?" + urllib.parse.urlencode({
        "part": "snippet", "type": "video", "videoCategoryId": "10",
        "maxResults": "20", "q": q, "key": key,
    })
    ids = [it["id"]["videoId"] for it in ambil(cari_url).get("items", []) if it.get("id", {}).get("videoId")]
    if not ids:
        CACHE[kunci] = (time.time(), [])
        return []

    detail_url = f"{API}/videos?" + urllib.parse.urlencode({
        "part": "snippet,contentDetails,statistics", "id": ",".join(ids), "key": key,
    })
    kandidat = []
    for it in ambil(detail_url).get("items", []):
        sn = it.get("snippet", {})
        th = sn.get("thumbnails", {})
        cover = ""
        for k in ("maxres", "standard", "high", "medium", "default"):
            if th.get(k):
                cover = th[k].get("url", "")
                break
        durasi = iso_ke_detik(it.get("contentDetails", {}).get("duration"))
        if durasi and durasi < 40:
            continue                   # buang shorts / cuplikan pendek
        kandidat.append({
            "videoId": it.get("id"),
            "title": sn.get("title", ""),
            "artist": sn.get("channelTitle", ""),
            "cover": cover,
            "duration": durasi,
            "judul": sn.get("title", ""),
            "channel": sn.get("channelTitle", ""),
            "views": int(it.get("statistics", {}).get("viewCount", 0) or 0),
        })

    berskor = [(skor(v, q), v) for v in kandidat]
    berskor.sort(key=lambda p: p[0], reverse=True)
    # Versi remix/cover dibuang kalau hasil lain sudah cukup banyak
    bersih = [p for p in berskor if not kena_penalti(p[1], q)]
    if len(bersih) >= 5:
        berskor = bersih
    hasil = [{k: v[k] for k in ("videoId", "title", "artist", "cover", "duration")} for _, v in berskor[:20]]
    CACHE[kunci] = (time.time(), hasil)
    return hasil


class handler(BaseHTTPRequestHandler):
    def _kirim(self, status, isi, cache=False):
        data = json.dumps(isi, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "public, s-maxage=600" if cache else "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        q = (qs.get("q", [""])[0] or "").strip()[:80]
        if not q:
            return self._kirim(400, {"error": "kosong", "message": "Kata pencarian kosong"})
        try:
            self._kirim(200, cari(q), cache=True)
        except Gagal as g:
            self._kirim(g.status, {"error": g.kode, "message": g.pesan})
        except Exception:
            self._kirim(500, {"error": "server", "message": "Terjadi kesalahan di server"})
