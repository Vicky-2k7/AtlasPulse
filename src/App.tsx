import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { GlobalBackdrop } from '@/components/atmosphere/GlobalBackdrop';
import { Landing } from '@/pages/Landing';
import { Skeleton } from '@/components/ui/States';
import { usePreferences } from '@/features/preferences/usePreferences';
import { setDemoMode } from '@/features/demo/mode';

function lazyNamed<T extends Record<string, React.ComponentType>>(
  loader: () => Promise<T>,
  name: keyof T,
) {
  return lazy(async () => {
    const module = await loader();
    return { default: module[name] };
  });
}

const Dashboard = lazyNamed(() => import('@/pages/Dashboard'), 'Dashboard');
const MyDashboard = lazyNamed(() => import('@/pages/MyDashboard'), 'MyDashboard');
const News = lazyNamed(() => import('@/pages/News'), 'News');
const Weather = lazyNamed(() => import('@/pages/Weather'), 'Weather');
const Currency = lazyNamed(() => import('@/pages/Currency'), 'Currency');
const Earthquakes = lazyNamed(() => import('@/pages/Earthquakes'), 'Earthquakes');
const WorldMap = lazyNamed(() => import('@/pages/WorldMap'), 'WorldMap');
const Countries = lazyNamed(() => import('@/pages/Countries'), 'Countries');
const AirQuality = lazyNamed(() => import('@/pages/AirQuality'), 'AirQuality');
const Space = lazyNamed(() => import('@/pages/Space'), 'Space');
const Assistant = lazyNamed(() => import('@/pages/Assistant'), 'Assistant');
const Profile = lazyNamed(() => import('@/pages/Profile'), 'Profile');
const SavedLocations = lazyNamed(() => import('@/pages/SavedLocations'), 'SavedLocations');
const Settings = lazyNamed(() => import('@/pages/Settings'), 'Settings');
const About = lazyNamed(() => import('@/pages/About'), 'About');
const Privacy = lazyNamed(() => import('@/pages/Privacy'), 'Privacy');
const Terms = lazyNamed(() => import('@/pages/Terms'), 'Terms');
const DevStates = lazyNamed(() => import('@/pages/DevStates'), 'DevStates');
const NotFound = lazyNamed(() => import('@/pages/NotFound'), 'NotFound');

function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-[1480px] px-4 py-8 sm:px-6 lg:px-8" role="status" aria-live="polite">
      <span className="sr-only">Loading page</span>
      <Skeleton className="h-6 w-48" />
      <Skeleton className="mt-3 h-3 w-80" />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="h-40" />
        ))}
      </div>
    </div>
  );
}

export function App() {
  const { preferences } = usePreferences();

  useEffect(() => {
    document.documentElement.dataset['reducedData'] = String(preferences.reducedData);
  }, [preferences.reducedData]);

  useEffect(() => {
    setDemoMode(preferences.demoMode);
  }, [preferences.demoMode]);

  return (
    <>
      <GlobalBackdrop />
      <div className="relative z-10">
        <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        element={
          <Suspense fallback={<RouteFallback />}>
            <AppShell />
          </Suspense>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/my-dashboard" element={<MyDashboard />} />
        <Route path="/news" element={<News />} />
        <Route path="/weather" element={<Weather />} />
        <Route path="/currency" element={<Currency />} />
        <Route path="/earthquakes" element={<Earthquakes />} />
        <Route path="/map" element={<WorldMap />} />
        <Route path="/countries" element={<Countries />} />
        <Route path="/air" element={<AirQuality />} />
        <Route path="/space" element={<Space />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/saved" element={<SavedLocations />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/about" element={<About />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/dev/states" element={<DevStates />} />
        <Route path="*" element={<NotFound />} />
      </Route>
        </Routes>
      </div>
    </>
  );
}
