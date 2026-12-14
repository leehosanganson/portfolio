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
  items: string[];
}

async function raw(path: string): Promise<string> {
  const res = await fetch(`${RAW}/${path}`);
  if (!res.ok) throw new Error(`cv-latex ${path}: ${res.status}`);
  return res.text();
}

// The compiled CV PDF, copied into the site so the link opens it in the browser.
export async function getCvPdf(): Promise<ArrayBuffer> {
  const res = await fetch(`${RAW}/ansonhosanglee_latest.pdf`);
  if (!res.ok) throw new Error(`cv-latex PDF: ${res.status}`);
  const pdf = await res.arrayBuffer();
  if (new TextDecoder().decode(pdf.slice(0, 5)) !== '%PDF-') throw new Error('cv-latex PDF: not a PDF');
  return pdf;
}

const clean = (s: string) =>
  s.replace(/\$\\times\$/g, '×').replace(/--/g, '–')
   .replace(/\\textbf\{(.*?)\}/g, '$1').replace(/\\([&%$#_])/g, '$1')
   .replace(/[{}~]/g, '').replace(/\s+/g, ' ').trim();

// "JUN 2024 -- PRESENT" -> ["2024", "now"]
function years(range: string): [string, string] {
  const [from, to = from] = range.split(/\s*--\s*/);
  const y = (s: string) => (/present/i.test(s) ? 'now' : s.match(/\d{4}/)?.[0] ?? s);
  return [y(from), y(to)];
}

// Bodies of every \resumeItem{...}, matching braces so nested commands survive.
function items(tex: string): string[] {
  const out: string[] = [];
  for (const m of tex.matchAll(/\\resumeItem\s*\{/g)) {
    let depth = 1;
    let i = m.index! + m[0].length;
    const start = i;
    for (; i < tex.length && depth > 0; i++) {
      if (tex[i] === '\\') i++;
      else if (tex[i] === '{') depth++;
      else if (tex[i] === '}') depth--;
    }
    out.push(clean(tex.slice(start, i - 1)));
  }
  return out;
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
        items: items(tex),
      };
    }),
  );
}

export const getExperience = () => section('experience');
export const getEducation = () => section('education');
