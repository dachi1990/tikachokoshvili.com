// Writes dist/, the folder that goes online: everything in site/ and hosting/files/, plus one HTML
// file for each address in English and Georgian, so that every link has its own title, description
// and share picture. Run it with "node hosting/build.mjs". It needs nothing but Node.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ORIGIN = 'https://tikachokoshvili.com';
const LANGUAGES = [
  { code: 'en', label: 'English', locale: 'en_US', folder: '', fonts: [] },
  { code: 'ka', label: 'ქართული', locale: 'ka_GE', folder: 'ka', fonts: ['noto-serif-georgian', 'noto-sans-georgian'] },
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'site');
const dist = join(root, 'dist');

const template = await readFile(join(site, 'index.html'), 'utf8');
// The words of the site and the sizes of its pictures. A text is [English, Georgian].
const { UI, PROJECTS, ABOUT, CONTACT, CAPTIONS } = await data('content.js', 'UI,PROJECTS,ABOUT,CONTACT,CAPTIONS');
const { IMG, FILMS } = await data('sizes.js', 'IMG,FILMS');

async function data(file, names) {
  return vm.runInNewContext(`${await readFile(join(site, 'js', file), 'utf8')};({${names}})`);
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const address = (language, id) => `/${[language.folder, id].filter(Boolean).join('/')}`;

/** The start of a text for a search result: whole sentences where they fit, otherwise cut after a word. */
function summary(text, limit = 160) {
  let end = 0;
  for (const { index, 0: mark } of text.matchAll(/[.!?](?=\s|$)/g)) {
    if (index + mark.length <= limit) end = index + mark.length;
  }
  if (end > limit / 2) return text.slice(0, end);
  return `${text.slice(0, limit - 1).replace(/[\s,;:]+\S*$/, '')}…`;
}

/** All pages in one language: address, title, description, share picture and the text without JavaScript. */
function pages(language) {
  const index = LANGUAGES.indexOf(language);
  const t = (value) => (Array.isArray(value) ? value[index] : value);
  const name = t(UI.name);
  const home = language.folder ? `home-${language.code}` : 'home';
  const p = (...texts) => texts.map((text) => `<p>${escape(text)}</p>`).join('');
  const picture = (id) => {
    const [width, height, files] = IMG[id];
    if (FILMS[id]) {
      const sources = FILMS[id].map(([file, type]) => `<source src="${file}" type="${escape(type)}">`).join('');
      return `<video controls playsinline preload="none" poster="img/${id}-${files[0]}.webp" width="${width}" height="${height}" style="width:auto" aria-label="${escape(t(CAPTIONS[id]) ?? '')}">${sources}</video>`;
    }
    return `<img src="img/${id}-${files[Math.min(1, files.length - 1)]}.webp" width="${width}" height="${height}" alt="${escape(t(CAPTIONS[id]) ?? '')}" loading="lazy">`;
  };
  const facts = (project) => [t(project.type), t(project.place), project.year].join(', ');
  const list = PROJECTS.map((project) => `<p><a href="${address(language, project.id)}">${escape(t(project.name))}</a>, ${escape(t(project.type))}, ${project.year}</p>`).join('');
  const titled = (title) => `${title}, ${name}`;
  const role = index ? t(UI.role) : 'architect and interior designer';

  return [
    {
      id: '',
      title: `${name}, ${role}`,
      description: index ? `${name}, ${role}, ${t(UI.city)}.` : template.match(/<meta name="description" content="([^"]*)"/)[1],
      share: home,
      text: `<h1>${escape(name)}</h1>${p(`${t(UI.role)}, ${t(UI.city)}`)}${list}`,
    },
    {
      id: 'projects',
      title: titled(t(UI.projects)),
      description: summary(`${PROJECTS.map((project) => t(project.name)).join(', ')}.`),
      share: home,
      text: `<h1>${escape(t(UI.projects))}</h1>${list}`,
    },
    {
      id: 'about',
      title: titled(t(UI.about)),
      description: summary(t(ABOUT.lead)),
      share: home,
      text: `<h1>${escape(t(UI.about))}</h1>${p(t(ABOUT.lead), ...t(ABOUT.text))}${ABOUT.lists
        .map((part) => `<h3>${escape(t(part.head))}</h3>${part.line ? p(part.line.join(', ')) : part.items.map((item) => p(`${t(item.what)}, ${t(item.when)}`, ...(item.text ? [t(item.text)] : []))).join('')}`)
        .join('')}`,
    },
    {
      id: 'contact',
      title: titled(t(UI.contact)),
      description: `${name}, ${role}. ${t(CONTACT.text)}`,
      share: home,
      text: `<h1>${escape(t(UI.contact))}</h1>${p(t(CONTACT.text))}<p><a href="mailto:${CONTACT.mail}">${CONTACT.mail}</a></p>`,
    },
    ...PROJECTS.map((project) => ({
      id: project.id,
      title: titled(t(project.name)),
      description: summary(`${facts(project)}. ${t(project.text).join(' ')}`),
      share: project.id,
      text: `<h1>${escape(t(project.name))}</h1>${p(facts(project), ...t(project.text))}${project.pics.flat().map(picture).join('')}`,
    })),
  ];
}

