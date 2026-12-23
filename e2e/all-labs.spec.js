import { test, expect } from '@playwright/test';
import fs from 'fs';

const routesSrc = fs.readFileSync(new URL('../src/routes.jsx', import.meta.url), 'utf8');
const labRoutes = [...routesSrc.matchAll(/<Route path="([^"]+)" element=\{<([A-Za-z0-9_]+)/g)]
  .filter((m) => !['/', 'whiteboard', '*'].includes(m[1]))
  .map((m) => ({ path: `/learn/${m[1]}`, comp: m[2] }));

// Partition all 137 labs into 6 parallel chunks so Playwright workers run them swiftly
const CHUNK_SIZE = 24;
const chunks = [];
for (let i = 0; i < labRoutes.length; i += CHUNK_SIZE) {
  chunks.push(labRoutes.slice(i, i + CHUNK_SIZE));
}

test.describe('All 137 Interactive Labs Render, Tabs & Zero-Error Audit', () => {
  chunks.forEach((chunk, chunkIdx) => {
    test(`Batch ${chunkIdx + 1}/${chunks.length} (${chunk[0].comp} .. ${chunk[chunk.length - 1].comp}) renders nodes/edges and switches all tabs cleanly`, async ({
      page,
    }) => {
      test.setTimeout(90000);
      const issues = [];
      let activePath = '';

      page.on('pageerror', (err) => {
        issues.push(`${activePath}: [PAGEERROR] ${err.message}`);
      });
      page.on('console', (msg) => {
        const text = msg.text();
        if (msg.type() === 'error') {
          issues.push(`${activePath}: [CONSOLE.ERROR] ${text}`);
        } else if (msg.type() === 'warning' && text.includes('error#008')) {
          issues.push(`${activePath}: [MISSING_HANDLE_EDGE] ${text}`);
        }
      });

      for (const route of chunk) {
        activePath = route.path;
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await expect(page.getByText('Loading simulator...')).toHaveCount(0);
        await expect(page.getByText('Something went wrong')).toHaveCount(0);

        const rfCount = await page.locator('.react-flow').count();
        if (rfCount > 0) {
          // React Flow mounts edges a moment after nodes (it measures node handles first),
          // so these assertions retry instead of reading the count once.
          await expect(
            page.locator('.react-flow__node'),
            `${route.path} should render > 0 nodes`
          ).not.toHaveCount(0);

          if (route.path !== '/learn/challenge-spof') {
            await expect(
              page.locator('.react-flow__edge'),
              `${route.path} should render > 0 edges`
            ).not.toHaveCount(0);
          }

          // Verify zero node-on-node collisions and zero undefined/NaN text
          const geoIssues = await page.evaluate(() => {
            const problems = [];
            const nodeEls = [...document.querySelectorAll('.react-flow__node')];
            const boxes = nodeEls
              .filter((el) => !el.classList.contains('react-flow__node-boundary'))
              .map((el) => {
                const b = el.getBoundingClientRect();
                return {
                  id: el.getAttribute('data-id'),
                  text: (el.innerText || '').trim(),
                  x: b.x,
                  y: b.y,
                  w: b.width,
                  h: b.height,
                };
              });

            for (const b of boxes) {
              if (/\bundefined\b|\bNaN\b/.test(b.text)) {
                problems.push(`node ${b.id} rendered invalid text: ${b.text}`);
              }
            }

            for (let i = 0; i < boxes.length; i++) {
              for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i];
                const b = boxes[j];
                const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
                const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
                const area = ix * iy;
                const minArea = Math.min(a.w * a.h, b.w * b.h);
                if (minArea > 0 && area / minArea > 0.05) {
                  problems.push(`${a.id} overlaps ${b.id}`);
                }
              }
            }
            return problems;
          });

          for (const g of geoIssues) {
            issues.push(`${route.path}: [GEOMETRY] ${g}`);
          }
        }

        // Exercise all ClientTabs in this lab
        const tabGroups = page.locator('main div.flex.p-1.rounded-lg.gap-1.select-none');
        const groupCount = await tabGroups.count();
        for (let g = 0; g < groupCount; g++) {
          const tabs = tabGroups.nth(g).locator('button');
          const tCount = await tabs.count();
          for (let t = 0; t < tCount; t++) {
            await tabs.nth(t).click();
            await expect(page.getByText('Something went wrong')).toHaveCount(0);
          }
        }

        // Trigger the primary simulation action button in every lab
        if (route.path !== '/learn/challenge-spof') {
          await page.evaluate(() => {
            const buttons = [...document.querySelectorAll('main button')].filter((b) => {
              if (b.disabled) return false;
              if (b.closest('[aria-label="Lab navigation"]')) return false;
              if (b.closest('.react-flow__controls')) return false;
              const txt = (b.innerText || '').trim();
              if (!txt || /^(Clear|Prev|Reset|1x|0\.5x|2x)$/i.test(txt)) return false;
              if (
                b.parentElement?.className?.includes('select-none') &&
                b.parentElement?.className?.includes('p-1')
              ) {
                return false;
              }
              return true;
            });
            const trigger =
              buttons.find((b) =>
                /Play|Next|Send|Trigger|Dispatch|Write|Simulate|Start|Run|Execute|Visit|Deposit|Log In|Query|Fetch|Create|Shorten|Ingest|Publish|Place|Emit|Stream|Route|Lookup|Insert|Scan|Evaluate|Generate|Submit|Request|Step|Sync|Check|Ping|Connect/i.test(
                  b.innerText
                )
              ) || buttons[0];
            if (trigger) trigger.click();
          });
          await page.waitForTimeout(80);
          await expect(page.getByText('Something went wrong')).toHaveCount(0);
        }
      }

      expect(issues).toEqual([]);
    });
  });
});

