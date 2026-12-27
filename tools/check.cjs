// Checks the built website before it goes online.
//
//   node tools/check.cjs [folder for screenshots] [project id]
//
// First the words and pictures: every text in both languages, every picture with its files and its caption.
// Then it builds dist/ and a browser opens every kind of page on a desktop and a phone size, in English and Georgian, presses the
// buttons of the project, goes back, switches the language, plays the film, and tries an address that does not
// exist and a browser without JavaScript. Give the id of the project that was changed to see that one.
// It takes about a minute and ends with "all good" or a list of what is wrong.
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const shots = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'website-check'));
fs.mkdirSync(shots, { recursive: true });

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png', xml: 'text/xml', txt: 'text/plain', mp4: 'video/mp4', webm: 'video/webm' };
const SIZES = { desktop: { viewport: { width: 1440, height: 807 } }, phone: { ...devices['iPhone 13'], deviceScaleFactor: 1 } };
const problems = [];

const read = (file, names) => vm.runInNewContext(`${fs.readFileSync(path.join(root, 'site/js', file), 'utf8')};({${names}})`);
const { UI, PROJECTS, ABOUT, CONTACT, CAPTIONS } = read('content.js', 'UI,PROJECTS,ABOUT,CONTACT,CAPTIONS');
const { IMG, FILMS } = read('sizes.js', 'IMG,FILMS');
const PROJECT = process.argv[3] || PROJECTS[1].id;
const film = PROJECTS.find((project) => project.pics.flat().some((name) => FILMS[name]));
const FILM = film && { id: film.id, at: film.pics.findIndex((name) => FILMS[name]) };

/** What a browser would not notice: a missing translation, caption, file or address. */
function words() {
  const filled = (text) => (Array.isArray(text) ? text.length > 0 && text.every(filled) : typeof text === 'string' && text.trim() !== '');
  const both = (text, where) => {
    const right = Array.isArray(text) && text.length === 2 && text.every(filled) && Array.isArray(text[0]) === Array.isArray(text[1]);
    if (!right) problems.push(`${where} needs a text in English and in Georgian`);
    else if (Array.isArray(text[0]) && text[0].length !== text[1].length) problems.push(`${where} has a different number of paragraphs in English and Georgian`);
  };
  const ids = PROJECTS.map((project) => project.id);
  for (const id of ids) {
    if (!/^[a-z0-9]+$/.test(id) || ['projects', 'about', 'contact', 'ka', 'home'].includes(id)) problems.push(`"${id}" cannot be the address of a project`);
    if (ids.indexOf(id) !== ids.lastIndexOf(id)) problems.push(`"${id}" is there twice`);
  }
  for (const [name, text] of Object.entries(UI)) both(text, `UI.${name}`);
  both(ABOUT.lead, 'ABOUT.lead');
  both(ABOUT.text, 'ABOUT.text');
  both(CONTACT.text, 'CONTACT.text');
  for (const part of ABOUT.lists) {
    both(part.head, 'A heading in ABOUT.lists');
    for (const item of part.items || []) for (const key of ['what', 'when', 'text']) if (key !== 'text' || item.text) both(item[key], `ABOUT.lists, ${part.head[0]}, ${key}`);
  }
  for (const project of PROJECTS) {
    for (const key of ['name', 'type', 'place', 'text', 'area', 'scope']) if (project[key] || !['area', 'scope'].includes(key)) both(project[key], `${project.id}, ${key}`);
    if (!Array.isArray(project.pos) || project.pos.length !== 4 || !project.pos.every((n) => n >= 0 && n <= 1)) problems.push(`${project.id}, pos needs four numbers from 0 to 1`);
    if (typeof project.pics[0] !== 'string') problems.push(`${project.id}: the first picture has to stand alone`);
    for (const name of project.pics.flat()) {
      if (!IMG[name]) problems.push(`${project.id}: ${name} is not in site/js/sizes.js`);
      else for (const width of IMG[name][2]) if (!fs.existsSync(path.join(root, 'site/img', `${name}-${width}.webp`))) problems.push(`site/img/${name}-${width}.webp is missing`);
      both(CAPTIONS[name], `CAPTIONS, ${name}`);
    }
  }
}

