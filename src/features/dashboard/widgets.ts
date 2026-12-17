import {
  Activity,
  ArrowLeftRight,
  CloudSun,
  LayoutDashboard,
  Map,
  MapPin,
  Newspaper,
  Rocket,
  Sparkles,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { readJSON, STORAGE_KEYS, writeJSON } from '@/lib/storage';

export interface WidgetMeta {
  id: string;
  title: string;
  description: string;
  provider: string;
  phase: string;
  icon: LucideIcon;
  span: 'sm' | 'md' | 'lg';
}

export const WIDGETS: WidgetMeta[] = [
  {
    id: 'weather',
    title: 'Weather overview',
    description: 'Current conditions, wind, humidity and the next hours',
    provider: 'Open-Meteo',
    phase: 'Active',
    icon: CloudSun,
    span: 'md',
  },
  {
    id: 'news',
    title: 'Global news',
    description: 'Latest coverage with source attribution',
    provider: 'GDELT',
    phase: 'Active',
    icon: Newspaper,
    span: 'lg',
  },
  {
    id: 'quakes',
    title: 'Recent earthquakes',
    description: 'Magnitude, place, depth and event time',
    provider: 'USGS',
    phase: 'Active',
    icon: Activity,
    span: 'md',
  },
  {
    id: 'currency',
    title: 'Currency overview',
    description: 'Daily reference rates against your base currency',
    provider: 'Frankfurter',
    phase: 'Active',
    icon: ArrowLeftRight,
    span: 'sm',
  },
  {
    id: 'air',
    title: 'Air quality',
    description: 'Modeled PM2.5, PM10 and US AQI for the selected place',
    provider: 'Open-Meteo Air Quality (CAMS)',
    phase: 'Active',
    icon: Wind,
    span: 'sm',
  },
  {
    id: 'space',
    title: 'Astronomy picture',
    description: 'NASA image of the day, with credit',
    provider: 'NASA',
    phase: 'Active',
    icon: Rocket,
    span: 'md',
  },
  {
    id: 'map',
    title: 'World map',
    description: 'Your saved places on an interactive map',
    provider: 'OpenStreetMap',
    phase: 'Active',
    icon: Map,
    span: 'md',
  },
  {
    id: 'briefing',
    title: 'Daily briefing',
    description: 'A grounded summary built from connected sources',
    provider: 'AtlasPulse Intelligence',
    phase: 'Demo mode ready',
    icon: Sparkles,
    span: 'lg',
  },
  {
    id: 'saved',
    title: 'Saved locations',
    description: 'The places you track, with quick access',
    provider: 'This device',
    phase: 'Local',
    icon: MapPin,
    span: 'sm',
  },
];

export const DEFAULT_WIDGET_ORDER = WIDGETS.map((widget) => widget.id);

export interface WidgetLayout {
  order: string[];
  hidden: string[];
}

const fallback: WidgetLayout = { order: DEFAULT_WIDGET_ORDER, hidden: [] };

function loadLayout(): WidgetLayout {
  const value = readJSON<Partial<WidgetLayout>>(STORAGE_KEYS.dashboardWidgets, fallback);
  const order = Array.isArray(value.order)
    ? value.order.filter((id): id is string => typeof id === 'string' && DEFAULT_WIDGET_ORDER.includes(id))
    : [];
  const missing = DEFAULT_WIDGET_ORDER.filter((id) => !order.includes(id));
  const hidden = Array.isArray(value.hidden)
    ? value.hidden.filter((id): id is string => typeof id === 'string')
    : [];
  return { order: [...order, ...missing], hidden };
}

/** Personal dashboard layout, persisted on this device until accounts arrive. */
export function useWidgetLayout() {
  const [layout, setLayout] = useState<WidgetLayout>(() => loadLayout());

  useEffect(() => {
    writeJSON(STORAGE_KEYS.dashboardWidgets, layout);
  }, [layout]);

  const toggleHidden = useCallback((id: string) => {
    setLayout((current) => ({
      ...current,
      hidden: current.hidden.includes(id)
        ? current.hidden.filter((item) => item !== id)
        : [...current.hidden, id],
    }));
  }, []);

  const move = useCallback((id: string, direction: -1 | 1) => {
    setLayout((current) => {
      const order = [...current.order];
      const index = order.indexOf(id);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= order.length) return current;
      const a = order[index];
      const b = order[target];
      if (a === undefined || b === undefined) return current;
      order[index] = b;
      order[target] = a;
      return { ...current, order };
    });
  }, []);

  const reset = useCallback(() => setLayout({ ...fallback }), []);

  return { layout, toggleHidden, move, reset };
}

export function widgetById(id: string): WidgetMeta | undefined {
  return WIDGETS.find((widget) => widget.id === id);
}

export const WIDGET_ICON_FALLBACK = LayoutDashboard;
