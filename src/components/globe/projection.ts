/**
 * Orthographic projection helpers for the dashboard globe.
 * Latitude and longitude are always decimal degrees in the order
 * (latitude, longitude). Longitude rotation uses a wrapped shortest path so
 * markers never jump across the antimeridian.
 */
export const RAD = Math.PI / 180;

export interface Projected {
  x: number;
  y: number;
  z: number;
}

export function project(
  lat: number,
  lon: number,
  cx: number,
  cy: number,
  radius: number,
  lon0: number,
  lat0: number,
): Projected {
  const phi = lat * RAD;
  const dlambda = (lon - lon0) * RAD;
  const phi0 = lat0 * RAD;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const cosD = Math.cos(dlambda);
  const sinD = Math.sin(dlambda);
  const cosPhi0 = Math.cos(phi0);
  const sinPhi0 = Math.sin(phi0);
  return {
    x: cx + cosPhi * sinD * radius,
    y: cy - (cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosD) * radius,
    z: sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosD,
  };
}

export function wrapLon(value: number): number {
  let lon = value;
  while (lon > 180) lon -= 360;
  while (lon < -180) lon += 360;
  return lon;
}

export function shortestDelta(from: number, to: number): number {
  return wrapLon(to - from);
}
