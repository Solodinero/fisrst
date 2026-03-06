import { BaseFetcher } from './BaseFetcher.js';
import { normalizeOutcomeLabel, parseProbability } from '../utils/normalize.js';
function midpoint(bid, ask) {
    if (typeof bid !== 'number' && typeof ask !== 'number')
        return null;
    if (typeof bid === 'number' && typeof ask === 'number')
        return (bid + ask) / 2;
    return bid ?? ask ?? null;
}
export class KalshiFetcher extends BaseFetcher {
    constructor() {
        super('kalshi');
    }
    async fetchRawMarkets() {
        const all = [];
        let cursor = null;
        while (true) {
            const cursorQuery = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
            const url = `https://trading-api.kalshi.com/trade-api/v2/markets?status=open&limit=100${cursorQuery}`;
            const page = await this.getJson(url);
            if (!page.markets?.length)
                break;
            all.push(...page.markets);
            cursor = page.cursor ?? null;
            if (!cursor)
                break;
        }
        return all;
    }
    normalizeMarket(rawMarket) {
        const market = rawMarket;
        if (!market.ticker || !market.title || market.status !== 'open')
            return null;
        const yesMid = parseProbability(midpoint(market.yes_bid, market.yes_ask));
        const noMid = parseProbability(midpoint(market.no_bid, market.no_ask));
        if (yesMid === null || noMid === null)
            return null;
        const outcomes = [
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
