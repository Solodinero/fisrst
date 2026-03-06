import { CONFIG } from '../config.js';
import { normalizeTitle } from '../utils/normalize.js';
import { delay, fetchWithRetry } from '../utils/rateLimiter.js';
export class BaseFetcher {
    platform;
    constructor(platform) {
        this.platform = platform;
    }
    // Extension point for future platforms #5-#7 that need platform-specific post-processing.
    async postProcess(markets) {
        return markets;
    }
    // Extension point for future platforms #5-#7 for custom filtering.
    filterMarket(market) {
        return market.outcomes.length >= 2;
    }
    async getJson(url, init) {
        await delay(1000 / CONFIG.maxRequestsPerSecond);
        const response = await fetchWithRetry(url, init, {
            maxRetries: CONFIG.maxRetries,
            initialDelayMs: CONFIG.initialRetryDelayMs,
            timeoutMs: CONFIG.requestTimeoutMs
        });
        return (await response.json());
    }
    normalizeText(input) {
        return normalizeTitle(input);
    }
    async fetchMarkets() {
        const rawMarkets = await this.fetchRawMarkets();
        const normalized = rawMarkets
            .map((raw) => this.normalizeMarket(raw))
            .filter((market) => Boolean(market))
            .filter((market) => this.filterMarket(market));
        return this.postProcess(normalized);
    }
}
