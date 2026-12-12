const USER = 'leehosanganson';
const DAYS = 30;

export interface Project {
  name: string;
  url: string;
  description: string;
  commits: number;
  capped: boolean;
  latest?: { message: string; date: Date; url: string };
}

interface ApiCommit {
  html_url: string;
  author: { type?: string; login?: string } | null;
  commit: { message: string; author: { name: string; date: string } };
}

const headers: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub ${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

// Automated commits (dependency bots, CI-generated CV PDFs) say nothing about the work.
const isBot = (c: ApiCommit) =>
  c.author?.type === 'Bot' ||
  /\[bot\]|renovate|dependabot|github-actions/i.test(c.commit.author.name) ||
  /^(GitHub Action:|chore\(deps\))/i.test(c.commit.message);

// "Add Goals: track progress (#514)\n\nbody" -> "Add Goals: track progress"
const headline = (msg: string) => msg.split('\n')[0].replace(/\s*\(#\d+\)$/, '');

export async function getProjects(limit = 3): Promise<Project[]> {
  try {
    const repos = await gh<any[]>(`/users/${USER}/repos?sort=pushed&per_page=20&type=owner`);
    const since = new Date(Date.now() - DAYS * 864e5).toISOString();
    const recent = repos.filter((r) => !r.fork && !r.archived && !r.private).slice(0, limit);

    return await Promise.all(
      recent.map(async (r): Promise<Project> => {
        const commits = (await gh<ApiCommit[]>(`/repos/${USER}/${r.name}/commits?since=${since}&per_page=100`))
          .filter((c) => !isBot(c));
        const last = commits[0];
        return {
          name: r.name,
          url: r.html_url,
          description: r.description ?? '',
          commits: commits.length,
          capped: commits.length >= 100,
          latest: last && {
            message: headline(last.commit.message),
            date: new Date(last.commit.author.date),
            url: last.html_url,
          },
        };
      }),
    );
  } catch (err) {
    // Activity is a nice-to-have: render the rest of the page rather than fail the build.
    console.warn('[github] skipped:', err);
    return [];
  }
}
