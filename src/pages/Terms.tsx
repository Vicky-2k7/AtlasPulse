import { LegalLayout, type LegalSection } from '@/components/layout/LegalLayout';

const sections: LegalSection[] = [
  {
    id: 'service',
    title: 'The service',
    body: (
      <>
        <p>
          AtlasPulse presents public information from third-party providers: weather, news, currency reference
          rates, earthquakes, maps and space imagery. Weather, news, reference rates, earthquakes and NASA APOD
          are connected in this prototype. Country data, air-quality measurements and AI answers are not
          configured. AtlasPulse does not create provider data or guarantee its accuracy.
        </p>
        <p>
          This build is a pre-release preview. A not-configured feature is unavailable; no delivery date is
          promised.
        </p>
      </>
    ),
  },
  {
    id: 'no-advice',
    title: 'No professional advice',
    body: (
      <>
        <p>
          Currency figures are daily reference rates, not live market prices, and are not financial advice.
          Weather, seismic and air-quality data are informational. Do not rely on AtlasPulse for safety-critical
          decisions. Use the official provider for warnings and emergencies.
        </p>
      </>
    ),
  },
  {
    id: 'accuracy',
    title: 'Accuracy and availability',
    body: (
      <>
        <p>
          Sources can be delayed, incomplete or unavailable. AtlasPulse labels stale data and failed requests
          rather than filling gaps. Panels show the provider and the time of the last successful fetch.
        </p>
        <p>
          The service is provided without warranties of any kind. Continuous availability is not promised.
        </p>
      </>
    ),
  },
  {
    id: 'attribution',
    title: 'Third-party content and attribution',
    body: (
      <>
        <p>
          Headlines, articles, imagery and map data remain the property of their publishers and providers.
          AtlasPulse links to the original source and shows required credits, including OpenStreetMap
          contributors, NASA and the article publisher.
        </p>
        <p>
          You may not strip attribution when sharing screenshots or extracts of provider data.
        </p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: (
      <>
        <p>Do not use AtlasPulse to:</p>
        <ul>
          <li>Scrape or resell provider data in breach of a provider's terms.</li>
          <li>Attack, overload or probe the service or its providers.</li>
          <li>Bypass rate limits or access controls.</li>
          <li>Present the data as your own original reporting.</li>
        </ul>
        <p>Automated access is limited and may be blocked.</p>
      </>
    ),
  },
  {
    id: 'accounts',
    title: 'Accounts and acceptable conduct',
    body: (
      <>
        <p>
          This prototype has no user accounts or sign-in. Account terms will be added if an account service is
          implemented.
        </p>
      </>
    ),
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    body: (
      <>
        <p>
          To the extent permitted by law, AtlasPulse is not liable for loss arising from use of the service or
          reliance on provider data, including trading, travel, health or safety decisions.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: (
      <>
        <p>
          These terms will change as the product develops. Material changes will be announced in the changelog
          and on this page. Continued use after a change means you accept the updated terms.
        </p>
        <p>
          This is a working draft for a pre-launch product. A legal entity, governing law and contact address
          will be published before public launch. It is not legal advice.
        </p>
      </>
    ),
  },
];

export function Terms() {
  return (
    <LegalLayout
      eyebrow="Legal · Terms"
      title="Terms of service"
      description="The rules for using AtlasPulse, and the limits of the data it presents."
      updated="14 December 2026"
      notice="Draft for a pre-launch build. Legal review is required before launch."
      sections={sections}
    />
  );
}
