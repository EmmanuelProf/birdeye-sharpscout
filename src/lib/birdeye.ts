import { demoRadar } from "@/lib/demo-data";
import { scoreToken } from "@/lib/scoring";
import type { RadarCard, RadarResponse } from "@/lib/types";

const BASE_URL = "https://public-api.birdeye.so";
const ENDPOINTS = [
  "/defi/v2/tokens/new_listing",
  "/defi/token_trending",
  "/defi/token_security",
  "/defi/v3/token/market-data",
];

type UnknownRecord = Record<string, unknown>;

type FetchOptions = {
  chain: string;
  limit: number;
  meme: boolean;
};

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" ? (value as UnknownRecord) : {};
}

function asArray(value: unknown): UnknownRecord[] {
  if (!Array.isArray(value)) return [];
  return value.map(asRecord);
}

function firstString(source: UnknownRecord, keys: string[], fallback = "") {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return fallback;
}

function firstNumber(source: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function firstBoolean(source: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      if (value.toLowerCase() === "true") return true;
      if (value.toLowerCase() === "false") return false;
    }
  }
  return undefined;
}

function unwrapList(payload: unknown) {
  const root = asRecord(payload);
  const data = asRecord(root.data);
  return asArray(data.items).concat(asArray(data.tokens), asArray(root.items), asArray(root.tokens));
}

function getApiKey() {
  return process.env.BIRDEYE_API_KEY?.trim();
}

async function birdeyeGet(path: string, chain: string, params: Record<string, string | number | boolean>) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Missing BIRDEYE_API_KEY");

  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      "X-API-KEY": apiKey,
      "x-chain": chain,
    },
    next: { revalidate: 20 },
  });

  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}`);
  }

  return response.json() as Promise<unknown>;
}

function normalizeListing(item: UnknownRecord, chain: string): RadarCard {
  const address = firstString(item, ["address", "token_address", "mint", "tokenAddress"], "unknown");
  const partial: Partial<RadarCard> = {
    address,
    chain,
    symbol: firstString(item, ["symbol", "token_symbol"], "TOKEN"),
    name: firstString(item, ["name", "token_name"], "New Token"),
    logoURI: firstString(item, ["logoURI", "logo_uri", "icon"], ""),
    listedAt: firstNumber(item, ["listed_at", "listing_time", "created_at", "createdAt", "blockUnixTime"]),
    liquidity: firstNumber(item, ["liquidity", "liquidityUsd", "liquidity_usd"]),
    volume24h: firstNumber(item, ["v24hUSD", "volume24h", "volume_24h_usd", "volume24hUSD"]),
    priceChange24h: firstNumber(item, ["priceChange24hPercent", "price_change_24h_percent", "priceChange24h"]),
    marketCap: firstNumber(item, ["mc", "marketCap", "market_cap"]),
    holderCount: firstNumber(item, ["holder", "holderCount", "holder_count"]),
  };
  return { ...partial, ...scoreToken(partial) } as RadarCard;
}

function enrichWithMarket(card: RadarCard, payload: unknown): RadarCard {
  const data = asRecord(asRecord(payload).data);
  const partial: Partial<RadarCard> = {
    ...card,
    liquidity: firstNumber(data, ["liquidity", "liquidityUsd", "liquidity_usd"]) ?? card.liquidity,
    volume24h: firstNumber(data, ["v24hUSD", "volume24h", "volume_24h_usd"]) ?? card.volume24h,
    priceChange24h: firstNumber(data, ["priceChange24hPercent", "price_change_24h_percent"]) ?? card.priceChange24h,
    marketCap: firstNumber(data, ["mc", "marketCap", "market_cap"]) ?? card.marketCap,
  };
  return { ...partial, ...scoreToken(partial) } as RadarCard;
}

function enrichWithSecurity(card: RadarCard, payload: unknown): RadarCard {
  const data = asRecord(asRecord(payload).data);
  const top10HolderPercent =
    firstNumber(data, ["top10HolderPercent", "top10_holder_percent", "top_10_holder_percent"]) ??
    firstNumber(data, ["top10HolderBalancePercent"]);
  const partial: Partial<RadarCard> = {
    ...card,
    holderCount: firstNumber(data, ["holder", "holderCount", "holder_count"]) ?? card.holderCount,
    top10HolderPercent,
    ownerRenounced: firstBoolean(data, ["ownerRenounced", "owner_renounced", "is_renounced"]) ?? card.ownerRenounced,
    mintAuthorityDisabled:
      firstBoolean(data, ["mintAuthorityDisabled", "mint_authority_disabled", "non_mintable"]) ??
      card.mintAuthorityDisabled,
    freezeAuthorityDisabled:
      firstBoolean(data, ["freezeAuthorityDisabled", "freeze_authority_disabled", "freezeable"]) === false ||
      card.freezeAuthorityDisabled,
  };
  return { ...partial, ...scoreToken(partial) } as RadarCard;
}

function trendingRanks(payload: unknown) {
  const map = new Map<string, number>();
  unwrapList(payload).forEach((item, index) => {
    const address = firstString(item, ["address", "token_address", "mint", "tokenAddress"]);
    if (address) map.set(address, index + 1);
  });
  return map;
}

async function enrichCard(card: RadarCard, chain: string) {
  const [security, market] = await Promise.allSettled([
    birdeyeGet("/defi/token_security", chain, { address: card.address }),
    birdeyeGet("/defi/v3/token/market-data", chain, { address: card.address }),
  ]);

  let next = card;
  if (security.status === "fulfilled") next = enrichWithSecurity(next, security.value);
  if (market.status === "fulfilled") next = enrichWithMarket(next, market.value);
  return next;
}

export async function getRadar({ chain, limit, meme }: FetchOptions): Promise<RadarResponse> {
  if (!getApiKey()) {
    return { ...demoRadar, chain, generatedAt: new Date().toISOString() };
  }

  try {
    const [listingsPayload, trendingPayload] = await Promise.all([
      birdeyeGet("/defi/v2/tokens/new_listing", chain, { limit, meme_platform_enabled: meme }),
      birdeyeGet("/defi/token_trending", chain, { limit: 20 }),
    ]);
    const rankMap = trendingRanks(trendingPayload);
    const baseCards = unwrapList(listingsPayload)
      .slice(0, limit)
      .map((item) => {
        const card = normalizeListing(item, chain);
        const partial: Partial<RadarCard> = { ...card, trendingRank: rankMap.get(card.address) };
        return { ...partial, ...scoreToken(partial) } as RadarCard;
      });

    const cards = await Promise.all(baseCards.map((card) => enrichCard(card, chain)));

    return {
      mode: "live",
      generatedAt: new Date().toISOString(),
      chain,
      callsUsed: 2 + cards.length * 2,
      endpoints: ENDPOINTS,
      cards: cards.sort((a, b) => b.score - a.score),
    };
  } catch (error) {
    return {
      ...demoRadar,
      chain,
      generatedAt: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Birdeye request failed",
    };
  }
}
