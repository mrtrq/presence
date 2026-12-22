/**
 * The night sky behind Space mode: a fixed square layer oversized to 150vmax
 * so it can rotate smoothly around a celestial pole without corners ever
 * exposing the viewport edges. Seeded PRNG keeps SSR and client HTML identical.
 * Stays hidden until <html data-theme="space">.
 */

function seeded(seed: number) {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

const r = seeded(42);
const coord = (n: number) => Number((n * 1000).toFixed(1));

const dots = Array.from({ length: 110 }, () => ({
  x: coord(r()),
  y: coord(r()),
  r: r() < 0.16 ? 1.8 : r() < 0.45 ? 1.25 : 0.85,
  twinkle: r() < 0.3,
  delay: (r() * 4.5).toFixed(2),
}));

const sparkles = Array.from({ length: 11 }, () => ({
  x: coord(0.08 + r() * 0.84),
  y: coord(0.08 + r() * 0.84),
  size: Math.round(9 + r() * 8),
  delay: (r() * 4.5).toFixed(2),
}));

export function Starfield() {
  return (
    <div className="stars" aria-hidden="true">
      <svg
        className="stars-sky"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
      >
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={d.r}
            className={d.twinkle ? "tw" : undefined}
            style={d.twinkle ? { animationDelay: `${d.delay}s` } : undefined}
          />
        ))}
        {sparkles.map((s, i) => (
          <svg
            key={i}
            x={s.x}
            y={s.y}
            width={s.size}
            height={s.size}
            viewBox="0 0 48 48"
            overflow="visible"
            className="tw"
            style={{ animationDelay: `${s.delay}s` }}
          >
            <path
              d="M24 5c2 9 4 13 8 15 4 2 9 3 13 5-8 3-12 5-14 9-2 4-3 8-5 13-2-8-4-12-8-14-4-2-9-3-13-6 8-2 12-4 14-8 2-4 3-8 5-14z"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </svg>
        ))}
      </svg>
    </div>
  );
}
