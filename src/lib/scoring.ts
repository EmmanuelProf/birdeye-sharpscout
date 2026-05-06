import type { RadarCard, RiskLevel } from "@/lib/types";

function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}

function hasCleanAuthority(card: Partial<RadarCard>) {
  return card.ownerRenounced || card.mintAuthorityDisabled || card.freezeAuthorityDisabled;
}

export function scoreToken(card: Partial<RadarCard>): Pick<RadarCard, "score" | "riskLevel" | "reasons"> {
  const liquidity = card.liquidity ?? 0;
  const volume = card.volume24h ?? 0;
  const top10 = card.top10HolderPercent ?? 100;
  const rank = card.trendingRank ?? 999;
  const change = card.priceChange24h ?? 0;

  let score = 30;
  const reasons: string[] = [];

  if (liquidity >= 150000) {
    score += 22;
    reasons.push("Deep liquidity for a fresh listing");
  } else if (liquidity >= 50000) {
    score += 14;
    reasons.push("Liquidity is strong enough for a first watch");
  } else {
    score -= 8;
    reasons.push("Liquidity is still thin");
  }

  if (volume >= 250000) {
    score += 18;
    reasons.push("Heavy 24h volume confirms attention");
  } else if (volume >= 75000) {
    score += 10;
    reasons.push("Early volume is meaningful");
  }

  if (top10 <= 25) {
    score += 16;
    reasons.push("Top holders are not overly concentrated");
  } else if (top10 <= 45) {
    score += 4;
    reasons.push("Holder concentration deserves monitoring");
  } else {
    score -= 20;
    reasons.push("Top holder concentration is elevated");
  }

  if (hasCleanAuthority(card)) {
    score += 12;
    reasons.push("Security flags look comparatively clean");
  } else {
    score -= 18;
    reasons.push("Authority checks are not clean yet");
  }

  if (rank <= 10) {
    score += 14;
    reasons.push("Trending inside the top 10");
  } else if (rank <= 30) {
    score += 7;
    reasons.push("Appearing in the trending set");
  }

  if (change > 120) {
    score -= 8;
    reasons.push("Momentum is hot enough to demand caution");
  } else if (change > 15) {
    score += 6;
    reasons.push("Positive price momentum");
  } else if (change < -25) {
    score -= 6;
    reasons.push("Price is fading quickly");
  }

  const finalScore = clamp(Math.round(score));
  let riskLevel: RiskLevel = "high";
  if (finalScore >= 78) riskLevel = "low";
  else if (finalScore >= 55) riskLevel = "medium";

  return {
    score: finalScore,
    riskLevel,
    reasons: reasons.slice(0, 3),
  };
}
