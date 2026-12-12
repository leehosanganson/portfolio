import linkedin from '../data/linkedin.json';

export interface Post {
  title: string;
  url: string;
  date: Date;
  source: 'Medium' | 'LinkedIn';
}

const MEDIUM_FEED = 'https://medium.com/feed/@leehosanganson';

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[(.*?)\]\]>/s, '$1')
   .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
   .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

async function getMedium(): Promise<Post[]> {
  try {
    const res = await fetch(MEDIUM_FEED);
    if (!res.ok) throw new Error(`Medium feed: ${res.status}`);
    const xml = await res.text();
    return [...xml.matchAll(/<item>(.*?)<\/item>/gs)].map(([, item]) => {
      const tag = (name: string) => decode(item.match(new RegExp(`<${name}>(.*?)</${name}>`, 's'))?.[1] ?? '');
      return {
        title: tag('title'),
        url: tag('link').split('?')[0],
        date: new Date(tag('pubDate')),
        source: 'Medium' as const,
      };
    });
  } catch (err) {
    console.warn('[medium] skipped:', err);
    return [];
  }
}

// LinkedIn has no public feed. src/data/linkedin.json is appended by the
// content-writer skill whenever it publishes a LinkedIn post.
function getLinkedIn(): Post[] {
  return (linkedin as { title: string; url: string; date: string }[]).map((p) => ({
    ...p,
    date: new Date(p.date),
    source: 'LinkedIn' as const,
  }));
}

export async function getPosts(limit = 3): Promise<Post[]> {
  const posts = [...(await getMedium()), ...getLinkedIn()];
  return posts
    .filter((p) => p.title && p.url && !isNaN(p.date.getTime()))
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, limit);
}
