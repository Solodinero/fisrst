import { CONFIG, type PlatformName } from '../config.js';
import type { NormalizedMarket } from '../types.js';
import { normalizeTitle } from '../utils/normalize.js';
import { delay, fetchWithRetry } from '../utils/rateLimiter.js';

export abstract class BaseFetcher {
  constructor(public readonly platform: PlatformName) {}

  protected abstract fetchRawMarkets(): Promise<unknown[]>;
  protected abstract normalizeMarket(rawMarket: unknown): NormalizedMarket | null;

  // Extension point for future platforms #5-#7 that need platform-specific post-processing.
  protected async postProcess(markets: NormalizedMarket[]): Promise<NormalizedMarket[]> {
    return markets;
  }

  // Extension point for future platforms #5-#7 for custom filtering.
  protected filterMarket(market: NormalizedMarket): boolean {
    return market.outcomes.length >= 2;
  }

  protected async getJson<T>(url: string, init?: RequestInit): Promise<T> {
    await delay(1000 / CONFIG.maxRequestsPerSecond);
    const response = await fetchWithRetry(url, init, {
      maxRetries: CONFIG.maxRetries,
      initialDelayMs: CONFIG.initialRetryDelayMs,
      timeoutMs: CONFIG.requestTimeoutMs
    });
    return (await response.json()) as T;
  }

  protected normalizeText(input: string): string {
    return normalizeTitle(input);
  }

  public async fetchMarkets(): Promise<NormalizedMarket[]> {
    const rawMarkets = await this.fetchRawMarkets();
    const normalized = rawMarkets
      .map((raw) => this.normalizeMarket(raw))
      .filter((market): market is NormalizedMarket => Boolean(market))
      .filter((market) => this.filterMarket(market));

    return this.postProcess(normalized);
  }
}
