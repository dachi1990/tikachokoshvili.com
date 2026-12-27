// Writes dist/, the folder that goes online: everything in site/ and hosting/files/, plus one HTML
// file for each address, so that every link has its own title, description and share picture.
// Run it with "node hosting/build.mjs". It needs nothing but Node.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ORIGIN = 'https://tikachokoshvili.com';
const NAME = 'Tika Chokoshvili';
const ROLE = 'Architect and interior designer';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'site');
const dist = join(root, 'dist');

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The start of a text for a search result: whole sentences where they fit, otherwise cut after a word. */
function summary(text, limit = 160) {
  let end = 0;
  for (const { index, 0: mark } of text.matchAll(/[.!?](?=\s|$)/g)) {
    if (index + mark.length <= limit) end = index + mark.length;
  }
  if (end > limit / 2) return text.slice(0, end);
  return `${text.slice(0, limit - 1).replace(/[\s,;:]+\S*$/, '')}…`;
}

/** The pages of the site: address, title, description, share picture and the text without JavaScript. */
function pages(projects) {
  const list = projects.map((p) => `<li><a href="/${p.id}">${escape(p.name)}</a>, ${escape(p.type)}, ${escape(p.year)}</li>`).join('');
  return [
    {
      path: '',
      title: `${NAME}, architect and interior designer`,
      description: `Portfolio of ${NAME}, architect and interior designer in Tbilisi, Georgia.`,
      picture: 'home',
      text: `<h1>${NAME}</h1><p>${ROLE}, Tbilisi, Georgia</p><ul>${list}</ul>`,
    },
    {
      path: 'projects',
      title: `Projects, ${NAME}`,
      description: `Houses, apartments, showrooms and landscapes by ${NAME}, architect and interior designer in Tbilisi.`,
      picture: 'home',
      text: `<h1>Projects</h1><ul>${list}</ul>`,
    },
    ...projects.map((p) => ({
      path: p.id,
      title: `${p.name}, ${NAME}`,
      description: summary(`${p.type}, ${p.place}, ${p.year}. ${p.text.join(' ')}`),
      picture: p.id,
      text: `<h1>${escape(p.name)}</h1><p>${[p.type, p.place, p.year].map(escape).join(', ')}</p>${p.text.map((t) => `<p>${escape(t)}</p>`).join('')}<p><a href="/projects">All projects</a></p>`,
    })),
  ];
}

/** The page of the site with its own head and its own text without JavaScript. */
function render(template, page) {
  const url = `${ORIGIN}/${page.path}`;
  const picture = `${ORIGIN}/share/${page.picture}.jpg`;
  const head = [
    `<link rel="canonical" href="${url}">`,
    `<link rel="icon" href="/icon.svg" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${NAME}">`,
    `<meta property="og:title" content="${escape(page.title)}">`,
    `<meta property="og:description" content="${escape(page.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${picture}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ];
  const swap = (html, pattern, value) => {
    if (!pattern.test(html)) throw new Error(`site/index.html has no ${pattern}`);
    return html.replace(pattern, () => value);
  };
  let html = template.replace(/<meta name="claude:[^>]*>\n?/g, '');
  html = swap(html, /<meta charset="utf-8">/, '<meta charset="utf-8">\n<base href="/">');
  html = swap(html, /<title>.*?<\/title>/s, `<title>${escape(page.title)}</title>`);
  html = swap(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${escape(page.description)}">`);
  html = swap(html, /<noscript>.*?<\/noscript>/s, `<noscript>${page.text}</noscript>`);
  return swap(html, /<\/head>/, `${head.join('\n')}\n</head>`);
}

await rm(dist, { recursive: true, force: true });
await cp(site, dist, { recursive: true });
await cp(join(root, 'hosting/files'), dist, { recursive: true });

const template = await readFile(join(site, 'index.html'), 'utf8');
const projects = vm.runInNewContext(`${await readFile(join(site, 'js/projects.js'), 'utf8')};PROJECTS`);
const all = pages(projects);
for (const page of all) {
  if (!existsSync(join(dist, `share/${page.picture}.jpg`))) throw new Error(`hosting/files/share/${page.picture}.jpg is missing`);
  const file = join(dist, `${page.path || 'index'}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, render(template, page));
}

const urls = all.map((page) => `  <url><loc>${ORIGIN}/${page.path}</loc></url>`).join('\n');
await writeFile(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`dist/ is ready: ${all.length} pages`);
