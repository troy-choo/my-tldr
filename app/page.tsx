'use client';

import { useState, useEffect, useCallback } from 'react';

interface NewsItem {
  source: string;
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
}

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function SourceBadge({ source }: { source: string }) {
  const isHN = source === 'Hacker News';
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-bold tracking-widest uppercase ${
        isHN
          ? 'bg-orange-500/15 text-orange-400'
          : 'bg-emerald-500/15 text-emerald-400'
      }`}
    >
      {isHN ? 'HN' : 'TC'}
    </span>
  );
}

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      className={`h-3.5 w-3.5 ${spinning ? 'animate-spin' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </svg>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="h-5 w-7 rounded bg-zinc-700" />
        <div className="h-3.5 w-20 rounded bg-zinc-800" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-zinc-700" />
        <div className="h-4 w-4/5 rounded bg-zinc-700" />
      </div>
      <div className="space-y-1.5 pt-1">
        <div className="h-3 w-full rounded bg-zinc-800" />
        <div className="h-3 w-full rounded bg-zinc-800" />
        <div className="h-3 w-2/3 rounded bg-zinc-800" />
      </div>
    </div>
  );
}

function NewsCard({ item }: { item: NewsItem }) {
  const ago = timeAgo(item.publishedAt);

  return (
    <article className="group rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-3 transition-colors hover:border-zinc-700">
      <div className="flex items-center gap-2.5">
        <SourceBadge source={item.source} />
        {ago && <span className="text-xs text-zinc-500">{ago}</span>}
      </div>

      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block font-semibold leading-snug text-zinc-100 transition-colors hover:text-white"
      >
        {item.title}
        <span className="ml-1.5 inline-block text-zinc-600 transition-colors group-hover:text-zinc-400">
          ↗
        </span>
      </a>

      <p className="text-sm leading-relaxed text-zinc-400">{item.summary}</p>
    </article>
  );
}

export default function Home() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState(false);

  const fetchNews = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(false);

    try {
      // Append timestamp on manual refresh to bypass browser cache
      const url = isRefresh ? `/api/news?t=${Date.now()}` : '/api/news';
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: NewsItem[] = await res.json();
      setNews(data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch news:', err);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  const updatedStr = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  const isWorking = loading || refreshing;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">

        {/* Header */}
        <header className="mb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-zinc-500">
                AI Digest
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                Today&apos;s Tech News
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                {updatedStr ? `Updated at ${updatedStr}` : 'Loading…'}
              </p>
            </div>

            <button
              onClick={() => fetchNews(true)}
              disabled={isWorking}
              className="mt-1 flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshIcon spinning={refreshing} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          <div className="mt-6 h-px bg-gradient-to-r from-zinc-700 via-zinc-700/50 to-transparent" />
        </header>

        {/* Feed */}
        <main>
          {error && !loading && (
            <div className="mb-6 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
              Failed to load news.{' '}
              <button
                onClick={() => fetchNews(true)}
                className="underline underline-offset-2 hover:text-red-300"
              >
                Try again
              </button>
            </div>
          )}

          <div className="space-y-4">
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))
            ) : news.length === 0 && !error ? (
              <p className="py-20 text-center text-sm text-zinc-500">
                No articles found.
              </p>
            ) : (
              news.map((item, i) => <NewsCard key={`${item.url}-${i}`} item={item} />)
            )}
          </div>
        </main>

        {/* Footer */}
        {!loading && (
          <footer className="mt-12 text-center text-xs text-zinc-700">
            Summaries generated by Claude · {new Date().getFullYear()}
          </footer>
        )}
      </div>
    </div>
  );
}
