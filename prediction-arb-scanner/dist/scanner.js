import { CONFIG } from './config.js';
import { jaccardSimilarity } from './utils/fuzzyMatch.js';
export function scanMarketsByPlatform(marketsByPlatform) {
    const allMarkets = Object.values(marketsByPlatform).flat();
    return [...scanIntraMarket(allMarkets), ...scanCrossPlatform(allMarkets)];
}
function scanIntraMarket(markets) {
    const results = [];
    for (const market of markets) {
        const impliedSum = market.outcomes.reduce((sum, o) => sum + o.price, 0);
        const deviationPct = Math.abs(impliedSum - 1) * 100;
        if (deviationPct < CONFIG.minIntraMarketDeviationPct)
            continue;
        const potentialProfitPct = impliedSum < 1 ? (1 - impliedSum) * 100 : (impliedSum - 1) * 100;
        results.push({
            type: 'intra-market',
            platform: market.platform,
            marketId: market.marketId,
            title: market.title,
            impliedSum,
            deviationPct,
            potentialProfitPct
        });
    }
    return results;
}
function scanCrossPlatform(markets) {
    const results = [];
    for (let i = 0; i < markets.length; i += 1) {
        for (let j = i + 1; j < markets.length; j += 1) {
            const a = markets[i];
            const b = markets[j];
            if (a.platform === b.platform)
                continue;
            const similarity = jaccardSimilarity(a.normalizedTitle, b.normalizedTitle);
            if (similarity < CONFIG.fuzzyTitleThreshold)
                continue;
            for (const outcomeA of a.outcomes) {
                const matching = b.outcomes.find((o) => o.normalizedLabel === outcomeA.normalizedLabel);
                if (!matching)
                    continue;
                const edgePct = Math.abs(outcomeA.price - matching.price) * 100;
                if (edgePct < CONFIG.minCrossPlatformEdgePct)
                    continue;
                results.push({
                    type: 'cross-platform',
                    titleA: a.title,
                    titleB: b.title,
                    platformA: a.platform,
                    platformB: b.platform,
                    marketIdA: a.marketId,
                    marketIdB: b.marketId,
                    outcomeLabel: outcomeA.label,
                    priceA: outcomeA.price,
                    priceB: matching.price,
                    edgePct
                });
            }
        }
    }
    return results;
}