const print = (hash) => hash.digest('hex').slice(0, 10);

/** One print of all pictures together, because the scripts put the names of the pictures together themselves. */
const pictures = createHash('sha256');
for (const name of (await readdir(join(site, 'img'))).sort()) pictures.update(name).update(await readFile(join(site, 'img', name)));
const pictureVersion = print(pictures);

/** Adds ?v= with a print of the content to every local style, script, font, film and picture, so browsers can keep them for good. */
async function stamp(text) {
  const files = new Set(Array.from(text.matchAll(/(?<=["'(/])(?:css|js|lib|fonts|film)\/[\w.-]+(?=["')])/g), ([file]) => file));
  for (const file of files) {
    const version = print(createHash('sha256').update(await readFile(join(dist, file))));
    text = text.replaceAll(file, `${file}?v=${version}`);
  }
  return text.replaceAll('.webp', `.webp?v=${pictureVersion}`);
}

/** The page of the site with its own head and, for browsers without JavaScript, its own text. */
function render(language, page) {
  const url = ORIGIN + address(language, page.id);
  const other = LANGUAGES.find((l) => l !== language);
  const name = UI.name[LANGUAGES.indexOf(language)];
  const head = [
    `<link rel="canonical" href="${url}">`,
    ...LANGUAGES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${address(l, page.id)}">`),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${address(LANGUAGES[0], page.id)}">`,
    ...language.fonts.map((font) => `<link rel="preload" href="fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>`),
    `<link rel="icon" href="/icon.svg" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escape(name)}">`,
    `<meta property="og:locale" content="${language.locale}">`,
    `<meta property="og:locale:alternate" content="${other.locale}">`,
    `<meta property="og:title" content="${escape(page.title)}">`,
    `<meta property="og:description" content="${escape(page.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${ORIGIN}/share/${page.share}.jpg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ];
  if (!page.id) {
    head.push(`<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name,
      alternateName: UI.name[LANGUAGES.indexOf(other)],
      jobTitle: UI.role[LANGUAGES.indexOf(language)],
      url,
      address: { '@type': 'PostalAddress', addressLocality: 'Tbilisi', addressCountry: 'GE' },
    })}</script>`);
  }
  const menu = ['about', 'projects', 'contact'].map((id) => `<a href="${address(language, id)}">${escape(UI[id][LANGUAGES.indexOf(language)])}</a>`).join('');
  const plain = `<noscript><main class="all"><header><b><a href="${address(language, '')}">${escape(name)}</a></b>${menu}<a href="${address(other, page.id)}" lang="${other.code}">${other.label}</a></header><section>${page.text}</section></main></noscript>`;

  const swap = (html, pattern, value) => {
    if (!pattern.test(html)) throw new Error(`site/index.html has no ${pattern}`);
    return html.replace(pattern, () => value);
  };
  let html = template.replace(/<meta name="claude:[^>]*>\n?/g, '');
  // "plain" is the look for browsers that cannot show the site. The first script takes it away again.
  html = swap(html, /<html lang="en">/, `<html lang="${language.code}" class="plain">`);
  html = swap(html, /<meta charset="utf-8">/, `<meta charset="utf-8">\n<script>document.documentElement.classList.remove('plain')</script>\n<base href="/">`);
  html = swap(html, /<title>.*?<\/title>/s, `<title>${escape(page.title)}</title>`);
  html = swap(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${escape(page.description)}">`);
  html = swap(html, /<body>/, `<body>\n${plain}`);
  return swap(html, /<\/head>/, `${head.join('\n')}\n</head>`);
}

await rm(dist, { recursive: true, force: true });
await cp(site, dist, { recursive: true });
await cp(join(root, 'hosting/files'), dist, { recursive: true });

// Scripts and styles first: the pages carry a print of what is in them.
const parts = (await Promise.all(['js', 'css'].map(async (folder) => (await readdir(join(dist, folder))).map((name) => join(folder, name))))).flat();
for (const file of [...parts, '404.html'].map((name) => join(dist, name))) {
  await writeFile(file, await stamp(await readFile(file, 'utf8')));
}

const urls = [];
for (const language of LANGUAGES) {
  for (const page of pages(language)) {
    if (!existsSync(join(dist, `share/${page.share}.jpg`))) throw new Error(`hosting/files/share/${page.share}.jpg is missing`);
    const file = join(dist, language.folder, `${page.id || 'index'}.html`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, await stamp(render(language, page)));
    const versions = LANGUAGES.map((l) => `<xhtml:link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${address(l, page.id)}"/>`).join('');
    urls.push(`  <url><loc>${ORIGIN}${address(language, page.id)}</loc>${versions}</url>`);
  }
}

await writeFile(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`dist/ is ready: ${urls.length} pages`);
