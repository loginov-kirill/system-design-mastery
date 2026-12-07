#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const HOST = 'systemblocks.dev';
const KEY = 'b7c3e91f4a284d609e12a5c8f3b0d471';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const sitemapPath = path.resolve(process.cwd(), 'public/sitemap.xml');
let urls = [`https://${HOST}/`];
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const matches = [...xml.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)].map((m) => m[1]);
  if (matches.length > 0) urls = matches;
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls.slice(0, 500),
  }),
});

console.log(`[IndexNow:systemblocks.dev] HTTP ${res.status} (${res.statusText}) for ${urls.length} URLs`);
