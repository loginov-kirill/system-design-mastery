// Writes one static HTML file per route into dist/ after `vite build`.
//
// Every file gets its own <title>, description, canonical, OpenGraph and Twitter tags, a
// LearningResource JSON-LD block, and a static shell inside #root: heading, description and
// links to related labs. Crawlers, link unfurlers and AI bots that do not run JavaScript read
// real content instead of an empty <div>. React replaces the shell as soon as it mounts.
//
// The catalog is loaded from the app's own modules, so titles and lab order never drift
// from what the SPA renders.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');
const ROOT_PLACEHOLDER = '<div id="root"></div>';

if (!fs.existsSync(templatePath)) {
  console.error('Missing dist/index.html. Run vite build first.');
  process.exit(1);
}

const templateHtml = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Fails the build when a tag is missing from the template, so a markup change in index.html
// can never silently ship pages that all share the home page meta.
function replaceTag(html, pattern, replacement, label) {
  if (!pattern.test(html)) {
    throw new Error(`prerender: could not find ${label} in dist/index.html`);
  }
  return html.replace(pattern, () => replacement);
}

async function loadCatalog() {
  const vite = await createServer({
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const [{ labsData }, { topics }, seo] = await Promise.all([
      vite.ssrLoadModule('/src/data/labsData.jsx'),
      vite.ssrLoadModule('/src/components/topics.jsx'),
      vite.ssrLoadModule('/src/lib/seo.js'),
    ]);
    const metaByPath = new Map(labsData.map((lab) => [lab.link, lab]));

    // Curriculum order, the same one the sidebar and the Prev/Next bar use.
    const groups = topics
      .map((group) => ({
        name: group.shortCategory,
        labs: group.items
          .filter((item) => !item.disabled && metaByPath.has(item.path))
          .map((item) => {
            const meta = metaByPath.get(item.path);
            return {
              path: item.path,
              title: meta.title,
              desc: meta.desc,
              tags: meta.tags || [],
              category: group.shortCategory,
            };
          }),
      }))
      .filter((group) => group.labs.length > 0);

    return { groups, labs: groups.flatMap((group) => group.labs), seo };
  } finally {
    await vite.close();
  }
}

function linkList(labs) {
  return `<ul>${labs
    .map((lab) => `<li><a href="${lab.path}">${escapeHtml(lab.title)}</a></li>`)
    .join('')}</ul>`;
}

function renderShell({ eyebrow, heading, desc, status, indexHtml }) {
  return `<div id="root"><div class="sb-shell" data-prerendered-shell>
      <main class="sb-shell-hero">
        <p class="sb-shell-eyebrow">${escapeHtml(eyebrow)}</p>
        <h1>${escapeHtml(heading)}</h1>
        <p class="sb-shell-desc">${escapeHtml(desc)}</p>
        <p class="sb-shell-status"><span class="sb-shell-dot"></span><span>${escapeHtml(status)}</span></p>
        <noscript><p class="sb-shell-desc">The simulations run in your browser and need JavaScript turned on.</p></noscript>
      </main>
      <nav class="sb-shell-index" aria-label="Curriculum">${indexHtml}</nav>
    </div></div>`;
}

function labIndexHtml(lab, labs, groups) {
  const position = labs.findIndex((item) => item.path === lab.path);
  const neighbours = [labs[position - 1], labs[position + 1]].filter(Boolean);
  const siblings = groups
    .find((group) => group.name === lab.category)
    .labs.filter((item) => item.path !== lab.path);

  const sections = [];
  if (neighbours.length > 0) {
    sections.push(`<h2>Continue the curriculum</h2>${linkList(neighbours)}`);
  }
  if (siblings.length > 0) {
    sections.push(`<h2>More in ${escapeHtml(lab.category)}</h2>${linkList(siblings)}`);
  }
  sections.push(
    `<h2>SystemBlocks</h2><ul><li><a href="/">All ${labs.length} interactive labs</a></li><li><a href="/whiteboard">Architecture Whiteboard</a></li></ul>`
  );
  return sections.join('');
}

function fullIndexHtml(groups) {
  return (
    groups.map((group) => `<h2>${escapeHtml(group.name)}</h2>${linkList(group.labs)}`).join('') +
    '<h2>Tools</h2><ul><li><a href="/whiteboard">Architecture Whiteboard</a></li></ul>'
  );
}

function labJsonLd(lab, url) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: lab.title,
    description: lab.desc,
    url,
    learningResourceType: 'Interactive simulation',
    educationalUse: 'Self study',
    isAccessibleForFree: true,
    inLanguage: 'en',
    about: lab.category,
    keywords: lab.tags.join(', '),
    isPartOf: { '@type': 'WebApplication', name: 'SystemBlocks', url: 'https://systemblocks.dev' },
    author: { '@type': 'Person', name: 'Kirill Login', url: 'https://solotounicorn.com' },
  };
  // "<" is escaped so no title or tag can ever close the script element early.
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

