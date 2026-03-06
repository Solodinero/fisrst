import chalk from 'chalk';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CONFIG } from './config.js';
import type { Discrepancy } from './types.js';

export function reportToConsole(discrepancies: Discrepancy[]): void {
  console.log(chalk.cyan('\n================== ARB OPPORTUNITIES =================='));
  if (discrepancies.length === 0) {
    console.log(chalk.green('No discrepancies found.'));
    return;
  }

  for (const item of discrepancies) {
    if (item.type === 'intra-market') {
      console.log(
        chalk.yellow(
          `[INTRA] ${item.platform} | ${item.title} | implied=${item.impliedSum.toFixed(4)} | deviation=${item.deviationPct.toFixed(2)}% | potential=${item.potentialProfitPct.toFixed(2)}%`
        )
      );
    } else {
      console.log(
        chalk.magenta(
          `[CROSS] ${item.platformA} vs ${item.platformB} | ${item.outcomeLabel} | edge=${item.edgePct.toFixed(2)}%\n  A: ${item.titleA}\n  B: ${item.titleB}`
        )
      );
    }
  }
}

export async function writeJsonReport(discrepancies: Discrepancy[]): Promise<string> {
  await mkdir(CONFIG.outputDirectory, { recursive: true });
  const timestamp = new Date().toISOString().replace(/:/g, '-');
  const path = join(CONFIG.outputDirectory, `scan-${timestamp}.json`);
  await writeFile(path, JSON.stringify({ timestamp: new Date().toISOString(), discrepancies }, null, 2), 'utf8');
  return path;
}