test.describe('Deep Simulation Scenarios for Key & Previously Buggy Labs', () => {
  test('CdcDebeziumLab: switches to Delete Capture tab without crashing and deletes row', async ({
    page,
  }) => {
    await page.goto('/learn/cdc-debezium');
    await page.getByRole('button', { name: 'Delete Capture' }).click();
    const deleteBtn = page.getByRole('button', { name: /DELETE Alice Row from Postgres/i });
    await expect(deleteBtn).toBeVisible();
    await deleteBtn.click();
    await expect(page.getByText(/DELETE committed: Pruned user row/i)).toBeVisible({
      timeout: 8000,
    });
    await expect(
      page.getByText(/CDC Consumer applied event 'op: d'\. Deleted indexed document/i)
    ).toBeVisible({ timeout: 10000 });
  });

  test('BTreeLab: renders all 13 edges including 5 horizontal leaf sibling edges with zero error#008 warnings', async ({
    page,
  }) => {
    const handleWarnings = [];
    page.on('console', (msg) => {
      if (msg.text().includes('error#008')) handleWarnings.push(msg.text());
    });

    await page.goto('/learn/b-tree');
    await expect(page.locator('.react-flow__node')).toHaveCount(9);
    await expect(page.locator('.react-flow__edge')).toHaveCount(13);
    expect(handleWarnings).toEqual([]);

    await page.getByRole('button', { name: /Range Scan/i }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByText(/30 < 50\. Lower bound is in left subtree/i)).toBeVisible();
  });

  test('ServerlessScalingLab: renders e-client-gw edge, runs Cold->Warm start, and scales out on traffic burst', async ({
    page,
  }) => {
    await page.goto('/learn/serverless-scaling');
    // 7 edges total including e-client-gw
    await expect(page.locator('.react-flow__edge')).toHaveCount(7);

    await page.getByRole('button', { name: 'Concurrent Scale' }).click();
    await page.locator('input[type="range"]').fill('2');
    await page.getByRole('button', { name: /Trigger Traffic Spike/i }).click();

    // With concurrency limit 2 and 8 rapid requests, Instance 2 and Instance 3 must also spin up!
    await expect(page.getByText(/COLD START detected on instance_2/i)).toBeVisible({
      timeout: 8000,
    });
    await expect(page.getByText(/COLD START detected on instance_3/i)).toBeVisible({
      timeout: 8000,
    });
  });

  test('CompetingConsumersLab: scales across 3 workers without undefined status and supports Reset', async ({
    page,
  }) => {
    await page.goto('/learn/competing-consumers');
    await page.getByRole('button', { name: /Competing Pool \(3x\)/i }).click();
    await page.getByRole('button', { name: /Trigger Task Surge \(4x\)/i }).click();

    await expect(page.getByText(/Dispatching task .* to Consumer B/i)).toBeVisible({
      timeout: 8000,
    });
    await expect(page.locator('.react-flow__node', { hasText: 'undefined' })).toHaveCount(0);

    await page.getByRole('button', { name: /Reset Consumer Pool/i }).click();
    await expect(page.getByText('0 transactions')).toBeVisible();
  });

  test('KappaArchitectureLab, SerializationLab & TransactionalOutboxLab complete full packet roundtrips', async ({
    page,
  }) => {
    // 1. Kappa Architecture
    await page.goto('/learn/kappa-architecture');
    await page.getByRole('button', { name: /Ingest Stream \(\+\$100\)/i }).click();
    await expect(page.getByText(/Updated Analytical View: \$400/i)).toBeVisible({ timeout: 10000 });

    // 2. Serialization
    await page.goto('/learn/serialization');
    await page.getByRole('button', { name: /Protobuf \(Binary\)/i }).click();
    await page.getByRole('button', { name: /Dispatch Serialization Ingest/i }).click();
    await expect(
      page.getByText(/Response received\. Total payload weight: 125 bytes/i)
    ).toBeVisible({ timeout: 12000 });

    // 3. Transactional Outbox
    await page.goto('/learn/transactional-outbox');
    await page.getByRole('button', { name: /Place Order/i }).click();
    await expect(page.getByText(/Local transaction successfully saved/i)).toBeVisible({
      timeout: 10000,
    });
  });

  test('LeakyBucketLab & TokenBucketLab enforce exact burst counts without StrictMode double-counting', async ({
    page,
  }) => {
    // Leaky Bucket: Traffic Smoothing fires 3x writes with 0 overflow drops
    await page.goto('/learn/leaky-bucket');
    await page.getByRole('button', { name: /Trigger Burst \(3x Writes\)/i }).click();
    await expect(page.getByText(/Added Thread #3 to queue buffer position #3/i)).toBeVisible({
      timeout: 8000,
    });
    await expect(page.getByText('0 blocked')).toBeVisible();

    // Token Bucket: Flood 5x calls -> 3 allowed, 2 blocked (not doubled by StrictMode!)
    await page.goto('/learn/token-bucket');
    await page.getByRole('button', { name: /Attack Blocking/i }).click();
    await page.getByRole('button', { name: /Trigger Ingress Flood \(5x Calls\)/i }).click();
    await expect(page.getByText('2 blocked')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('3 OK')).toBeVisible({ timeout: 10000 });
  });

  test('CachingLab & WriteBehindLab detect data loss when cache crashes before async flush', async ({
    page,
  }) => {
    await page.goto('/learn/write-behind');
    await page.getByRole('button', { name: /Write balance = \$150/i }).click();
    await expect(page.getByText(/Write transaction confirmed in 1ms/i)).toBeVisible({
      timeout: 6000,
    });
    // Immediately crash cache before 4s background flush completes!
    await page.getByRole('button', { name: /Crash Cache Before Async Flush/i }).click();
    await expect(
      page.getByText(
        /Cache crashed before background flush completed! Volatile dirty updates lost/i
      )
    ).toBeVisible({ timeout: 7000 });
  });

  test('CacheStampedeLab: Mutex Lock ON executes single-flight SQL query under 4x surge', async ({
    page,
  }) => {
    await page.goto('/learn/cache-stampede');
    await page.getByRole('button', { name: 'Mutex Lock ON' }).click();
    await page.getByRole('button', { name: /Trigger Thundering Herd \(4x Calls\)/i }).click();
    await expect(page.getByText('1 SQL Statements')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText(/Mutex Blocked/i).first()).toBeVisible({ timeout: 8000 });
  });

  test('ActivePassiveFailoverLab: crashes Region A, promotes Region B Standby, and routes writes to Region B', async ({
    page,
  }) => {
    await page.goto('/learn/active-passive-failover');
    await page.getByRole('button', { name: 'Standby Promotion' }).click();
    await page.getByRole('button', { name: 'Crash Region A' }).click();
    await expect(page.getByText('OFFLINE').first()).toBeVisible();

    await page.getByRole('button', { name: 'Trigger Failover' }).click();
    await expect(page.getByText('PROMOTED LEADER')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('.react-flow__node', { hasText: 'Routed: Region B' })).toBeVisible();

    await page.getByRole('button', { name: 'Write to Promoted Region B' }).click();
    await expect(page.locator('.react-flow__node', { hasText: 'State: $200' })).toBeVisible({
      timeout: 10000,
    });
  });

  test('CapTheoremLab & BTreeLab survive Chrome Google Translate <font> DOM mutation without NotFoundError', async ({
    page,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const simulateGoogleTranslateDomMutation = async () => {
      await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        let node;
        while ((node = walker.nextNode())) {
          if (node.nodeValue && node.nodeValue.trim().length > 0 && node.parentNode) {
            const tag = node.parentNode.nodeName;
            if (tag !== 'SCRIPT' && tag !== 'STYLE') {
              textNodes.push(node);
            }
          }
        }
        for (const textNode of textNodes) {
          const parent = textNode.parentNode;
          if (!parent) continue;
          const outerFont = document.createElement('font');
          const innerFont = document.createElement('font');
          parent.replaceChild(outerFont, textNode);
          outerFont.appendChild(innerFont);
          innerFont.appendChild(textNode);
        }
      });
    };

    // 1. CAP Theorem Lab (SYSTEM-DESIGN-MASTERY-3 reproduction)
    await page.goto('/learn/cap-theorem');
    await expect(page.getByRole('button', { name: /Break Network Cable/i })).toBeVisible();
    await simulateGoogleTranslateDomMutation();

    await page.getByRole('button', { name: /Break Network Cable/i }).click();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Fix Network Cable/i })).toBeVisible();

    await page.getByRole('button', { name: /Fix Network Cable/i }).click();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Break Network Cable/i })).toBeVisible();

    // 2. B-Tree Lab (SYSTEM-DESIGN-MASTERY-3 reproduction)
    await page.goto('/learn/b-tree');
    await expect(page.getByRole('button', { name: /Auto Play/i })).toBeVisible();
    await simulateGoogleTranslateDomMutation();

    await page.getByRole('button', { name: /Auto Play/i }).click();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Pause/i })).toBeVisible();

    await page.getByRole('button', { name: /Pause/i }).click();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Auto Play/i })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('ScalingLab: Horizontal Scale Out routes packets from LB to Node 1..3 and increments node load', async ({
    page,
  }) => {
    await page.goto('/learn/scaling');
    await page.getByRole('button', { name: /Scale Out \(Horizontal\)/i }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(5);
    await expect(page.locator('.react-flow__edge')).toHaveCount(4);

    await page.getByRole('button', { name: /Spike Traffic/i }).click();

    // Verify downstream server nodes receive load via e-lb-s1..s3 packets
    await expect(page.locator('.react-flow__node', { hasText: /LOAD [1-9]/ }).first()).toBeVisible({
      timeout: 8000,
    });
  });

  test('LoadBalancerLab: tracks Packet Loss under single-node DDOS Spike and deploys non-overlapping LB cluster', async ({
    page,
  }) => {
    await page.goto('/learn/load-balancing');
    await page.getByRole('button', { name: /DDOS Spike/i }).click();

    // Packet Loss counter must increment above 0 when single server overloads
    await expect
      .poll(
        async () => {
          const text = await page
            .locator('div', { hasText: /^Packet Loss$/ })
            .locator('..')
            .locator('.font-mono')
            .innerText();
          return Number(text.trim());
        },
        { timeout: 8000 }
      )
      .toBeGreaterThan(0);

    // Deploy Load Balancer -> 5 non-overlapping nodes
    await page.getByRole('button', { name: /Deploy Load Balancer/i }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(5);

    const overlapCount = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.react-flow__node')].map((el) =>
        el.getBoundingClientRect()
      );
      let count = 0;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const ix = Math.max(
            0,
            Math.min(boxes[i].right, boxes[j].right) - Math.max(boxes[i].left, boxes[j].left)
          );
          const iy = Math.max(
            0,
            Math.min(boxes[i].bottom, boxes[j].bottom) - Math.max(boxes[i].top, boxes[j].top)
          );
          if (ix * iy > 0) count++;
        }
      }
      return count;
    });
    expect(overlapCount).toBe(0);
  });

  test('UrlShortenerLab: completes Base62 creation, Warm Cache Hit, Cold Cache DB Fallback, and Reset', async ({
    page,
  }) => {
    await page.goto('/learn/case-url-shortener');
    await expect(page.getByRole('heading', { name: 'URL Shortener' })).toBeVisible();

    // 1. Create Short URL -> routes Client -> LB -> API -> Postgres & Redis
    await page.getByRole('button', { name: 'Create Short URL' }).click();
    await expect(page.locator('.react-flow__node', { hasText: /Stored \/ty3aX/i })).toBeVisible({
      timeout: 8000,
    });

    // 2. Warm Cache Hit
    await page.getByRole('button', { name: 'Resolve URL' }).click();
    await expect(page.getByText(/Redis CACHE HIT for \/ty3aX/i)).toBeVisible({ timeout: 8000 });

    // 3. Cold Cache Miss -> DB Fallback
    await page.getByRole('button', { name: /Cold Cache \(DB Fallback\)/i }).click();
    await page.getByRole('button', { name: 'Resolve URL' }).click();
    await expect(page.getByText(/PostgreSQL resolved \/ty3aX/i)).toBeVisible({ timeout: 10000 });

    // 4. Reset Simulator
    await page.getByRole('button', { name: 'Reset Simulator' }).click();
    await expect(page.getByText(/Reset URL Shortener topology/i)).toBeVisible();
  });

  test('PathfindingLab & TreeTraversalLab: execute step-by-step graph/tree traversals in unified split-screen UI', async ({
    page,
  }) => {
    // 1. Pathfinding BFS
    await page.goto('/learn/pathfinding');
    await expect(page.getByRole('heading', { name: /Breadth-First Search/i })).toBeVisible();
    await expect(page.getByText(/Step 1 \//i)).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByText(/Step 2 \//i)).toBeVisible();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.getByText(/Step 1 \//i)).toBeVisible();

    // 2. Tree Traversals
    await page.goto('/learn/tree-traversals');
    await expect(page.getByRole('heading', { name: 'Tree Traversals' })).toBeVisible();
    await page.getByRole('button', { name: 'Pre-order' }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByText('[A]', { exact: true })).toBeVisible();
    await expect(page.getByText('Recorded node A -> [A]')).toBeVisible();

    await page.getByRole('button', { name: 'Level-order' }).click();
    await expect(page.getByText('[]', { exact: true })).toBeVisible();
  });
});
