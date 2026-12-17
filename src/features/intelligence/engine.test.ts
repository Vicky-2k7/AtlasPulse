import { describe, expect, it } from 'vitest';
import { answerFromDemoDataset, getDailyBriefing, intelligenceMode, INTELLIGENCE_SOURCES } from '@/features/intelligence/engine';

describe('AtlasPulse Intelligence demo engine', () => {
  it('reports demo mode when no server endpoint is configured', () => {
    expect(intelligenceMode()).toBe('demo');
    expect(INTELLIGENCE_SOURCES.length).toBeGreaterThan(4);
  });

  it('answers an earthquake question with demo facts and sources', () => {
    const answer = answerFromDemoDataset('Explain the strongest earthquake this week');
    expect(answer.mode).toBe('demo');
    expect(answer.disclaimer).toMatch(/No AI model was called/i);
    expect(answer.disclaimer).toMatch(/demo dataset/i);
    expect(answer.facts.some((fact) => fact.sourceId === 'quakes')).toBe(true);
    expect(answer.facts.some((fact) => /magnitude 6\.1/i.test(fact.text))).toBe(true);
    expect(answer.sources.some((source) => source.id === 'quakes')).toBe(true);
    expect(answer.interpretation).toMatch(/not a verified fact/i);
    expect(answer.followUps.length).toBeGreaterThan(0);
  });

  it('answers a currency question with reference rates, not market quotes', () => {
    const answer = answerFromDemoDataset('What changed in the currency reference rates?');
    expect(answer.facts.some((fact) => /1 EUR = .* USD/.test(fact.text))).toBe(true);
    expect(answer.facts.some((fact) => /not market quotes/i.test(fact.text))).toBe(true);
    expect(answer.sources.some((source) => source.id === 'currency')).toBe(true);
  });

  it('falls back to a combined briefing for broad questions', () => {
    const answer = answerFromDemoDataset('Summarise today’s global picture');
    expect(answer.sources.length).toBeGreaterThanOrEqual(5);
    expect(answer.facts.length).toBeGreaterThanOrEqual(5);
    expect(answer.followUps).toContain('Give me the daily briefing.');
  });

  it('builds a clearly labelled demonstration daily briefing', async () => {
    const briefing = await getDailyBriefing();
    expect(briefing.mode).toBe('demo');
    expect(briefing.title).toMatch(/demonstration/i);
    expect(briefing.summary).toMatch(/No AI model was called/i);
    expect(briefing.sections.map((section) => section.title)).toEqual(
      expect.arrayContaining(['News', 'Weather', 'Earthquakes', 'Reference rates', 'Air quality', 'Space']),
    );
    expect(briefing.disclaimer).toMatch(/demo dataset/i);
  });
});
