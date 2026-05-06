"use client";

import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Eye,
  Flame,
  Gauge,
  Github,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { demoRadar } from "@/lib/demo-data";
import type { RadarCard, RadarResponse, RiskLevel } from "@/lib/types";

const chains = ["solana", "base", "ethereum", "bsc", "arbitrum", "polygon"] as const;

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const number = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function formatAge(listedAt?: number) {
  if (!listedAt) return "fresh";
  const seconds = Math.max(0, Math.floor(Date.now() / 1000) - listedAt);
  if (seconds < 3600) return `${Math.max(1, Math.floor(seconds / 60))}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function shortAddress(address: string) {
  if (address.length <= 14) return address;
  return `${address.slice(0, 6)}...${address.slice(-5)}`;
}

function riskTone(risk: RiskLevel) {
  if (risk === "low") return "low";
  if (risk === "medium") return "medium";
  return "high";
}

function scoreLabel(score: number) {
  if (score >= 86) return "Snipe watch";
  if (score >= 72) return "Strong watch";
  if (score >= 55) return "Needs review";
  return "High caution";
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="metric">
      <Icon aria-hidden="true" size={16} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TokenMark({ token }: { token: RadarCard }) {
  if (token.logoURI) {
    return <img className="token-mark" src={token.logoURI} alt="" />;
  }
  return <div className="token-mark fallback">{token.symbol.slice(0, 2).toUpperCase()}</div>;
}

function RadarCardView({
  token,
  watched,
  onWatch,
}: {
  token: RadarCard;
  watched: boolean;
  onWatch: (address: string) => void;
}) {
  const birdeyeUrl = `https://birdeye.so/token/${token.address}?chain=${token.chain}`;

  return (
    <article className="token-card">
      <div className="token-top">
        <TokenMark token={token} />
        <div className="token-title">
          <div>
            <h3>{token.symbol}</h3>
            <p>{token.name}</p>
          </div>
          <span className={`risk ${riskTone(token.riskLevel)}`}>{token.riskLevel} risk</span>
        </div>
      </div>

      <div className="score-row">
        <div>
          <span className="score-label">{scoreLabel(token.score)}</span>
          <strong>{token.score}</strong>
        </div>
        <div className="score-track" aria-label={`Score ${token.score} out of 100`}>
          <span style={{ width: `${token.score}%` }} />
        </div>
      </div>

      <div className="metric-grid">
        <Metric icon={Gauge} label="Liquidity" value={token.liquidity ? money.format(token.liquidity) : "n/a"} />
        <Metric icon={Activity} label="24h vol" value={token.volume24h ? money.format(token.volume24h) : "n/a"} />
        <Metric
          icon={Flame}
          label="24h move"
          value={token.priceChange24h === undefined ? "n/a" : `${token.priceChange24h.toFixed(1)}%`}
        />
        <Metric icon={Eye} label="Holders" value={token.holderCount ? number.format(token.holderCount) : "n/a"} />
      </div>

      <div className="reason-list">
        {token.reasons.map((reason) => (
          <div key={reason}>
            <CheckCircle2 aria-hidden="true" size={15} />
            <span>{reason}</span>
          </div>
        ))}
      </div>

      <div className="token-footer">
        <code>{shortAddress(token.address)}</code>
        <span>{formatAge(token.listedAt)}</span>
      </div>

      <div className="card-actions">
        <button type="button" className={watched ? "icon-button active" : "icon-button"} onClick={() => onWatch(token.address)} title="Toggle watchlist">
          <Star aria-hidden="true" size={17} />
        </button>
        <a className="icon-button" href={birdeyeUrl} target="_blank" rel="noreferrer" title="Open on Birdeye">
          <ArrowUpRight aria-hidden="true" size={17} />
        </a>
      </div>
    </article>
  );
}

