/**
 * Simplified continent outlines, in [longitude, latitude] degrees.
 * They exist only to build the dot-matrix texture of the dashboard globe.
 * The globe is a schematic Earth, not a survey-grade basemap.
 */
type Ring = ReadonlyArray<readonly [number, number]>;

const LAND: ReadonlyArray<Ring> = [
  // North America
  [
    [-168, 66], [-160, 71], [-140, 70], [-125, 70], [-110, 68], [-95, 68], [-85, 70], [-75, 73],
    [-62, 70], [-55, 52], [-65, 47], [-70, 42], [-75, 35], [-81, 25], [-83, 30], [-89, 29],
    [-97, 26], [-97, 20], [-88, 21], [-88, 16], [-83, 10], [-78, 8], [-84, 9], [-92, 15],
    [-105, 20], [-110, 24], [-115, 30], [-124, 40], [-125, 49], [-135, 58], [-150, 60],
    [-162, 58], [-165, 62],
  ],
  // Greenland
  [
    [-45, 83], [-20, 82], [-18, 70], [-25, 65], [-43, 60], [-55, 65], [-60, 75], [-55, 82],
  ],
  // South America
  [
    [-81, 12], [-70, 12], [-60, 10], [-50, 2], [-35, -5], [-38, -12], [-48, -25], [-58, -38],
    [-65, -55], [-72, -52], [-74, -40], [-71, -18], [-80, -5], [-81, 6],
  ],
  // Africa
  [
    [-17, 21], [-10, 35], [0, 37], [10, 37], [11, 33], [25, 32], [33, 31], [35, 24], [43, 12],
    [51, 11], [42, -2], [40, -15], [35, -25], [26, -34], [18, -35], [12, -18], [9, -1], [9, 4],
    [-8, 5], [-16, 12],
  ],
  // Madagascar
  [[43, -12], [50, -15], [48, -25], [44, -25]],
  // Eurasia
  [
    [-9, 37], [-9, 43], [-2, 48], [4, 52], [8, 57], [5, 60], [12, 68], [28, 71], [40, 68],
    [60, 70], [75, 73], [100, 77], [115, 74], [140, 72], [160, 70], [175, 67], [170, 60],
    [160, 58], [155, 52], [140, 48], [135, 42], [128, 38], [122, 30], [110, 20], [105, 10],
    [100, 5], [95, 15], [90, 22], [80, 10], [72, 20], [60, 25], [56, 26], [48, 30], [44, 38],
    [36, 36], [28, 40], [24, 38], [15, 40], [12, 45], [3, 43],
  ],
  // British Isles
  [[-6, 50], [-4, 58], [-1, 55], [0, 51], [-5, 50]],
  // Japan
  [[130, 31], [141, 36], [145, 44], [141, 45], [136, 37], [132, 34]],
  // Indonesia
  [[95, 5], [105, -6], [115, -8], [130, -5], [140, -3], [140, -8], [120, -10], [105, -8]],
  // Philippines
  [[120, 6], [126, 7], [126, 18], [120, 18]],
  // New Guinea
  [[131, -1], [150, -5], [147, -9], [135, -4]],
  // Australia
  [
    [113, -22], [114, -34], [118, -35], [129, -32], [137, -35], [146, -39], [150, -37],
    [151.5, -34], [153, -28], [146, -19], [142, -11], [135, -12], [130, -11], [125, -14], [122, -17],
  ],
  // New Zealand
  [[166, -46], [170, -44], [178, -38], [175, -36], [173, -41], [168, -46]],
  // Antarctica
  [
    [-180, -70], [-160, -75], [-120, -73], [-90, -72], [-60, -64], [-30, -70], [0, -70],
    [30, -68], [60, -67], [90, -66], [120, -66], [150, -72], [180, -70], [180, -90], [-180, -90],
  ],
];

interface Bounds {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

const BOUNDS: Bounds[] = LAND.map((ring) => {
  let minLon = 180;
  let maxLon = -180;
  let minLat = 90;
  let maxLat = -90;
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return { minLon, maxLon, minLat, maxLat };
});

function insideRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (!a || !b) continue;
    const [xi, yi] = a;
    const [xj, yj] = b;
    const crosses = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function isLand(lon: number, lat: number): boolean {
  for (let index = 0; index < LAND.length; index += 1) {
    const ring = LAND[index];
    const bounds = BOUNDS[index];
    if (!ring || !bounds) continue;
    if (lon < bounds.minLon || lon > bounds.maxLon || lat < bounds.minLat || lat > bounds.maxLat) continue;
    if (insideRing(lon, lat, ring)) return true;
  }
  return false;
}

export interface LandDot {
  lat: number;
  lon: number;
}

const STEP = 1.7;

/** Builds the uniform spherical dot grid once, at module load. */
function buildLandDots(): LandDot[] {
  const dots: LandDot[] = [];
  for (let lat = -82; lat <= 84; lat += STEP) {
    const cos = Math.max(0.16, Math.cos((lat * Math.PI) / 180));
    const lonStep = STEP / cos;
    for (let lon = -180; lon < 180; lon += lonStep) {
      if (isLand(lon, lat)) dots.push({ lat, lon });
    }
  }
  return dots;
}

export const LAND_DOTS: readonly LandDot[] = buildLandDots();
