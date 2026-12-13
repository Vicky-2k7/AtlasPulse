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
          as each phase adds a capability.
        </p>
        <p>
          In Phase 1 there is no account system and no server storage. All personal data stays in your browser
          except map tile requests, described below.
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
          You can clear all of it from Settings. It is not sent to AtlasPulse servers, because in this build
          there are none.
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
          Map tiles are requested directly from the map tile provider, OpenStreetMap. The provider receives your
          IP address and the map area you view, as with any website request.
        </p>
        <p>
          When provider integrations are added in Phase 3, requests go through the AtlasPulse server. The server
          sends only what the provider needs: for example coordinates for weather, or a search term for news.
          Your identity is not included. Each provider will be listed here before it goes live.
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
          There are no accounts yet. Phase 2 adds a delegated sign-in. AtlasPulse will not store passwords. The
          identity provider's identifier keys your saved data, and the server checks that identifier on every
          request.
        </p>
        <p>
          You will be able to export your data as JSON and delete your account. Deletion removes your saved
          items immediately. Anonymised usage counts, which have no link to you, are kept for provider
          accounting.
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
          The AI assistant is not active in this build. When it is enabled, only the facts needed for your
          question are sent to the chosen model provider, together with your question. Keys stay on the server.
          Conversations are stored per account with their cited sources, and can be deleted.
        </p>
        <p>No model provider is used to train on your data by AtlasPulse.</p>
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
          Browser data stays until you clear it. Server-side retention periods will be published with Phase 2:
          saved items until deletion, search history capped per account, AI conversations limited to 90 days,
          provider usage logs pruned at 30 days.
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
          You can clear local data now, at any time. Once accounts exist you will be able to access, correct,
          export and delete your data from the profile page.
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
      updated="13 December 2026"
      notice="Draft for a pre-launch build. No accounts, analytics or AI calls exist yet."
      sections={sections}
    />
  );
}