export function Dashboard() {
  const [chain, setChain] = useState<(typeof chains)[number]>("solana");
  const [limit, setLimit] = useState(8);
  const [meme, setMeme] = useState(true);
  const [query, setQuery] = useState("");
  const [data, setData] = useState<RadarResponse>(demoRadar);
  const [loading, setLoading] = useState(false);
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    const saved = window.localStorage.getItem("sharpscout-watchlist");
    return saved ? (JSON.parse(saved) as string[]) : [];
  });

  const loadRadar = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    const params = new URLSearchParams({ chain, limit: String(limit), meme: String(meme) });
    const response = await fetch(`/api/radar?${params.toString()}`, { signal });
    const payload = (await response.json()) as RadarResponse;
    setData(payload);
    setLoading(false);
  }, [chain, limit, meme]);

  useEffect(() => {
    const controller = new AbortController();
    loadRadar(controller.signal).catch((error) => {
      if (error instanceof Error && error.name !== "AbortError") setLoading(false);
    });
    return () => controller.abort();
  }, [loadRadar]);

  useEffect(() => {
    window.localStorage.setItem("sharpscout-watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  const filteredCards = useMemo(() => {
    const cards = data?.cards ?? [];
    const needle = query.trim().toLowerCase();
    if (!needle) return cards;
    return cards.filter((card) =>
      [card.name, card.symbol, card.address].some((value) => value.toLowerCase().includes(needle)),
    );
  }, [data, query]);

  const topCard = filteredCards[0];
  const lowRiskCount = filteredCards.filter((card) => card.riskLevel === "low").length;
  const totalLiquidity = filteredCards.reduce((sum, card) => sum + (card.liquidity ?? 0), 0);
  const avgScore = filteredCards.length
    ? Math.round(filteredCards.reduce((sum, card) => sum + card.score, 0) / filteredCards.length)
    : 0;

  function toggleWatch(address: string) {
    setWatchlist((current) =>
      current.includes(address) ? current.filter((item) => item !== address) : [address, ...current].slice(0, 12),
    );
  }

  async function copyPost() {
    const text = `I built SharpScout for the @birdeye_data #BirdeyeAPI Sprint 3 bounty: a live new-token radar combining new listings, trending rank, token security, and market data into one risk-aware watchlist.`;
    await navigator.clipboard.writeText(text);
  }

  return (
    <main>
      <section className="hero-band">
        <nav className="topbar">
          <div className="brand">
            <span><Sparkles aria-hidden="true" size={18} /></span>
            <strong>SharpScout</strong>
          </div>
          <div className="top-actions">
            <a href="https://docs.birdeye.so" target="_blank" rel="noreferrer">
              Birdeye Docs
            </a>
            <a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub">
              <Github aria-hidden="true" size={18} />
            </a>
          </div>
        </nav>

        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Birdeye Data Sprint 3 build</span>
            <h1>Find fresh tokens before the crowd catches up.</h1>
            <p>
              SharpScout combines Birdeye new listings, trending rank, security checks, and market quality into a
              ranked radar for early onchain opportunities.
            </p>
            <div className="hero-actions">
              <button type="button" onClick={() => loadRadar()} disabled={loading}>
                {loading ? <Loader2 className="spin" aria-hidden="true" size={18} /> : <RefreshCw aria-hidden="true" size={18} />}
                Refresh radar
              </button>
              <button type="button" className="secondary" onClick={copyPost}>
                <Copy aria-hidden="true" size={18} />
                Copy X post
              </button>
            </div>
          </div>

          <div className="live-panel">
            <div className="panel-head">
              <span className={data?.mode === "live" ? "status live" : "status demo"} />
              <strong>{data?.mode === "live" ? "Live Birdeye feed" : "Demo mode ready"}</strong>
            </div>
            <div className="signal-stack">
              <div>
                <span>Top signal</span>
                <strong>{topCard ? `${topCard.symbol} / ${topCard.score}` : "Scanning"}</strong>
              </div>
              <div>
                <span>Clean watches</span>
                <strong>{lowRiskCount}</strong>
              </div>
              <div>
                <span>API calls</span>
                <strong>{data?.callsUsed ?? 0}</strong>
              </div>
            </div>
            {data?.error ? (
              <div className="error-strip">
                <AlertTriangle aria-hidden="true" size={16} />
                <span>{data.error}. Showing demo data so the app remains usable.</span>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="control-band">
        <div className="controls">
          <div className="search-wrap">
            <Search aria-hidden="true" size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search token or address" />
          </div>
          <div className="segmented">
            {chains.map((item) => (
              <button key={item} type="button" className={chain === item ? "selected" : ""} onClick={() => setChain(item)}>
                {item}
              </button>
            ))}
          </div>
          <label className="toggle">
            <input type="checkbox" checked={meme} onChange={(event) => setMeme(event.target.checked)} />
            <span>meme listings</span>
          </label>
          <label className="range">
            <span>{limit} tokens</span>
            <input type="range" min="3" max="12" value={limit} onChange={(event) => setLimit(Number(event.target.value))} />
          </label>
        </div>
      </section>

      <section className="summary-band">
        <div className="summary-grid">
          <Metric icon={Target} label="Average score" value={String(avgScore)} />
          <Metric icon={ShieldCheck} label="Lower risk" value={String(lowRiskCount)} />
          <Metric icon={Zap} label="Total liquidity" value={money.format(totalLiquidity)} />
          <Metric icon={Star} label="Watchlist" value={String(watchlist.length)} />
        </div>
      </section>

      <section className="radar-band">
        <div className="section-head">
          <div>
            <span className="eyebrow">ranked opportunities</span>
            <h2>Radar feed</h2>
          </div>
          <p>Score blends liquidity, volume, holder concentration, authority signals, and trend rank.</p>
        </div>

        {loading ? (
          <div className="loading-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="skeleton" key={index} />
            ))}
          </div>
        ) : (
          <div className="token-grid">
            {filteredCards.map((token) => (
              <RadarCardView key={token.address} token={token} watched={watchlist.includes(token.address)} onWatch={toggleWatch} />
            ))}
          </div>
        )}
      </section>

      <section className="build-band">
        <div className="build-grid">
          <div>
            <span className="eyebrow">technical receipt</span>
            <h2>Built for the Birdeye API rubric</h2>
            <p>
              The server route fans out across Birdeye data sources, normalizes inconsistent token fields, and returns a
              compact decision layer the frontend can refresh quickly.
            </p>
          </div>
          <div className="endpoint-list">
            {(data?.endpoints ?? []).map((endpoint) => (
              <code key={endpoint}>{endpoint}</code>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
