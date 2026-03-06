import { BaseFetcher } from './BaseFetcher.js';
import type { NormalizedMarket, Outcome } from '../types.js';
import { normalizeOutcomeLabel, parseProbability } from '../utils/normalize.js';

interface KalshiResponse {
  markets?: KalshiMarket[];
  cursor?: string | null;
}

interface KalshiMarket {
  ticker?: string;
  title?: string;
  status?: string;
  yes_bid?: number;
  yes_ask?: number;
  no_bid?: number;
  no_ask?: number;
}

function midpoint(bid?: number, ask?: number): number | null {
  if (typeof bid !== 'number' && typeof ask !== 'number') return null;
  if (typeof bid === 'number' && typeof ask === 'number') return (bid + ask) / 2;
  return bid ?? ask ?? null;
}

export class KalshiFetcher extends BaseFetcher {
  constructor() {
    super('kalshi');
  }

  protected async fetchRawMarkets(): Promise<unknown[]> {
    const all: KalshiMarket[] = [];
    let cursor: string | null = null;

    while (true) {
      const cursorQuery: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
      const url: string = `https://trading-api.kalshi.com/trade-api/v2/markets?status=open&limit=100${cursorQuery}`;
      const page: KalshiResponse = await this.getJson<KalshiResponse>(url);
      if (!page.markets?.length) break;
      all.push(...page.markets);
      cursor = page.cursor ?? null;
      if (!cursor) break;
    }

    return all;
  }

  protected normalizeMarket(rawMarket: unknown): NormalizedMarket | null {
    const market = rawMarket as KalshiMarket;
    if (!market.ticker || !market.title || market.status !== 'open') return null;

    const yesMid = parseProbability(midpoint(market.yes_bid, market.yes_ask));
    const noMid = parseProbability(midpoint(market.no_bid, market.no_ask));
    if (yesMid === null || noMid === null) return null;

    const outcomes: Outcome[] = [
      { id: `${market.ticker}-yes`, label: 'Yes', normalizedLabel: normalizeOutcomeLabel('Yes'), price: yesMid },
      { id: `${market.ticker}-no`, label: 'No', normalizedLabel: normalizeOutcomeLabel('No'), price: noMid }
    ];

    return {
      platform: this.platform,
      marketId: market.ticker,
      title: market.title,
      normalizedTitle: this.normalizeText(market.title),
      outcomes
    };
  }
}