/** Serves dist/ the way Vercel does: /about is about.html, /ka is ka/index.html, anything else is 404.html. */
const server = http.createServer((request, response) => {
  const address = decodeURIComponent(request.url.split('?')[0]).replace(/(.)\/$/, '$1');
  const found = [address === '/' ? '/index.html' : address, `${address}.html`, `${address}/index.html`]
    .map((name) => path.join(dist, name))
    .find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
  const file = found || path.join(dist, '404.html');
  const type = { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream', 'accept-ranges': 'bytes' };
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range || ''); // films are asked for in parts
  if (found && range) {
    const { size } = fs.statSync(file);
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    response.writeHead(206, { ...type, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
    fs.createReadStream(file, { start, end }).pipe(response);
    return;
  }
  response.writeHead(found ? 200 : 404, type);
  fs.createReadStream(file).pipe(response);
});

async function walk(browser, origin, size, language) {
  const name = `${size}-${language}`;
  const prefix = language === 'ka' ? '/ka' : '';
  const options = { ...SIZES[size], locale: language === 'ka' ? 'ka-GE' : 'en-US' };
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on('pageerror', (error) => problems.push(`${name}: ${error.message}`));
  page.on('console', (message) => message.type() === 'error' && problems.push(`${name}: ${message.text()}`));
  page.on('response', (response) => response.status() >= 400 && problems.push(`${name}: ${response.status()} for ${response.url().replace(origin, '')}`));

  const ready = () => page.waitForFunction(() => window.Step && Site.ready, null, { timeout: 40000 });
  const pass = (seconds) => page.evaluate((s) => Step(s, 0.12), seconds); // ?test lets us move time by hand
  const shot = (what) => page.screenshot({ path: path.join(shots, `${name}-${what}.png`) });
  const expect = async (step, address, state, lang = language) => {
    const now = await page.evaluate(() => ({ address: location.pathname, state: Site.state, lang: document.documentElement.lang, title: document.title, busy: Site.busy }));
    const right = now.address === address && now.state === state && now.lang === lang && !now.busy;
    console.log(`${right ? 'ok   ' : 'WRONG'} ${name} ${step}: ${now.address}, ${now.state}, ${now.lang}, ${now.title}`);
    if (!right) problems.push(`${name} ${step}: expected ${address}, ${state}, ${lang}`);
  };

  await page.goto(`${origin}/?test`);
  await ready();
  await page.evaluate(async () => { Site.clock = Site.t0 + Site.line.len + 6; await Step(0.2, 0.1); }); // to the end of the opening
  await pass(1);
  await expect('open', prefix || '/', 'home');
  await shot('home');
  for (const [to, address, state] of [['projects', '/projects', 'ring'], [PROJECT, `/${PROJECT}`, 'project']]) {
    await page.evaluate((id) => { Site.go(id); }, to);
    await pass(5);
    await expect(`go to ${to}`, prefix + address, state);
    if (state === 'ring') await shot('ring');
  }
  await page.goBack();
  await pass(5);
  await expect('back', `${prefix}/projects`, 'ring');
  for (const [address, state] of [['/about', 'about'], ['/contact', 'contact'], [`/${PROJECT}`, 'project']]) {
    await page.goto(`${origin}${prefix}${address}?test`);
    await ready();
    await pass(4.5);
    await expect(`open ${address}`, prefix + address, state);
    await shot(state);
  }
  // The buttons of the project, with a real mouse: nothing may lie over them.
  const press = async (button) => {
    const place = await page.evaluate((selector) => {
      const element = document.querySelector(selector);
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const [x, y] = [(left + right) / 2, (top + bottom) / 2];
      return { x, y, free: element.contains(document.elementFromPoint(x, y)) };
    }, button);
    if (!place.free) problems.push(`${name}: something lies over the button ${button}`);
    await page.mouse.click(place.x, place.y);
    await pass(2.6);
  };
  const told = () => page.evaluate(() => Boolean(Site.told));
  await press('.tell');
  if (!(await told())) problems.push(`${name}: "About this project" does not open the text`);
  await shot('text');
  await press('.tell');
  if (await told()) problems.push(`${name}: "Back to the picture" does not close the text`);

  const other = language === 'ka' ? 'en' : 'ka';
  await page.evaluate((l) => { Site.speak(l === 'ka' ? 1 : 0); }, other);
  await pass(1);
  await expect('other language', `${other === 'ka' ? '/ka' : ''}/${PROJECT}`, 'project', other);

  // The film: it has to arrive, play by itself, and stop when one goes on.
  if (FILM) {
    await page.goto(`${origin}${prefix}/${FILM.id}?test`);
    await ready();
    await pass(4);
    for (let i = 0; i < FILM.at; i += 1) {
      await page.evaluate(() => { Site.step(1); });
      await pass(3);
    }
    const watch = () => page.evaluate(async () => {
      const video = document.querySelector('video');
      for (let i = 0; i < 80 && Film.on && !(video.currentTime > 0.2); i += 1) await new Promise((r) => { setTimeout(r, 100); });
      return { on: Boolean(Film.on), time: video.currentTime, paused: video.paused, file: video.currentSrc.split('/').pop() };
    });
    const playing = await watch();
    await pass(0.3);
    await shot('film');
    await page.evaluate(() => { Site.step(1); });
    await pass(3);
    const after = await watch();
    const right = playing.on && !playing.paused && playing.time > 0.2 && /\?v=/.test(playing.file) && !after.on;
    console.log(`${right ? 'ok   ' : 'WRONG'} ${name} film: ${JSON.stringify(playing)}`);
    if (!right) problems.push(`${name} film: ${JSON.stringify({ playing, after })}`);
  }
  await context.close();

  const visitor = await browser.newContext(options);
  const missing = await visitor.newPage();
  const answer = await missing.goto(`${origin}${prefix}/nothing-here`);
  const way = await missing.locator('a').getAttribute('href');
  if (answer.status() !== 404 || way !== (prefix || '/')) problems.push(`${name}: the page for unknown addresses is wrong (${answer.status()}, ${way})`);
  await missing.screenshot({ path: path.join(shots, `${name}-404.png`) });
  await visitor.close();

  const reader = await browser.newContext({ ...options, javaScriptEnabled: false });
  const plain = await reader.newPage();
  await plain.goto(`${origin}${prefix}/${PROJECT}`);
  await plain.screenshot({ path: path.join(shots, `${name}-without-javascript.png`) });
  await reader.close();
}

words();
if (problems.length) {
  console.log(`${problems.length} problems in the words or pictures:\n${problems.join('\n')}`);
  process.exit(1);
}
execFileSync('node', [path.join(root, 'hosting/build.mjs')], { stdio: 'inherit' });
server.listen(0, async () => {
  const origin = `http://tikachokoshvili.com:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP tikachokoshvili.com 127.0.0.1', '--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    // All four at once: time is moved by hand, so a slow computer changes nothing in the result.
    await Promise.all(Object.keys(SIZES).flatMap((size) => ['en', 'ka'].map((language) => walk(browser, origin, size, language))));
  } catch (error) {
    problems.push(error.message.split('\n')[0]);
  }
  await browser.close();
  server.close();
  console.log(problems.length ? `\n${problems.length} problems:\n${problems.join('\n')}` : `\nall good, screenshots are in ${shots}`);
  process.exitCode = problems.length ? 1 : 0;
});
