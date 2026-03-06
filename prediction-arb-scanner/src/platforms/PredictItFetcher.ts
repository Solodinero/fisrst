import { BaseFetcher } from './BaseFetcher.js';
import type { NormalizedMarket, Outcome } from '../types.js';
import { normalizeOutcomeLabel, parseProbability } from '../utils/normalize.js';

interface PredictItMarket {
  id?: number;
  name?: string;
  url?: string;
  status?: string;
  contracts?: Array<{
    id?: number;
    name?: string;
    lastTradePrice?: number;
    bestBuyYesCost?: number;
    bestSellYesCost?: number;
  }>;
}

interface PredictItResponse {
  markets?: PredictItMarket[];
}

export class PredictItFetcher extends BaseFetcher {
  constructor() {
    super('predictit');
  }

  protected async fetchRawMarkets(): Promise<unknown[]> {
    const response = await this.getJson<PredictItResponse>('https://www.predictit.org/api/marketdata/all/', {
      headers: {
        Accept: 'application/json'
      }
    });
    return response.markets ?? [];
  }

  protected normalizeMarket(rawMarket: unknown): NormalizedMarket | null {
    const market = rawMarket as PredictItMarket;
    if (!market.id || !market.name || market.status?.toLowerCase() !== 'open') return null;

    const outcomes: Outcome[] = (market.contracts ?? [])
      .map((contract) => {
        const proxy = contract.lastTradePrice ?? contract.bestBuyYesCost ?? contract.bestSellYesCost;
        const price = parseProbability(proxy);
        if (!contract.id || !contract.name || price === null) return null;
        return {
          id: String(contract.id),
          label: contract.name,
          normalizedLabel: normalizeOutcomeLabel(contract.name),
          price
        } satisfies Outcome;
      })
      .filter((o): o is Outcome => Boolean(o));

    if (outcomes.length < 2) return null;

    return {
      platform: this.platform,
      marketId: String(market.id),
      title: market.name,
      normalizedTitle: this.normalizeText(market.name),
      url: market.url,
      outcomes
    };
  }
}
