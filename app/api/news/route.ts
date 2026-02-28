import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import Parser from 'rss-parser';

export const revalidate = 1800; // 30 minutes

const RSS_SOURCES = [
  { name: 'Hacker News', url: 'https://news.ycombinator.com/rss' },
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
];

const parser = new Parser();

async function summarizeArticle(
  client: Anthropic,
  title: string,
  description: string,
): Promise<string> {
  const response = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `Summarize this tech news in 2-3 sentences for a busy professional: ${title} ${description}`,
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === 'text');
  return textBlock?.text ?? '';
}

export async function GET() {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      {
        error: 'Missing API key',
        message:
          'ANTHROPIC_API_KEY is not set. Copy .env.local.example to .env.local and add your key from https://console.anthropic.com/',
      },
      { status: 500 },
    );
  }

  const client = new Anthropic();

  // Fetch both RSS feeds in parallel
  const feedResults = await Promise.all(
    RSS_SOURCES.map(async (source) => {
      const res = await fetch(source.url, {
        next: { revalidate: 1800 },
      });
      const xml = await res.text();
      const feed = await parser.parseString(xml);
      return { source: source.name, items: feed.items.slice(0, 5) };
    })
  );

  // Flatten items, preserving source name
  const allItems = feedResults.flatMap(({ source, items }) =>
    items.map((item) => ({ source, item }))
  );

  // Summarize all items in parallel
  const results = await Promise.all(
    allItems.map(async ({ source, item }) => {
      const title = item.title ?? '';
      const description = item.contentSnippet ?? item.content ?? '';
      const summary = await summarizeArticle(client, title, description);

      return {
        source,
        title,
        summary,
        url: item.link ?? '',
        publishedAt: item.pubDate ?? item.isoDate ?? '',
      };
    })
  );

  return NextResponse.json(results);
}
