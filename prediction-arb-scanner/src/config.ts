export const CONFIG = {
  scanIntervalMs: 5 * 60 * 1000,
  requestTimeoutMs: 15_000,
  maxRetries: 4,
  initialRetryDelayMs: 700,
  maxRequestsPerSecond: 5,
  minIntraMarketDeviationPct: 1.0,
  minCrossPlatformEdgePct: 3.0,
  fuzzyTitleThreshold: 0.55,
  outputDirectory: './opportunities',
  platforms: ['polymarket', 'kalshi', 'manifold', 'predictit'] as const
} as const;

export type PlatformName = (typeof CONFIG.platforms)[number];
