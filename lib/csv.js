// Ekspor CSV dari browser. Diberi BOM supaya Excel membaca huruf Indonesia dengan benar.
function escapeCell(v) {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function unduhCSV(namaFile, header, baris) {
  const isi = [header, ...baris].map((r) => r.map(escapeCell).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + isi], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
