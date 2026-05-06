import { NextResponse } from "next/server";
import { getRadar } from "@/lib/birdeye";

const ALLOWED_CHAINS = new Set([
  "solana",
  "ethereum",
  "arbitrum",
  "avalanche",
  "bsc",
  "optimism",
  "polygon",
  "base",
  "zksync",
  "monad",
  "megaeth",
  "fogo",
  "aptos",
]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestedChain = url.searchParams.get("chain") ?? process.env.BIRDEYE_DEFAULT_CHAIN ?? "solana";
  const chain = ALLOWED_CHAINS.has(requestedChain) ? requestedChain : "solana";
  const rawLimit = Number(url.searchParams.get("limit") ?? 8);
  const limit = Math.min(12, Math.max(3, Number.isFinite(rawLimit) ? rawLimit : 8));
  const meme = url.searchParams.get("meme") !== "false";

  const data = await getRadar({ chain, limit, meme });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "public, s-maxage=20, stale-while-revalidate=40",
    },
  });
}
