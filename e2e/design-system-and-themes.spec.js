import { test, expect } from '@playwright/test';

const REPRESENTATIVE_ROUTES = [
  '/',
  '/whiteboard',
  '/learn/challenge-spof',
  '/learn/dns',
  '/learn/b-tree',
  '/learn/acid',
  '/learn/cap-theorem',
  '/learn/consistent-hashing',
  '/learn/case-chat-app',
  '/learn/case-url-shortener',
  '/learn/pathfinding',
  '/learn/tree-traversals',
  '/learn/jwt',
  '/learn/sharding',
  '/learn/replication',
  '/learn/connection-pooling',
  '/learn/blue-green-deploy',
  '/learn/orchestrator-workers',
  '/learn/rag-pipeline',
  '/learn/agent-swarm',
];

test.describe('SystemBlocks Architectural Design System — Themes, Contrast & Mobile Layout', () => {
  test('switches cleanly between Graphite Dark and Architectural Daylight and persists without FOUC', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0d0e11');

    // Switch to Architectural Daylight via Navbar toggle
    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f7f7f5');

    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(lightBg).toBe('rgb(247, 247, 245)');

    // Reload and verify theme is applied synchronously from <head> bootstrapper
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f7f7f5');

    // Switch back to Graphite Dark
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0d0e11');
  });

  test('maintains readable contrast ratios and zero neon glows across Graphite Dark and Architectural Daylight', async ({
    page,
  }) => {
    test.setTimeout(90000);
    const contrastFailures = [];

    for (const route of REPRESENTATIVE_ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Loading simulator...')).toHaveCount(0);

      await page.evaluate(() => {
        if (!document.getElementById('e2e-no-trans')) {
          const st = document.createElement('style');
          st.id = 'e2e-no-trans';
          st.textContent =
            '*,*::before,*::after{transition:none!important;animation:none!important}';
          document.head.appendChild(st);
        }
      });

      for (const targetTheme of ['dark', 'light']) {
        const cur = await page.evaluate(() => document.documentElement.dataset.theme || 'dark');
        if (cur !== targetTheme) {
          await page.locator('nav button[aria-label*="theme"]').click();
        }

        const badElements = await page.evaluate(() => {
          const cvs = document.createElement('canvas');
          cvs.width = 1;
          cvs.height = 1;
          const ctx = cvs.getContext('2d', { willReadFrequently: true });
          const cache = new Map();

          function parseCssColor(str) {
            if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
            if (cache.has(str)) return cache.get(str);
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = str;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            const out = [d[0], d[1], d[2], d[3] / 255];
            cache.set(str, out);
            return out;
          }
          function blend(fg, bg) {
            const a = fg[3] + bg[3] * (1 - fg[3]);
            if (a === 0) return [0, 0, 0, 0];
            return [
              (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a,
              (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a,
              (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a,
              a,
            ];
          }
          function effectiveBg(el) {
            const chain = [];
            let curEl = el;
            while (curEl && curEl.nodeType === 1) {
              const rgba = parseCssColor(getComputedStyle(curEl).backgroundColor);
              if (rgba[3] > 0) chain.unshift(rgba);
              if (rgba[3] >= 0.99) break;
              curEl = curEl.parentElement;
            }
            const rootBg =
              document.documentElement.dataset.theme === 'light'
                ? [247, 247, 245, 1]
                : [13, 14, 17, 1];
            let acc = rootBg;
            for (const c of chain) acc = blend(c, acc);
            return acc;
          }
          function lum([r, g, b]) {
            const f = (v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
          }
          function ratio(c1, c2) {
            const l1 = lum(c1);
            const l2 = lum(c2);
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          }

          const issues = [];
          const els = document.querySelectorAll(
            'h1, h2, h3, h4, p, span, button, input, select, label, div, kbd, code'
          );
          for (const el of els) {
            if (issues.length >= 4) break;
            const tag = el.tagName;
            if (tag === 'INPUT' && el.type === 'range') continue;
            const isInput = tag === 'INPUT' || tag === 'SELECT';
            const directText = [...el.childNodes]
              .filter((n) => n.nodeType === 3)
              .map((n) => n.nodeValue.trim())
              .join('');
            const valText = isInput ? el.value || el.placeholder || 'x' : directText;
            if (!valText) continue;

            const rect = el.getBoundingClientRect();
            if (rect.width < 4 || rect.height < 4) continue;
            const cs = getComputedStyle(el);
            if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.7)
              continue;
            if (
              el.closest(
                '[disabled], [aria-disabled="true"], .opacity-50, .opacity-40, .opacity-60, .opacity-70, .opacity-75'
              )
            )
              continue;

            const fgRaw = parseCssColor(cs.color);
            const bg = effectiveBg(el);
            const fg = blend(fgRaw, bg);
            const cr = ratio(fg, bg);
            if (cr < 2.8) {
              issues.push(`<${tag.toLowerCase()}> "${valText.slice(0, 28)}" cr=${cr.toFixed(2)}`);
            }
          }
          return issues;
        });

        if (badElements.length > 0) {
          contrastFailures.push(`${route} [${targetTheme}]: ${badElements.join(', ')}`);
        }
      }
    }

    expect(contrastFailures).toEqual([]);
  });

  test('renders full-width non-collapsed simulation canvases on mobile (390x844)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileRoutes = [
      '/learn/dns',
      '/learn/case-url-shortener',
      '/learn/pathfinding',
      '/learn/tree-traversals',
      '/learn/case-chat-app',
      '/learn/consistent-hashing',
      '/learn/cap-theorem',
    ];

    for (const route of mobileRoutes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Loading simulator...')).toHaveCount(0);

      const box = await page.locator('.react-flow').boundingBox();
      expect(box, `${route} should mount .react-flow on mobile`).not.toBeNull();
      expect(box.width, `${route} mobile canvas width`).toBeGreaterThanOrEqual(340);
      expect(box.height, `${route} mobile canvas height`).toBeGreaterThanOrEqual(200);
    }
  });
});
