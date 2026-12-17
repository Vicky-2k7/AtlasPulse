export type IntelligenceMode = 'demo' | 'live';

export interface IntelligenceSource {
  id: string;
  label: string;
  provider: string;
  detail: string;
  /** Whether this source has a live, unauthenticated integration in this build. */
  live: boolean;
}

export interface IntelligenceFact {
  text: string;
  sourceId: string;
}

export interface IntelligenceAnswer {
  id: string;
  mode: IntelligenceMode;
  summary: string;
  facts: IntelligenceFact[];
  interpretation: string;
  sources: IntelligenceSource[];
  followUps: string[];
  disclaimer: string;
  createdAt: number;
}

export interface BriefingSection {
  title: string;
  body: string;
  sourceId: string;
}

export interface DailyBriefing {
  mode: IntelligenceMode;
  title: string;
  summary: string;
  sections: BriefingSection[];
  sources: IntelligenceSource[];
  disclaimer: string;
  generatedAt: number;
}

export class IntelligenceError extends Error {
  readonly retryable: boolean;

  constructor(message: string, retryable = true) {
    super(message);
    this.name = 'IntelligenceError';
    this.retryable = retryable;
  }
}
