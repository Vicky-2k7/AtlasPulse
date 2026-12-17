import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import type { EarthquakeEvent } from '@/features/data/providers';
import type { SavedLocation } from '@/features/saved/useSavedLocations';
import { cn } from '@/lib/cn';
import { LAND_DOTS } from '@/components/globe/landDots';
import { project, shortestDelta, wrapLon } from '@/components/globe/projection';

const TAU = Math.PI * 2;

function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const media = window.matchMedia?.(query);
    const onChange = () => setReduced(Boolean(media?.matches));
    media?.addEventListener('change', onChange);
    const observer = new MutationObserver(() => {
      if (document.documentElement.dataset['reducedData'] === 'true') setReduced(true);
      else setReduced(Boolean(media?.matches));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduced-data'] });
    return () => {
      media?.removeEventListener('change', onChange);
      observer.disconnect();
    };
  }, []);

  return reduced;
}

interface HitMarker {
  kind: 'quake' | 'place';
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface OrbitGlobeProps {
  places: readonly SavedLocation[];
  events: readonly EarthquakeEvent[];
  selectedEventId: string | null;
  onSelectEvent: (event: EarthquakeEvent | null) => void;
  selectedPlaceId?: string | null;
  onSelectPlace?: (place: SavedLocation) => void;
  className?: string;
}

/**
 * Interactive orthographic Earth rendered on a 2D canvas.
 * It plots real saved places and live USGS events only; there is no
 * synthetic geography in the marker layer. Drag or use arrow keys to rotate,
 * select a marker to inspect it, and zoom with the on-globe controls.
 */
export function OrbitGlobe({
  places,
  events,
  selectedEventId,
  onSelectEvent,
  selectedPlaceId = null,
  onSelectPlace,
  className,
}: OrbitGlobeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [spinRequested, setSpinRequested] = useState(true);
  const spinning = spinRequested && !reduced;
  const [ready, setReady] = useState(false);

  const viewRef = useRef({
    lon: 12,
    lat: 18,
    zoom: 1,
    targetZoom: 1,
    lon0: 12,
    lat0: 18,
    flight: null as { lon: number; lat: number } | null,
    dragging: false,
    dirty: true,
    width: 0,
    height: 0,
    dpr: 1,
    markers: [] as HitMarker[],
    pointerDown: null as { x: number; y: number; lon: number; lat: number; moved: boolean } | null,
  });
  const dataRef = useRef({ places, events, selectedEventId, selectedPlaceId });
  const spinRef = useRef(spinning);
  const reducedRef = useRef(reduced);

  useEffect(() => {
    dataRef.current = { places, events, selectedEventId, selectedPlaceId };
    viewRef.current.dirty = true;
  }, [places, events, selectedEventId, selectedPlaceId]);

  useEffect(() => {
    spinRef.current = spinning;
  }, [spinning]);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  const onSelectEventRef = useRef(onSelectEvent);
  const onSelectPlaceRef = useRef(onSelectPlace);
  useEffect(() => {
    onSelectEventRef.current = onSelectEvent;
    onSelectPlaceRef.current = onSelectPlace;
  }, [onSelectEvent, onSelectPlace]);

  const selectedEvent = useMemo(
    () => events.find((event) => event.id === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  // Fly the globe to the selected event so its epicentre is centred.
  useEffect(() => {
    if (!selectedEvent) return;
    viewRef.current.flight = { lon: selectedEvent.longitude, lat: Math.max(-55, Math.min(65, selectedEvent.latitude)) };
    viewRef.current.dirty = true;
  }, [selectedEvent]);

  const selectedPlace = useMemo(
    () =>
      places.find(
        (place) => place.id === selectedPlaceId && place.latitude !== null && place.longitude !== null,
      ) ?? null,
    [places, selectedPlaceId],
  );

  // Centre the selected saved place. This runs on first load and whenever the
  // user selects another place, so the marker is never left at the limb.
  useEffect(() => {
    if (!selectedPlace || selectedPlace.latitude === null || selectedPlace.longitude === null) return;
    viewRef.current.flight = {
      lon: selectedPlace.longitude,
      lat: Math.max(-55, Math.min(65, selectedPlace.latitude)),
    };
    viewRef.current.dirty = true;
  }, [selectedPlace]);

  const draw = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const view = viewRef.current;
    const { width: w, height: h, dpr } = view;
    if (w < 10 || h < 10) return;
    const { places: currentPlaces, events: currentEvents, selectedEventId: activeEvent, selectedPlaceId: activePlace } = dataRef.current;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.39 * view.zoom;
    if (radius < 20) return;
    const lon0 = view.lon;
    const lat0 = view.lat;
    const animate = !reducedRef.current;

    // Outer atmospheric halo.
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.86, cx, cy, radius * 1.32);
    halo.addColorStop(0, 'rgba(64, 196, 255, 0.22)');
    halo.addColorStop(0.32, 'rgba(48, 150, 255, 0.12)');
    halo.addColorStop(1, 'rgba(20, 80, 200, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.32, 0, TAU);
    ctx.fill();

    // Ocean sphere.
    const ocean = ctx.createRadialGradient(cx - radius * 0.38, cy - radius * 0.42, radius * 0.08, cx, cy, radius * 1.12);
    ocean.addColorStop(0, '#1d669c');
    ocean.addColorStop(0.34, '#0d3a66');
    ocean.addColorStop(0.7, '#061d3a');
    ocean.addColorStop(1, '#020a16');
    ctx.fillStyle = ocean;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 0.5, 0, TAU);
    ctx.clip();

    // Graticule.
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(120, 214, 255, 0.09)';
    const drawParallel = (lat: number) => {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 4) {
        const p = project(lat, lon, cx, cy, radius, lon0, lat0);
        if (p.z > 0.015) {
          if (started) ctx.lineTo(p.x, p.y);
          else {
            ctx.moveTo(p.x, p.y);
            started = true;
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    };
    for (let lat = -60; lat <= 60; lat += 30) drawParallel(lat);
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let started = false;
      for (let lat = -88; lat <= 88; lat += 4) {
        const p = project(lat, lon, cx, cy, radius, lon0, lat0);
        if (p.z > 0.015) {
          if (started) ctx.lineTo(p.x, p.y);
          else {
            ctx.moveTo(p.x, p.y);
            started = true;
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    // Land dot matrix: three brightness bands by depth for a lit-sphere feel.
    const near: number[] = [];
    const mid: number[] = [];
    const far: number[] = [];
    for (const dot of LAND_DOTS) {
      const p = project(dot.lat, dot.lon, cx, cy, radius, lon0, lat0);
      if (p.z <= 0.02) continue;
      if (p.x < -4 || p.x > w + 4 || p.y < -4 || p.y > h + 4) continue;
      if (p.z > 0.6) near.push(p.x, p.y);
      else if (p.z > 0.26) mid.push(p.x, p.y);
      else far.push(p.x, p.y);
    }
    const dotSize = Math.max(1.25, radius / 190);
    const paint = (coords: number[], color: string) => {
      ctx.fillStyle = color;
      for (let i = 0; i < coords.length; i += 2) {
        ctx.fillRect(coords[i] ?? 0, coords[i + 1] ?? 0, dotSize, dotSize);
      }
    };
    paint(far, 'rgba(64, 160, 214, 0.5)');
    paint(mid, 'rgba(92, 198, 240, 0.72)');
    paint(near, 'rgba(148, 234, 255, 0.92)');

    // Day/night shading toward the lower-right limb.
    const shade = ctx.createRadialGradient(cx - radius * 0.45, cy - radius * 0.5, radius * 0.15, cx, cy, radius * 1.25);
    shade.addColorStop(0, 'rgba(150, 226, 255, 0.1)');
    shade.addColorStop(0.45, 'rgba(0, 12, 28, 0)');
    shade.addColorStop(0.82, 'rgba(1, 7, 18, 0.42)');
    shade.addColorStop(1, 'rgba(0, 4, 12, 0.78)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();

    // Luminous rim.
    ctx.save();
    ctx.shadowColor = 'rgba(86, 220, 255, 0.8)';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = 'rgba(130, 228, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Markers.
    const markers: HitMarker[] = [];
    const pulse = animate ? (Math.sin(time / 420) + 1) / 2 : 0.5;

    for (const place of currentPlaces) {
      if (place.latitude === null || place.longitude === null) continue;
      const p = project(place.latitude, place.longitude, cx, cy, radius, lon0, lat0);
      if (p.z <= 0.04) continue;
      markers.push({ kind: 'place', id: place.id, x: p.x, y: p.y, z: p.z });
      const active = place.id === activePlace;
      const size = active ? 5 : 3.4;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = active ? '#b8f6ff' : '#38d6f0';
      ctx.shadowColor = 'rgba(56, 214, 240, 0.9)';
      ctx.shadowBlur = active ? 14 : 8;
      ctx.fillRect(-size, -size, size * 2, size * 2);
      ctx.restore();
      if (active) {
        ctx.strokeStyle = `rgba(140, 236, 255, ${0.35 + pulse * 0.45})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12 + pulse * 8, 0, TAU);
        ctx.stroke();
      }
    }

    for (const event of currentEvents) {
      const p = project(event.latitude, event.longitude, cx, cy, radius, lon0, lat0);
      if (p.z <= 0.04) continue;
      markers.push({ kind: 'quake', id: event.id, x: p.x, y: p.y, z: p.z });
      const active = event.id === activeEvent;
      const r = Math.max(2.6, Math.min(9, 2 + (event.magnitude - 2.5) * 1.35));
      if (active) {
        ctx.strokeStyle = `rgba(255, 190, 110, ${0.85 - pulse * 0.55})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5 + pulse * 12, 0, TAU);
        ctx.stroke();
      }
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.6);
      glow.addColorStop(0, active ? 'rgba(255, 206, 128, 0.55)' : 'rgba(255, 160, 80, 0.4)');
      glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = active ? '#ffe2a8' : '#ffad5c';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff6e6';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, r * 0.36), 0, TAU);
      ctx.fill();
    }
    view.markers = markers;

    // Labels for the active signal.
    const label = (x: number, y: number, title: string, subtitle: string, tone: string) => {
      const titleText = title.length > 34 ? `${title.slice(0, 33)}…` : title;
      ctx.font = '600 11px "Inter Variable", system-ui, sans-serif';
      const titleWidth = ctx.measureText(titleText).width;
      ctx.font = '500 9.5px "JetBrains Mono Variable", ui-monospace, monospace';
      const subWidth = ctx.measureText(subtitle).width;
      const boxW = Math.min(Math.max(titleWidth, subWidth) + 20, 250);
      const boxH = 40;
      // Place the label beside the marker, never on top of it or its land.
      const sideGap = 14;
      let boxX = x + sideGap;
      if (boxX + boxW > w - 8) boxX = x - boxW - sideGap;
      boxX = Math.min(Math.max(8, boxX), Math.max(8, w - boxW - 8));
      const boxY = Math.min(Math.max(8, y - boxH - sideGap), Math.max(8, h - boxH - 8));
      ctx.save();
      ctx.fillStyle = 'rgba(4, 14, 28, 0.9)';
      ctx.strokeStyle = tone;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eaf5ff';
      ctx.font = '600 11px "Inter Variable", system-ui, sans-serif';
      ctx.fillText(titleText, boxX + 10, boxY + 16, boxW - 20);
      ctx.fillStyle = tone;
      ctx.font = '500 9.5px "JetBrains Mono Variable", ui-monospace, monospace';
      ctx.fillText(subtitle, boxX + 10, boxY + 30, boxW - 20);
      ctx.restore();
    };

    const activeQuake = selectedEvent;
    if (activeQuake) {
      const marker = markers.find((item) => item.kind === 'quake' && item.id === activeQuake.id);
      if (marker) {
        label(
          marker.x,
          marker.y,
          activeQuake.place,
          `M ${activeQuake.magnitude.toFixed(1)} · ${activeQuake.depthKm.toFixed(0)} km deep`,
          '#ffc27a',
        );
      }
    }
    const activePlaceMarker = markers.find((item) => item.kind === 'place' && item.id === activePlace);
    if (activePlaceMarker && !activeQuake) {
      const place = currentPlaces.find((item) => item.id === activePlace);
      if (place && place.latitude !== null && place.longitude !== null) {
        label(
          activePlaceMarker.x,
          activePlaceMarker.y,
          place.label,
          `${place.latitude.toFixed(2)}°, ${place.longitude.toFixed(2)}°`,
          '#7fe6ff',
        );
      }
    }
  }, [selectedEvent]);

  // Size tracking and render loop.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      viewRef.current.width = width;
      viewRef.current.height = height;
      viewRef.current.dpr = dpr;
      viewRef.current.dirty = true;
      setReady(width > 40 && height > 40);
    };

    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(wrap);
    window.addEventListener('resize', resize);

    let frame = 0;
    const loop = (time: number) => {
      const view = viewRef.current;
      if (!reducedRef.current) {
        let changed = false;
        if (spinRef.current && !view.dragging && !view.flight && !dataRef.current.selectedEventId) {
          view.lon = wrapLon(view.lon + 0.05);
          changed = true;
        }
        if (view.flight) {
          const dLon = shortestDelta(view.lon, view.flight.lon);
          const dLat = view.flight.lat - view.lat;
          if (Math.abs(dLon) < 0.15 && Math.abs(dLat) < 0.15) {
            view.lon = view.flight.lon;
            view.lat = view.flight.lat;
            view.flight = null;
          } else {
            view.lon = wrapLon(view.lon + dLon * 0.09);
            view.lat += dLat * 0.09;
          }
          changed = true;
        }
        const dz = view.targetZoom - view.zoom;
        if (Math.abs(dz) > 0.001) {
          view.zoom += dz * 0.14;
          changed = true;
        } else if (view.zoom !== view.targetZoom) {
          view.zoom = view.targetZoom;
          changed = true;
        }
        if (changed || dataRef.current.selectedEventId) view.dirty = true;
      }
      if (view.dirty) {
        view.dirty = false;
        draw(time);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [draw]);

  // Redraw when data or selection changes.
  useEffect(() => {
    viewRef.current.dirty = true;
  }, [places, events, selectedEventId, selectedPlaceId]);

  const markDirty = () => {
    viewRef.current.dirty = true;
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (view.width === 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    view.pointerDown = { x: event.clientX, y: event.clientY, lon: view.lon, lat: view.lat, moved: false };
    view.dragging = true;
    view.flight = null;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    const down = view.pointerDown;
    if (!down) return;
    const dx = event.clientX - down.x;
    const dy = event.clientY - down.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) down.moved = true;
    if (!down.moved) return;
    view.lon = wrapLon(down.lon - dx * 0.32);
    view.lat = Math.max(-68, Math.min(68, down.lat + dy * 0.28));
    markDirty();
  };

  const finishPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    const down = view.pointerDown;
    view.dragging = false;
    view.pointerDown = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    if (!down || down.moved) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let best: HitMarker | null = null;
    let bestDistance = 18;
    for (const marker of view.markers) {
      const distance = Math.hypot(marker.x - x, marker.y - y);
      if (distance < bestDistance && marker.z > 0.04) {
        best = marker;
        bestDistance = distance;
      }
    }
    if (!best) return;
    if (best.kind === 'quake') {
      const quake = dataRef.current.events.find((item) => item.id === best?.id) ?? null;
      onSelectEventRef.current(quake && quake.id === dataRef.current.selectedEventId ? null : quake);
    } else {
      const place = dataRef.current.places.find((item) => item.id === best?.id) ?? null;
      if (place) onSelectPlaceRef.current?.(place);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (event.key === 'ArrowLeft') view.lon = wrapLon(view.lon - 8);
    else if (event.key === 'ArrowRight') view.lon = wrapLon(view.lon + 8);
    else if (event.key === 'ArrowUp') view.lat = Math.min(68, view.lat + 6);
    else if (event.key === 'ArrowDown') view.lat = Math.max(-68, view.lat - 6);
    else if (event.key === 'Home') {
      view.lon = 12;
      view.lat = 18;
      view.flight = null;
    } else return;
    event.preventDefault();
    view.flight = null;
    markDirty();
  };

  const resetView = () => {
    const view = viewRef.current;
    view.flight = { lon: 12, lat: 18 };
    view.targetZoom = 1;
    view.dirty = true;
  };

  const zoom = (delta: number) => {
    const view = viewRef.current;
    view.targetZoom = Math.max(0.8, Math.min(1.45, view.targetZoom + delta));
    view.dirty = true;
  };

  return (
    <div
      ref={wrapRef}
      className={cn('ap-globe relative h-full w-full', className)}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label={`Interactive Earth globe showing ${places.length} saved places and ${events.length} recent earthquakes. Drag or use arrow keys to rotate. Select a marker to inspect it.`}
        className={cn('block h-full w-full cursor-grab touch-none outline-none active:cursor-grabbing', !ready && 'opacity-0')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onKeyDown={onKeyDown}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex items-end justify-between gap-2 px-2">
        <div className="hidden shrink-0 items-center gap-2.5 rounded-full border border-line bg-elev/70 px-2.5 py-1.5 text-[10px] text-muted backdrop-blur sm:flex">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-[#ffad5c]" aria-hidden /> Quake
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="size-1.5 rotate-45 bg-accent" aria-hidden /> Place
          </span>
        </div>
        <div className="pointer-events-auto ml-auto flex shrink-0 items-center gap-1 rounded-full border border-line bg-elev/80 p-1 backdrop-blur">
          <button
            type="button"
            onClick={() => setSpinRequested((value) => !value)}
            disabled={reduced}
            aria-label={spinning ? 'Pause globe rotation' : 'Resume globe rotation'}
            title={reduced ? 'Rotation is off because reduced motion is enabled' : spinning ? 'Pause rotation' : 'Resume rotation'}
            className="flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
          >
            {spinning ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => zoom(-0.15)}
            aria-label="Zoom out globe"
            className="flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Minus className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => zoom(0.15)}
            aria-label="Zoom in globe"
            className="flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset globe view"
            className="flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <RotateCcw className="size-3.5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