function renderPage({ title, twitterTitle, desc, url, shell, jsonLd }) {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(desc);

  let html = templateHtml;
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`, '<title>');
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${safeDesc}" />`,
    'meta description'
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${url}" />`,
    'og:url'
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${safeTitle}" />`,
    'og:title'
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${safeDesc}" />`,
    'og:description'
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(twitterTitle)}" />`,
    'twitter:title'
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    'twitter:description'
  );
  html = replaceTag(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${url}" />`,
    'canonical link'
  );
  if (jsonLd) {
    html = replaceTag(html, /<\/head>/, `  ${jsonLd}\n  </head>`, '</head>');
  }
  return withShell(html, shell);
}

function withShell(html, shell) {
  if (!html.includes(ROOT_PLACEHOLDER)) {
    throw new Error(`prerender: could not find ${ROOT_PLACEHOLDER} in dist/index.html`);
  }
  return html.replace(ROOT_PLACEHOLDER, () => shell);
}

function writeRoute(routePath, html) {
  const outFile = path.join(distDir, `${routePath.replace(/^\//, '')}.html`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
}

const { groups, labs, seo } = await loadCatalog();
if (labs.length === 0) {
  throw new Error('prerender: the lab catalog is empty');
}

for (const lab of labs) {
  const url = seo.canonicalUrl(lab.path);
  writeRoute(
    lab.path,
    renderPage({
      title: seo.labPageTitle(lab.title),
      twitterTitle: `${lab.title}: Interactive Simulator`,
      desc: lab.desc,
      url,
      jsonLd: labJsonLd(lab, url),
      shell: renderShell({
        eyebrow: lab.category,
        heading: lab.title,
        desc: lab.desc,
        status: 'Loading interactive simulator...',
        indexHtml: labIndexHtml(lab, labs, groups),
      }),
    })
  );
}

writeRoute(
  '/whiteboard',
  renderPage({
    title: seo.WHITEBOARD_TITLE,
    twitterTitle: seo.WHITEBOARD_TITLE,
    desc: seo.WHITEBOARD_DESC,
    url: seo.canonicalUrl('/whiteboard'),
    shell: renderShell({
      eyebrow: 'Architecture Whiteboard',
      heading: 'System Design Whiteboard Sandbox',
      desc: seo.WHITEBOARD_DESC,
      status: 'Loading whiteboard...',
      indexHtml: fullIndexHtml(groups),
    }),
  })
);

// The home page keeps the template's own meta tags and only gains the shell.
// It is written last because every other route is rendered from the untouched template.
fs.writeFileSync(
  templatePath,
  withShell(
    templateHtml,
    renderShell({
      eyebrow: 'SystemBlocks.dev',
      heading: 'Master System Design through live simulations',
      desc: seo.DEFAULT_DESC,
      status: 'Loading simulator...',
      indexHtml: fullIndexHtml(groups),
    })
  ),
  'utf8'
);

console.log(
  `Prerendered SEO meta and static shells for ${labs.length + 2} routes in dist/ (${labs.length} labs, whiteboard, home)`
);
