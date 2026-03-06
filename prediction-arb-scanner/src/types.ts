import type { PlatformName } from './config.js';

export interface Outcome {
  id: string;
  label: string;
  normalizedLabel: string;
  price: number;
}

export interface NormalizedMarket {
  platform: PlatformName;
  marketId: string;
  title: string;
  normalizedTitle: string;
  url?: string;
  outcomes: Outcome[];
  volume?: number;
  liquidity?: number;
  endDate?: string;
}

export interface IntraMarketDiscrepancy {
  type: 'intra-market';
  platform: PlatformName;
  marketId: string;
  title: string;
  impliedSum: number;
  deviationPct: number;
  potentialProfitPct: number;
}

export interface CrossPlatformDiscrepancy {
  type: 'cross-platform';
  titleA: string;
  titleB: string;
  platformA: PlatformName;
  platformB: PlatformName;
  marketIdA: string;
  marketIdB: string;
  outcomeLabel: string;
  priceA: number;
  priceB: number;
  edgePct: number;
}

export type Discrepancy = IntraMarketDiscrepancy | CrossPlatformDiscrepancy;
