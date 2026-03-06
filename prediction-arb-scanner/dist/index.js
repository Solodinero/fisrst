import chalk from 'chalk';
import { CONFIG } from './config.js';
import { KalshiFetcher } from './platforms/KalshiFetcher.js';
import { ManifoldFetcher } from './platforms/ManifoldFetcher.js';
import { PolymarketFetcher } from './platforms/PolymarketFetcher.js';
import { PredictItFetcher } from './platforms/PredictItFetcher.js';
import { reportToConsole, writeJsonReport } from './reporter.js';
import { scanMarketsByPlatform } from './scanner.js';
function assertNodeVersion() {
    const major = Number(process.versions.node.split('.')[0]);
    if (major < 18) {
        throw new Error(`Node >=18 is required; detected ${process.versions.node}`);
    }
}
const fetchers = [new PolymarketFetcher(), new KalshiFetcher(), new ManifoldFetcher(), new PredictItFetcher()];
let scansCompleted = 0;
let totalDiscrepancies = 0;
let shuttingDown = false;
async function runScan() {
    const start = Date.now();
    console.log(chalk.blue('\n===== prediction-arb-scanner ====='));
    console.log(chalk.gray(`Platforms: ${fetchers.map((f) => f.platform).join(', ')}`));
    console.log(chalk.gray(`Thresholds: intra>=${CONFIG.minIntraMarketDeviationPct}% cross>=${CONFIG.minCrossPlatformEdgePct}% fuzz>=${CONFIG.fuzzyTitleThreshold}`));
    const settled = await Promise.allSettled(fetchers.map(async (fetcher) => ({
        platform: fetcher.platform,
        markets: await fetcher.fetchMarkets()
    })));
    const marketsByPlatform = {};
    for (const result of settled) {
        if (result.status === 'fulfilled') {
            marketsByPlatform[result.value.platform] = result.value.markets;
            console.log(chalk.green(`✔ ${result.value.platform}: ${result.value.markets.length} markets`));
        }
        else {
            console.error(chalk.red(`✖ fetch failure: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`));
        }
    }
    const discrepancies = scanMarketsByPlatform(marketsByPlatform);
    totalDiscrepancies += discrepancies.length;
    scansCompleted += 1;
    reportToConsole(discrepancies);
    const reportPath = await writeJsonReport(discrepancies);
    const durationMs = Date.now() - start;
    console.log(chalk.gray(`Report written: ${reportPath}`));
    console.log(chalk.gray(`Scan duration: ${(durationMs / 1000).toFixed(2)}s`));
}
function attachSignalHandlers(intervalHandle) {
    const shutdown = (signal) => {
        if (shuttingDown)
            return;
        shuttingDown = true;
        clearInterval(intervalHandle);
        console.log(chalk.yellow(`\nReceived ${signal}. Graceful shutdown initiated.`));
        console.log(chalk.yellow(`Scans completed: ${scansCompleted}; total discrepancies reported: ${totalDiscrepancies}`));
        process.exit(0);
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
}
async function main() {
    assertNodeVersion();
    await runScan();
    const intervalHandle = setInterval(() => {
        if (shuttingDown)
            return;
        runScan().catch((error) => {
            console.error(chalk.red(`scan loop error: ${error instanceof Error ? error.message : String(error)}`));
        });
    }, CONFIG.scanIntervalMs);
    attachSignalHandlers(intervalHandle);
}
main().catch((error) => {
    console.error(chalk.red(`Fatal startup error: ${error instanceof Error ? error.message : String(error)}`));
    process.exit(1);
});
