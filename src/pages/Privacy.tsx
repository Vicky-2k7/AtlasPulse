import { LegalLayout, type LegalSection } from '@/components/layout/LegalLayout';

const sections: LegalSection[] = [
  {
    id: 'scope',
    title: 'Scope of this policy',
    body: (
      <>
        <p>
          AtlasPulse is a dashboard for public data. This policy explains what the application stores, what it
          sends to other services, and what it does not do. It describes the current build and will be updated
          as each capability changes.
        </p>
        <p>
          There is no account system or server storage. Personal settings and saved places stay in your browser;
          public data requests are sent directly to their named providers as described below.
        </p>
      </>
    ),
  },
  {
    id: 'stored',
    title: 'What is stored in your browser',
    body: (
      <>
        <p>AtlasPulse uses local storage for these items only:</p>
        <ul>
          <li>Your theme choice and unit preferences.</li>
          <li>Locations you save, including label and coordinates.</li>
          <li>Your dashboard widget order and visibility.</li>
          <li>Your recent search terms.</li>
        </ul>
        <p>
          You can clear all of it from Settings. AtlasPulse does not receive or sync this local data.
        </p>
      </>
    ),
  },
  {
    id: 'external',
    title: 'What leaves your device',
    body: (
      <>
        <p>
          Map tiles are requested directly from OpenStreetMap, which receives your IP address and the map area
          you view. When you search a place, the query is sent to Open-Meteo geocoding. Weather and air-quality
          coordinates go to Open-Meteo; currency pairs go to Frankfurter; news terms and filters go to GDELT;
          earthquake filters go to USGS; an APOD date goes to NASA; and the country dataset is loaded from jsDelivr
          with a raw GitHub fallback. Each provider also receives your IP address.
        </p>
        <p>
          These public-source requests currently run from your browser. OpenAQ station measurements are not
          called because the server key is not configured; credentials must be added to a server-side
          integration, never to browser code. The assistant and account services are not active in this build.
        </p>
      </>
    ),
  },
  {
    id: 'accounts',
    title: 'Accounts and identity',
    body: (
      <>
        <p>
          There are no accounts or server-side personal records. Account sign-in, export and deletion are not
          offered in this build. Any future account feature needs a separate privacy notice and server-side
          access controls before it is enabled.
        </p>
      </>
    ),
  },
  {
    id: 'ai',
    title: 'AI features',
    body: (
      <>
        <p>
          In the default Demo Mode the assistant does not send prompts to a model; it answers locally from the
          built-in dataset. If an operator configures a live endpoint, prompts go to that server and its model
          provider, whose details must be disclosed before public use. No model credential is configured here.
        </p>
      </>
    ),
  },
  {
    id: 'analytics',
    title: 'Analytics and tracking',
    body: (
      <>
        <p>
          There are no analytics scripts, advertising pixels or third-party trackers in this build. If that
          changes, this page will list the tool, the data it receives and an opt-out before it is enabled.
        </p>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'Retention',
    body: (
      <>
        <p>
          Browser data stays until you clear it. There is no server-side account, search, prompt or provider
          usage log in this build. Any server-side retention rules will be documented before such a service is
          enabled.
        </p>
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights and contact',
    body: (
      <>
        <p>
          You can clear local data now in Settings. There is no server account to access, correct, export or
          delete. If accounts are added, those rights and controls will be documented before release.
        </p>
        <p>
          This policy is a working draft for a pre-launch product. A contact address and a legal entity will be
          published before public launch. Do not treat this text as legal advice.
        </p>
      </>
    ),
  },
];

export function Privacy() {
  return (
    <LegalLayout
      eyebrow="Legal · Privacy"
      title="Privacy policy"
      description="What AtlasPulse stores, what it sends, and what it refuses to collect."
      updated="17 December 2026"
      notice="Draft for a pre-launch build. No accounts, analytics or live AI calls are active by default."
      sections={sections}
    />
  );
}
