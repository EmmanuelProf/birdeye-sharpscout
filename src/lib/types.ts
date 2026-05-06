export type RiskLevel = "low" | "medium" | "high";

export type RadarCard = {
  address: string;
  symbol: string;
  name: string;
  chain: string;
  logoURI?: string;
  listedAt?: number;
  liquidity?: number;
  volume24h?: number;
  priceChange24h?: number;
  marketCap?: number;
  holderCount?: number;
  top10HolderPercent?: number;
  ownerRenounced?: boolean;
  mintAuthorityDisabled?: boolean;
  freezeAuthorityDisabled?: boolean;
  trendingRank?: number;
  score: number;
  riskLevel: RiskLevel;
  reasons: string[];
};

export type RadarResponse = {
  mode: "live" | "demo";
  generatedAt: string;
  chain: string;
  callsUsed: number;
  endpoints: string[];
  cards: RadarCard[];
  error?: string;
};
