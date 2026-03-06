import { BaseFetcher } from './BaseFetcher.js';
import { clampProbability, normalizeOutcomeLabel, parseProbability } from '../utils/normalize.js';
export class PolymarketFetcher extends BaseFetcher {
    constructor() {
        super('polymarket');
    }
    async fetchRawMarkets() {
        const all = [];
        const limit = 100;
        let offset = 0;
        while (true) {
            const url = `https://gamma-api.polymarket.com/markets?limit=${limit}&offset=${offset}`;
            const page = await this.getJson(url);
            if (!Array.isArray(page) || page.length === 0)
                break;
            all.push(...page);
            offset += page.length;
            if (page.length < limit)
                break;
        }
        return all;
    }
    normalizeMarket(rawMarket) {
        const market = rawMarket;
        if (!market.id || !market.question || market.closed || market.active === false)
            return null;
        const sourceOutcomes = market.tokens ?? market.outcomes ?? [];
        const outcomes = sourceOutcomes
            .map((token, idx) => {
            const price = parseProbability(token.price);
            if (price === null || !token.outcome)
                return null;
            return {
                id: token.token_id ?? token.id ?? `${market.id}-${idx}`,
                label: token.outcome,
                normalizedLabel: normalizeOutcomeLabel(token.outcome),
                price: clampProbability(price)
            };
        })
            .filter((o) => Boolean(o));
        if (outcomes.length < 2)
            return null;
        return {
            platform: this.platform,
            marketId: market.id,
            title: market.question,
            normalizedTitle: this.normalizeText(market.question),
            url: market.slug ? `https://polymarket.com/event/${market.slug}` : undefined,
            outcomes
        };
    }
}
