import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const routesFile = path.join(rootDir, 'src', 'routes.jsx');
const topicsFile = path.join(rootDir, 'src', 'components', 'topics.jsx');
const outFile = path.join(rootDir, 'public', 'sitemap.xml');

const topicsContent = fs.readFileSync(topicsFile, 'utf8');
const disabledPaths = new Set(
  [...topicsContent.matchAll(/path:\s*'([^']+)',\s*disabled:\s*true/g)].map((m) => m[1])
);

const content = fs.readFileSync(routesFile, 'utf8');
const labPaths = [...content.matchAll(/path="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((p) => p !== '*' && p !== '/' && p !== 'learn' && p !== 'whiteboard')
  .map((p) => `/learn/${p}`)
  .filter((p) => !disabledPaths.has(p));

const uniqueUrls = ['/', '/whiteboard', ...new Set(labPaths)];
const today = new Date().toISOString().split('T')[0];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniqueUrls
  .map(
    (url) => `  <url>
    <loc>https://systemblocks.dev${url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${url === '/' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${url === '/' ? '1.0' : url === '/whiteboard' ? '0.9' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

fs.writeFileSync(outFile, xml, 'utf8');
console.log(`Generated sitemap.xml with ${uniqueUrls.length} URLs at ${outFile}`);
