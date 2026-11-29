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
          const nodeCount = await page.locator('.react-flow__node').count();
          expect(nodeCount, `${route.path} should render > 0 nodes`).toBeGreaterThan(0);

          if (route.path !== '/learn/challenge-spof') {
            const edgeCount = await page.locator('.react-flow__edge').count();
            expect(edgeCount, `${route.path} should render > 0 edges`).toBeGreaterThan(0);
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
});
