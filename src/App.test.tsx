import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '@/App';
import { ThemeProvider } from '@/theme/ThemeProvider';

// Leaflet needs real layout and tiles; the map shell is covered separately.
vi.mock('@/components/map/MapCanvas', () => ({
  MapCanvas: () => <div data-testid="map-canvas" />,
}));

const ROUTES = [
  { path: '/', heading: /one world/i },
  { path: '/dashboard', heading: /world at a glance/i },
  { path: '/my-dashboard', heading: /your dashboard/i },
  { path: '/news', heading: /live news explorer/i },
  { path: '/weather', heading: /weather explorer/i },
  { path: '/currency', heading: /currency converter/i },
  { path: '/earthquakes', heading: /earthquake monitor/i },
  { path: '/map', heading: /world map/i },
  { path: '/countries', heading: /country explorer/i },
  { path: '/air', heading: /air-quality explorer/i },
  { path: '/space', heading: /space discovery/i },
  { path: '/assistant', heading: /ask atlaspulse/i },
  { path: '/profile', heading: /^profile$/i },
  { path: '/saved', heading: /saved locations/i },
  { path: '/settings', heading: /^settings$/i },
  { path: '/about', heading: /about atlaspulse/i },
  { path: '/privacy', heading: /privacy policy/i },
  { path: '/terms', heading: /terms of service/i },
  { path: '/dev/states', heading: /design system/i },
  { path: '/missing-route', heading: /not on the map/i },
];

function renderAt(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('route rendering', () => {
  it.each(ROUTES)('renders $path with its page heading', async ({ path, heading }) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: heading }, { timeout: 4000 })).toBeInTheDocument();
  });

  it('shows a skip link and the main landmark on app pages', async () => {
    renderAt('/dashboard');
    expect(await screen.findByRole('heading', { level: 1, name: /world at a glance/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to content/i })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('explains the weather location requirement instead of showing numbers', async () => {
    renderAt('/weather');
    expect(await screen.findByRole('heading', { level: 1, name: /weather explorer/i })).toBeInTheDocument();
    expect(screen.getByText(/choose a place to start/i)).toBeInTheDocument();
    expect(screen.getAllByText(/open-meteo/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/sample data/i)).not.toBeInTheDocument();
  });
});
