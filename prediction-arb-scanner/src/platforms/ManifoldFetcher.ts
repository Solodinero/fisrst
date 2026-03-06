import { BaseFetcher } from './BaseFetcher.js';
import type { NormalizedMarket, Outcome } from '../types.js';
import { normalizeOutcomeLabel, parseProbability } from '../utils/normalize.js';

interface ManifoldMarket {
  id?: string;
  question?: string;
  url?: string;
  outcomeType?: 'BINARY' | 'MULTIPLE_CHOICE' | string;
  isResolved?: boolean;
  closeTime?: number;
  answers?: Array<{ id?: string | number; text?: string; prob?: number }>;
  probability?: number;
}

export class ManifoldFetcher extends BaseFetcher {
  constructor() {
    super('manifold');
  }

  protected async fetchRawMarkets(): Promise<unknown[]> {
    const url = 'https://api.manifold.markets/v0/markets?limit=500&sort=liquidity';
    return this.getJson<ManifoldMarket[]>(url);
  }

  protected normalizeMarket(rawMarket: unknown): NormalizedMarket | null {
    const market = rawMarket as ManifoldMarket;
    const now = Date.now();
    if (!market.id || !market.question || market.isResolved || (market.closeTime && market.closeTime < now)) {
      return null;
    }

    const outcomes: Outcome[] = [];

    if (market.outcomeType === 'BINARY') {
      const yes = parseProbability(market.probability);
      if (yes === null) return null;
      outcomes.push(
        { id: `${market.id}-yes`, label: 'Yes', normalizedLabel: normalizeOutcomeLabel('Yes'), price: yes },
        { id: `${market.id}-no`, label: 'No', normalizedLabel: normalizeOutcomeLabel('No'), price: 1 - yes }
      );
    } else if (market.outcomeType === 'MULTIPLE_CHOICE') {
      for (const answer of market.answers ?? []) {
        const price = parseProbability(answer.prob);
        if (!answer.text || price === null) continue;
        outcomes.push({
          id: String(answer.id ?? `${market.id}-${answer.text}`),
          label: answer.text,
          normalizedLabel: normalizeOutcomeLabel(answer.text),
          price
        });
      }
    } else {
      return null;
    }

    if (outcomes.length < 2) return null;

    return {
      platform: this.platform,
      marketId: market.id,
      title: market.question,
      normalizedTitle: this.normalizeText(market.question),
      url: market.url,
      outcomes
    };
  }
}
