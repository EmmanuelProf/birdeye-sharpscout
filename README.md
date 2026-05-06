# SharpScout

SharpScout is a Birdeye-powered new-token radar built for the Superteam Earn Birdeye Data 4-Week BIP Competition, Sprint 3.

It helps traders and builders spot fresh launches worth reviewing by combining:

- new token listings from `/defi/v2/tokens/new_listing`
- breakout context from `/defi/token_trending`
- authority and holder risk from `/defi/token_security`
- liquidity, volume, market cap, and price movement from `/defi/v3/token/market-data`

The app ranks tokens with a transparent 0-100 score and explains the top reasons behind each watch signal.

## Why It Is Useful

Fresh listings are noisy. SharpScout turns the first few minutes of token data into a quick decision surface:

- Which tokens have enough liquidity to watch?
- Which launches are trending early?
- Which tokens have suspicious holder concentration or authority risk?
- Which tokens should go into a short watchlist before deeper manual review?

## Technical Depth

- Next.js App Router with a server API route at `/api/radar`
- Birdeye requests stay server-side so API keys are never exposed in the browser
- multi-endpoint fanout with a compact normalized response
- fallback demo mode when no key is configured, so the product remains reviewable
- local watchlist persisted in the browser
- cache headers tuned for fast refresh without hammering the API

## Running Locally

```bash
npm install
npm run dev
```

Create `.env` from `.env.example`:

```bash
BIRDEYE_API_KEY=your_birdeye_data_api_key_here
BIRDEYE_DEFAULT_CHAIN=solana
```

Open `http://localhost:3000`.

## Qualification Notes

The live radar uses 2 base calls plus 2 enrichment calls per token. A scan of 12 tokens uses about 26 Birdeye API calls, so two full scans are enough to exceed the 50-call contest qualification threshold.

## Submission Copy

Project name: SharpScout

Description: SharpScout is a live new-token radar that combines Birdeye new listings, trending tokens, token security, and market data into a risk-aware watchlist for early onchain discovery.

Endpoints used: `/defi/v2/tokens/new_listing`, `/defi/token_trending`, `/defi/token_security`, `/defi/v3/token/market-data`.

Suggested X post:

```text
I built SharpScout for the @birdeye_data #BirdeyeAPI Sprint 3 bounty: a live new-token radar combining new listings, trending rank, token security, and market data into one risk-aware watchlist.
```
