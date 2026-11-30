import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');
const labsDataPath = path.join(rootDir, 'src', 'data', 'labsData.jsx');
const topicsPath = path.join(rootDir, 'src', 'components', 'topics.jsx');

if (!fs.existsSync(templatePath)) {
  console.error('Missing dist/index.html — run vite build first.');
  process.exit(1);
}

const templateHtml = fs.readFileSync(templatePath, 'utf8');
const topicsSrc = fs.readFileSync(topicsPath, 'utf8');
const labsSrc = fs.readFileSync(labsDataPath, 'utf8');

const disabledPaths = new Set(
  [...topicsSrc.matchAll(/path:\s*'([^']+)',\s*disabled:\s*true/g)].map((m) => m[1])
);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function unescapeJsString(str) {
  return str.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

// Parse { title, desc, link } blocks from rawLabsData in labsData.jsx
const routes = [];
const objectBlocks = labsSrc.split(/\n\s*\{\s*\n/);
for (const block of objectBlocks) {
  const titleMatch = block.match(/title:\s*(['"])((?:\\.|(?!\1).)*)\1/);
  const descMatch = block.match(/desc:\s*\n?\s*(['"])((?:\\.|(?!\1).)*)\1/);
  const linkMatch = block.match(/link:\s*(['"])(\/learn\/[^'"]+)\1/);
  if (titleMatch && descMatch && linkMatch) {
    const link = linkMatch[2];
    if (!disabledPaths.has(link)) {
      const rawTitle = unescapeJsString(titleMatch[2]);
      const rawDesc = unescapeJsString(descMatch[2]);
      routes.push({
        routePath: link,
        pageTitle: `${rawTitle} — Interactive Simulator | SystemBlocks.dev`,
        twitterTitle: `${rawTitle} — Interactive Simulator`,
        pageDesc: rawDesc,
      });
    }
  }
}

routes.push({
  routePath: '/whiteboard',
  pageTitle: 'System Design Whiteboard Sandbox | SystemBlocks.dev',
  twitterTitle: 'System Design Whiteboard Sandbox | SystemBlocks.dev',
  pageDesc:
    'Design, simulate, and animate custom distributed system architectures with live packet flows in the SystemBlocks interactive whiteboard.',
});

let generatedCount = 0;

for (const r of routes) {
  const fullUrl = `https://systemblocks.dev${r.routePath}`;
  const safeTitle = escapeHtml(r.pageTitle);
  const safeTwTitle = escapeHtml(r.twitterTitle);
  const safeDesc = escapeHtml(r.pageDesc);

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:url" content="${fullUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${safeTwTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${fullUrl}" />`
    );

  const relClean = r.routePath.replace(/^\//, '');
  const outFile = path.join(distDir, `${relClean}.html`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
  generatedCount += 1;
}

console.log(`Prerendered unique SEO meta HTML for ${generatedCount} routes in dist/`);
