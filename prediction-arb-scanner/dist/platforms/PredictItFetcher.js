import { BaseFetcher } from './BaseFetcher.js';
import { normalizeOutcomeLabel, parseProbability } from '../utils/normalize.js';
export class PredictItFetcher extends BaseFetcher {
    constructor() {
        super('predictit');
    }
    async fetchRawMarkets() {
        const response = await this.getJson('https://www.predictit.org/api/marketdata/all/', {
            headers: {
                Accept: 'application/json'
            }
        });
        return response.markets ?? [];
    }
    normalizeMarket(rawMarket) {
        const market = rawMarket;
        if (!market.id || !market.name || market.status?.toLowerCase() !== 'open')
            return null;
        const outcomes = (market.contracts ?? [])
            .map((contract) => {
            const proxy = contract.lastTradePrice ?? contract.bestBuyYesCost ?? contract.bestSellYesCost;
            const price = parseProbability(proxy);
            if (!contract.id || !contract.name || price === null)
                return null;
            return {
                id: String(contract.id),
                label: contract.name,
                normalizedLabel: normalizeOutcomeLabel(contract.name),
                price
            };
        })
            .filter((o) => Boolean(o));
        if (outcomes.length < 2)
            return null;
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
