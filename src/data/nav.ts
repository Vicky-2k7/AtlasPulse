import {
  Activity,
  ArrowLeftRight,
  CloudSun,
  Globe2,
  Info,
  LayoutDashboard,
  LayoutGrid,
  Map,
  MapPin,
  Newspaper,
  Rocket,
  Settings,
  Sparkles,
  UserRound,
  Wind,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
  keywords: string[];
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        to: '/dashboard',
        label: 'Global dashboard',
        description: 'One view across every connected source',
        icon: LayoutDashboard,
        keywords: ['home', 'overview', 'briefing', 'world', 'today'],
      },
      {
        to: '/my-dashboard',
        label: 'Personal dashboard',
        description: 'Your widgets, your order',
        icon: LayoutGrid,
        keywords: ['personal', 'widgets', 'layout', 'customise', 'customize'],
      },
    ],
  },
  {
    id: 'explore',
    label: 'Explore',
    items: [
      {
        to: '/news',
        label: 'News',
        description: 'Global coverage with source attribution',
        icon: Newspaper,
        keywords: ['headlines', 'articles', 'gdelt', 'breaking', 'world'],
      },
      {
        to: '/weather',
        label: 'Weather',
        description: 'Current conditions and forecasts',
        icon: CloudSun,
        keywords: ['forecast', 'temperature', 'rain', 'wind', 'open-meteo', 'humidity'],
      },
      {
        to: '/currency',
        label: 'Currency',
        description: 'Reference rates and conversion',
        icon: ArrowLeftRight,
        keywords: ['fx', 'rates', 'exchange', 'convert', 'frankfurter', 'money'],
      },
      {
        to: '/earthquakes',
        label: 'Earthquakes',
        description: 'Recent seismic events',
        icon: Activity,
        keywords: ['usgs', 'seismic', 'magnitude', 'quake', 'disaster'],
      },
      {
        to: '/map',
        label: 'World map',
        description: 'Places, events and saved locations',
        icon: Map,
        keywords: ['leaflet', 'osm', 'geography', 'location', 'atlas'],
      },
      {
        to: '/countries',
        label: 'Countries',
        description: 'Profiles, regions and comparisons',
        icon: Globe2,
        keywords: ['country', 'capital', 'population', 'flags', 'borders'],
      },
      {
        to: '/air',
        label: 'Air quality',
        description: 'PM2.5 and PM10 from stations',
        icon: Wind,
        keywords: ['pollution', 'pm2.5', 'pm10', 'openaq', 'environment'],
      },
      {
        to: '/space',
        label: 'Space',
        description: 'Astronomy picture of the day',
        icon: Rocket,
        keywords: ['nasa', 'apod', 'astronomy', 'image', 'universe'],
      },
    ],
  },
  {
    id: 'intelligence',
    label: 'Intelligence',
    items: [
      {
        to: '/assistant',
        label: 'AtlasPulse Intelligence',
        description: 'Grounded answers from platform data, with sources',
        icon: Sparkles,
        keywords: ['ai', 'summary', 'briefing', 'explain', 'ask', 'model', 'assistant'],
        badge: 'Demo',
      },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [
      {
        to: '/profile',
        label: 'Profile',
        description: 'Identity and session',
        icon: UserRound,
        keywords: ['account', 'user', 'sign in', 'session', 'me'],
      },
      {
        to: '/saved',
        label: 'Saved locations',
        description: 'Your places on this device',
        icon: MapPin,
        keywords: ['places', 'cities', 'bookmarks', 'favourites', 'favorites'],
      },
      {
        to: '/settings',
        label: 'Settings',
        description: 'Appearance, units and data',
        icon: Settings,
        keywords: ['theme', 'appearance', 'units', 'privacy', 'preferences'],
      },
      {
        to: '/about',
        label: 'About and sources',
        description: 'Providers, licences and status',
        icon: Info,
        keywords: ['about', 'api', 'sources', 'credits', 'status', 'licence', 'license'],
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export const LEGAL_LINKS = [
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/about', label: 'Sources' },
] as const;

export function findNavItem(pathname: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
}
