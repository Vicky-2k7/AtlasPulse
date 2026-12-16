import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle } from 'lucide-react';
import type { EarthquakeEvent } from '@/features/data/providers';
import type { SavedLocation } from '@/features/saved/useSavedLocations';
import { formatDistance } from '@/features/preferences/usePreferences';
import { readEnv } from '@/lib/env';

const TILE_URL = readEnv('VITE_TILE_URL', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
const TILE_ATTRIBUTION = readEnv(
  'VITE_TILE_ATTRIBUTION',
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
);

/**
 * Real Leaflet map with OpenStreetMap tiles. Place markers are local saved
 * coordinates; event markers are passed from the validated USGS feed.
 */
export function MapCanvas({
  places,
  events = [],
  focus,
  className,
  onSelect,
  distanceUnit = 'km',
}: {
  places: SavedLocation[];
  events?: readonly EarthquakeEvent[];
  focus?: { latitude: number; longitude: number } | null;
  className?: string;
  onSelect?: (place: SavedLocation) => void;
  distanceUnit?: 'km' | 'mi';
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const [tilesFailed, setTilesFailed] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [24, 12],
      zoom: 2,
      minZoom: 2,
      worldCopyJump: true,
      zoomControl: true,
      attributionControl: true,
    });

    const tiles = L.tileLayer(TILE_URL, {
      maxZoom: 18,
      attribution: TILE_ATTRIBUTION,
      crossOrigin: true,
    });
    tiles.on('tileerror', () => setTilesFailed(true));
    tiles.on('tileload', () => setTilesFailed(false));
    tiles.addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const place of places) {
      if (place.latitude === null || place.longitude === null) continue;
      const icon = L.divIcon({
        className: '',
        html:
          '<span style="display:block;width:12px;height:12px;border-radius:9999px;' +
          'background:#2dd4bf;box-shadow:0 0 0 3px rgba(45,212,191,.25),0 1px 4px rgba(0,0,0,.5)"></span>',
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      const marker = L.marker([place.latitude, place.longitude], {
        icon,
        title: place.label,
        alt: place.label,
        keyboard: true,
      }).addTo(layer);
      marker.bindPopup(
        `<strong>${escapeHtml(place.label)}</strong><br/>` +
          `<span style="font-family:monospace">${place.latitude.toFixed(3)}, ${place.longitude.toFixed(3)}</span>`,
      );
      if (onSelect) marker.on('click', () => onSelect(place));
    }
    for (const event of events) {
      const marker = L.circleMarker([event.latitude, event.longitude], {
        radius: Math.max(5, Math.min(11, event.magnitude * 1.35)),
        color: '#fbbf24',
        weight: 1.5,
        fillColor: '#f97316',
        fillOpacity: 0.8,
      }).addTo(layer);
      marker.bindPopup(earthquakePopup(event, distanceUnit));
      const element = marker.getElement();
      element?.setAttribute('aria-label', `Magnitude ${event.magnitude.toFixed(1)} earthquake, ${event.place}`);
      element?.setAttribute('role', 'button');
      element?.setAttribute('tabindex', '0');
      element?.addEventListener('keydown', (event: Event) => {
        const keyboardEvent = event as KeyboardEvent;
        if (keyboardEvent.key === 'Enter' || keyboardEvent.key === ' ') {
          keyboardEvent.preventDefault();
          marker.openPopup();
        }
      });
    }
  }, [places, events, onSelect, distanceUnit]);

  useEffect(() => {
    if (!focus || !mapRef.current) return;
    mapRef.current.flyTo([focus.latitude, focus.longitude], 6, { duration: 0.7 });
  }, [focus]);

  return (
    <div className={className}>
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive world map" role="application" />
      {tilesFailed ? (
        <div className="pointer-events-none absolute bottom-2 left-2 z-[500] flex items-center gap-1.5 rounded border border-warn/30 bg-elev/95 px-2 py-1 text-[10px] text-warn">
          <AlertTriangle className="size-3" aria-hidden />
          Map tiles did not load. Check the network or the tile provider.
        </div>
      ) : null}
    </div>
  );
}

function earthquakePopup(event: EarthquakeEvent, distanceUnit: 'km' | 'mi'): HTMLElement {
  const root = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = `M ${event.magnitude.toFixed(1)} · ${event.place}`;
  root.append(title);

  const detail = document.createElement('div');
  detail.textContent = `${formatDistance(event.depthKm, distanceUnit)} deep · ${new Date(event.time).toLocaleString()}`;
  root.append(detail);

  const link = document.createElement('a');
  link.href = event.url;
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.textContent = 'Open USGS event';
  root.append(link);
  return root;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
