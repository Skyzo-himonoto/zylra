// Logo simpul (tiga pita) sebagai tanda merek. Ukuran diatur lewat prop size.
export default function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="logoG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8c58a" />
          <stop offset="0.5" stopColor="#2f6f86" />
          <stop offset="1" stopColor="#0c2c40" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#logoG)" strokeWidth="9" strokeLinecap="round">
        <ellipse cx="100" cy="100" rx="78" ry="34" />
        <ellipse cx="100" cy="100" rx="78" ry="34" transform="rotate(60 100 100)" />
        <ellipse cx="100" cy="100" rx="78" ry="34" transform="rotate(120 100 100)" />
      </g>
    </svg>
  );
}
