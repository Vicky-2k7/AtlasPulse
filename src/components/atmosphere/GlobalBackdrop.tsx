import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

/** Route → atmosphere key. Unknown routes and account pages use the base sky. */
export function atmosphereFor(pathname: string): string {
  if (pathname === '/') return 'landing';
  const first = pathname.split('/')[1] ?? '';
  if (first === 'dashboard' || first === 'my-dashboard') return 'dashboard';
  if (first === 'map') return 'map';
  if (['news', 'weather', 'currency', 'earthquakes', 'countries', 'air', 'space'].includes(first)) {
    return first;
  }
  return 'base';
}

/** Deterministic pseudo-random so stars stay still between renders. */
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const SIGNAL_POINTS: Array<[number, number]> = [
  [140, 210],
  [430, 130],
  [760, 240],
  [1080, 150],
  [1270, 280],
  [240, 520],
  [610, 460],
  [930, 540],
  [1190, 620],
  [80, 720],
  [470, 760],
  [820, 700],
];

/**
 * Full-viewport atmospheric environment: deep space, star field, nebula
 * light, Earth limb, orbital arcs, a global connection mesh, contour lines
 * and a faint coordinate grid. Purely decorative and hidden in light theme.
 */
export function GlobalBackdrop({ atmosphere }: { atmosphere?: string }) {
  const location = useLocation();
  const variant = atmosphere ?? atmosphereFor(location.pathname);

  const stars = useMemo(() => {
    const random = seeded(20261216);
    return Array.from({ length: 150 }, (_, index) => {
      const size = random() < 0.86 ? 0.7 + random() * 0.7 : 1.4 + random() * 0.9;
      return {
        id: index,
        x: random() * 1440,
        y: random() * 900,
        r: Number(size.toFixed(2)),
        o: Number((0.18 + random() * 0.62).toFixed(2)),
      };
    });
  }, []);

  return (
    <div className="ap-backdrop" data-atmosphere={variant} aria-hidden="true">
      <div className="ap-layer-nebula" />
      <div className="ap-layer-grid" />

      <svg className="ap-layer-svg ap-layer-stars" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        {stars.map((star) => (
          <circle key={star.id} cx={star.x} cy={star.y} r={star.r} fill="#cfeaff" opacity={star.o} />
        ))}
        <g stroke="#bfe6ff" strokeOpacity="0.55" strokeWidth="0.8">
          <path d="M312 118v10M307 123h10" />
          <path d="M1010 96v12M1004 102h12" />
          <path d="M1290 402v10M1285 407h10" />
          <path d="M168 422v9M164 426h9" />
        </g>
      </svg>

      {/* Faint geographical contour lines */}
      <svg className="ap-layer-svg ap-layer-contours ap-layer-motif" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="rgb(110 205 250)" strokeOpacity="0.11" strokeWidth="1">
          <path d="M-60 640C120 560 220 610 340 570s170-40 260 10 190 70 310 20 220-90 360-40 200 90 330 50" />
          <path d="M-40 700C150 620 250 668 372 630s180-40 270 8 186 62 304 18 214-84 352-40 206 80 330 46" />
          <path d="M-80 780C120 700 240 748 380 706s200-30 290 16 200 56 316 12 206-70 340-30 210 70 330 40" />
          <path d="M980 150c70-36 160-26 214 16s40 112-24 142-150 8-196-38-24-86 6-120z" />
          <path d="M1012 168c50-26 112-18 150 12s28 80-18 100-104 6-138-26-16-62 6-86z" />
          <path d="M1046 188c30-16 66-10 90 8s16 48-12 60-62 4-82-16-10-38 4-52z" />
          <path d="M120 140c60-40 150-30 200 18s20 126-46 160-150 10-192-44-22-100 38-134z" />
          <path d="M156 164c42-28 100-20 134 12s14 84-30 106-100 8-128-28-16-64 24-90z" />
          <path d="M100 470c80-46 190-34 250 20s20 140-60 176-190 12-240-48-30-106 50-148z" />
          <path d="M136 494c56-32 132-24 174 14s14 96-42 122-132 8-168-34-20-70 36-102z" />
          <path d="M780 760c90-50 220-40 290 20s30 150-60 190-220 16-280-48-40-114 50-162z" />
        </g>
      </svg>

      {/* Orbital paths and satellites */}
      <svg className="ap-layer-svg ap-layer-orbits ap-layer-motif" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ap-orbit-stroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5cdcff" stopOpacity="0.32" />
            <stop offset="0.5" stopColor="#5cdcff" stopOpacity="0.06" />
            <stop offset="1" stopColor="#8ea8ff" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#ap-orbit-stroke)" strokeWidth="1">
          <ellipse cx="720" cy="520" rx="620" ry="230" transform="rotate(-16 720 520)" />
          <ellipse cx="720" cy="520" rx="770" ry="300" transform="rotate(12 720 520)" />
          <ellipse cx="720" cy="520" rx="480" ry="170" transform="rotate(-34 720 520)" />
        </g>
        <g fill="none" stroke="#7fe6ff" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.7">
          <ellipse className="ap-orbit-dash" cx="720" cy="520" rx="620" ry="230" transform="rotate(-16 720 520)" pathLength="240" />
          <ellipse className="ap-orbit-dash-slow" cx="720" cy="520" rx="770" ry="300" transform="rotate(12 720 520)" pathLength="206" />
        </g>
        <g fill="#9ceeff">
          <circle cx="198" cy="352" r="2.4" opacity="0.85" />
          <circle cx="1288" cy="262" r="2" opacity="0.7" />
        </g>
      </svg>

      {/* Global connection network */}
      <svg className="ap-layer-svg ap-layer-network ap-layer-motif" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="rgb(110 220 250)" strokeOpacity="0.14" strokeWidth="1">
          {SIGNAL_POINTS.map(([x, y], index) => {
            const next = SIGNAL_POINTS[(index + 3) % SIGNAL_POINTS.length];
            if (!next) return null;
            const [x2, y2] = next;
            const midX = (x + x2) / 2;
            const midY = (y + y2) / 2 - 70;
            return <path key={`${x}-${y}`} d={`M${x} ${y}Q${midX} ${midY} ${x2} ${y2}`} />;
          })}
          <path d="M140 210Q540 30 1080 150" />
          <path d="M430 130Q800 110 1270 280" />
          <path d="M240 520Q650 850 1190 620" />
        </g>
        <g fill="#8fe6ff">
          {SIGNAL_POINTS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" opacity="0.5" />
          ))}
        </g>
      </svg>

      {/* Seismic trace motif, strongest on the Earthquakes route */}
      <svg className="ap-layer-svg ap-layer-seismic ap-layer-motif" viewBox="0 0 1440 900" preserveAspectRatio="none">
        <path
          className="ap-seismic-line"
          d="M0 760H240l18-6 14 12 16-34 18 58 16-70 18 44 14-18 20 10H720l20-8 14 14 18-46 16 72 18-88 16 54 18-22 16 10H1440"
          fill="none"
          stroke="#ff9a5c"
          strokeOpacity="0.22"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>

      <div className="ap-layer-earth ap-layer-motif" />
    </div>
  );
}
