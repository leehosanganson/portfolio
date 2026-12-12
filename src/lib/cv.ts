// Experience and education come from the public cv-latex repo, so the CV
// stays the single source of truth. A fetch failure fails the build on
// purpose: the previous image keeps serving instead of a page with no CV.
const RAW = 'https://raw.githubusercontent.com/leehosanganson/cv-latex/main';

export interface Entry {
  org: string;
  title: string;
  tag?: string;
  start: string;
  end: string;
}

async function raw(path: string): Promise<string> {
  const res = await fetch(`${RAW}/${path}`);
  if (!res.ok) throw new Error(`cv-latex ${path}: ${res.status}`);
  return res.text();
}

const clean = (s: string) =>
  s.replace(/\\textbf\{(.*?)\}/g, '$1').replace(/\\([&%$#_])/g, '$1')
   .replace(/[{}~]/g, '').replace(/\s+/g, ' ').trim();

// "JUN 2024 -- PRESENT" -> ["2024", "now"]
function years(range: string): [string, string] {
  const [from, to = from] = range.split(/\s*--\s*/);
  const y = (s: string) => (/present/i.test(s) ? 'now' : s.match(/\d{4}/)?.[0] ?? s);
  return [y(from), y(to)];
}

async function section(name: 'experience' | 'education'): Promise<Entry[]> {
  const index = await raw(`sections/${name}.tex`);
  const files = [...index.matchAll(/\\input\{(.*?)\}/g)].map((m) => m[1]);
  return Promise.all(
    files.map(async (file) => {
      const tex = await raw(file.endsWith('.tex') ? file : `${file}.tex`);
      const m = tex.match(/\\resumeSubheading\s*\{(.*?)\}\s*\{(.*?)\}\s*\{(.*?)\}\s*\{(.*?)\}/s);
      if (!m) throw new Error(`cv-latex ${file}: no \\resumeSubheading`);
      const [, org, dates, title] = m;
      const [start, end] = years(dates);
      // "MSc in X, \textbf{Distinction} (80.51\%)" -> title "MSc in X", tag "Distinction"
      const tag = title.match(/\\textbf\{(.*?)\}/)?.[1];
      return {
        org: clean(org),
        title: clean(tag ? title.split(/,\s*\\textbf/)[0] : title),
        tag,
        start,
        end,
      };
    }),
  );
}

export const getExperience = () => section('experience');
export const getEducation = () => section('education');
