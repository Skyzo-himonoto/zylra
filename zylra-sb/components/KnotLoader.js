"use client";
// Simpul tiga pita yang berputar dan menyambung. Dipakai untuk loading dan transisi.
export default function KnotLoader({ label = "Menyiapkan…", full = true }) {
  return (
    <div className={full ? "knot-wrap knot-full" : "knot-wrap"} role="status" aria-live="polite">
      <svg className="knot" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="kg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#e8c58a" />
            <stop offset="0.5" stop-color="#2f6f86" />
            <stop offset="1" stop-color="#0c2c40" />
          </linearGradient>
        </defs>
        <g className="knot-spin">
          <ellipse className="rib rib1" cx="100" cy="100" rx="78" ry="34" transform="rotate(0 100 100)" />
          <ellipse className="rib rib2" cx="100" cy="100" rx="78" ry="34" transform="rotate(60 100 100)" />
          <ellipse className="rib rib3" cx="100" cy="100" rx="78" ry="34" transform="rotate(120 100 100)" />
        </g>
      </svg>
      {label ? <div className="knot-label">{label}</div> : null}
    </div>
  );
}
