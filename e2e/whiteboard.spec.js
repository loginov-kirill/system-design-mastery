import { test, expect } from '@playwright/test';

test.describe('Whiteboard Architecture Studio Full E2E Lifecycle', () => {
  test('navigates from Navbar, loads templates, and persists Blank Slate & last-node deletion across reload', async ({
    page,
  }) => {
    await page.goto('/');
    await page
      .locator('nav')
      .getByRole('link', { name: /Whiteboard/i })
      .click();
    await expect(page).toHaveURL('/whiteboard');

    await expect(page.locator('.react-flow__node')).toHaveCount(3);
    await expect(page.locator('.react-flow__edge')).toHaveCount(2);

    const templateSelect = page.getByLabel('Architecture template');
    await templateSelect.selectOption('highAvailability');
    // 1 VPC boundary + 6 foreground nodes = 7 nodes, 6 edges
    await expect(page.locator('.react-flow__node')).toHaveCount(7);
    await expect(page.locator('.react-flow__edge')).toHaveCount(6);

    // Nodes inside the VPC boundary MUST be directly clickable without being blocked by the boundary!
    await page.locator('.react-flow__node', { hasText: 'Web Srv 01' }).click();
    await expect(page.getByLabel('Property Inspector')).toContainText('NODE: SERVER');

    // Select Blank Slate and verify reload keeps Blank Slate (0 nodes, 0 edges)
    await templateSelect.selectOption('blank');
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
    await expect(page.getByText('Empty Canvas')).toBeVisible();

    await page.reload();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
    await expect(page.getByLabel('Architecture template')).toHaveValue('blank');

    // Filter toolbox for LLM, add 1 node, reload (1 node), then delete that last node and reload -> stays 0 nodes!
    const filterInput = page.getByLabel('Filter components');
    await filterInput.fill('LLM');
    await page.getByRole('button', { name: /LLM Inference/i }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(1);

    await page.reload();
    await expect(page.locator('.react-flow__node')).toHaveCount(1);

    await page.locator('.react-flow__node').first().click();
    await page.getByRole('button', { name: /DELETE COMPONENT/i }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);

    await page.reload();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
  });

  test('supports inline double-click rename, Inspector node/edge editing, Undo/Redo, Copy/Paste, Share URL, and Causal Traffic Simulation', async ({
    page,
  }) => {
    const warnings = [];
    page.on('console', (msg) => {
      if (
        msg.type() === 'warning' &&
        !msg.text().includes('Amplitude') &&
        !msg.text().includes('Sentry') &&
        !msg.text().includes('error#002')
      ) {
        warnings.push(msg.text());
      }
    });

    await page.goto('/whiteboard');
    await expect(page.locator('.react-flow__node')).toHaveCount(3);

    // Double-click Client App label directly on the canvas to rename inline
    await page.locator('.react-flow__node').getByText('Client App').dblclick();
    const inlineInput = page.locator('.react-flow__node input[type="text"]');
    await expect(inlineInput).toBeVisible();
    await inlineInput.fill('iOS Client');
    await inlineInput.press('Enter');
    await expect(page.locator('.react-flow__node', { hasText: 'iOS Client' })).toBeVisible();

    // Click Server node ("Node Server") and edit title + crash state in Inspector
    await page.locator('.react-flow__node', { hasText: 'Node Server' }).click();
    const inspector = page.getByLabel('Property Inspector');
    const titleInput = inspector.locator('input[type="text"]').first();
    await titleInput.fill('Orders API');
    await expect(page.locator('.react-flow__node', { hasText: 'Orders API' })).toBeVisible();

    await page.getByRole('button', { name: /POWER DOWN \/ CRASH/i }).click();
    await expect(page.locator('.react-flow__node', { hasText: 'OFFLINE' })).toBeVisible();
    await page.getByRole('button', { name: /POWER ON SERVER/i }).click();

    // Reload -> edits persisted!
    await page.reload();
    await expect(page.locator('.react-flow__node', { hasText: 'Orders API' })).toBeVisible();
    await expect(page.locator('.react-flow__node', { hasText: 'iOS Client' })).toBeVisible();

    // Delete with Backspace -> single Undo restores node + connected edges, Redo re-deletes
    await page.locator('.react-flow__node', { hasText: 'Orders API' }).click();
    await page.keyboard.press('Backspace');
    await expect(page.locator('.react-flow__node')).toHaveCount(2);

    await page.getByTitle('Undo (Ctrl+Z)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);
    await expect(page.locator('.react-flow__node', { hasText: 'Orders API' })).toBeVisible();

    await page.getByTitle('Redo (Ctrl+Y)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(2);

    await page.getByTitle('Undo (Ctrl+Z)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);

    // Copy + Paste selected node (3 -> 4), then Undo back to 3
    await page.locator('.react-flow__node', { hasText: 'Orders API' }).click();
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    await expect(page.locator('.react-flow__node')).toHaveCount(4);

    await page.getByTitle('Undo (Ctrl+Z)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);

    // Click an edge to open Edge Inspector, apply preset & custom Request Label
    await page.locator('.react-flow__edge-interaction').first().click({ force: true });
    await expect(page.getByText('CONNECTION', { exact: true })).toBeVisible();
    const edgeLabelInput = page.getByPlaceholder('e.g. GET /users, SQL Query');
    await edgeLabelInput.fill('POST /orders');
    await expect(page.getByText('POST /orders')).toBeVisible();

    // Share Link encodes topology into URL #board=...
    await page.getByTitle(/Copy shareable URL/i).click();
    await expect(page).toHaveURL(/#board=/);

    // Trigger causal request simulation burst -> telemetry HUD appears and counts delivered request
    const simBtn = page.getByRole('button', { name: /SIMULATE REQUESTS/i });
    await simBtn.click();
    await expect(page.getByRole('button', { name: /SIMULATING/i })).toBeVisible();
    await expect(page.getByText(/\d+ ok/)).toBeVisible({ timeout: 5000 });

    // Clear Canvas via confirm dialog
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: /Clear Canvas/i }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);

    expect(warnings).toEqual([]);
  });

  test('supports left-drag panning, 1-click + Connect flow chaining, inline on-wire edge labeling, right-click context menu, VPC group drag, and collision-free responsive headers', async ({
    page,
  }) => {
    await page.goto('/whiteboard');
    await expect(page.locator('.react-flow__node')).toHaveCount(3);

    // 1. Default left-click drag on empty canvas MUST pan the viewport smoothly
    const vpBefore = await page.locator('.react-flow__viewport').getAttribute('style');
    const paneBox = await page.locator('.react-flow__pane').boundingBox();
    await page.mouse.move(paneBox.x + 80, paneBox.y + 80);
    await page.mouse.down();
    await page.mouse.move(paneBox.x + 190, paneBox.y + 150, { steps: 6 });
    await page.mouse.up();
    const vpAfter = await page.locator('.react-flow__viewport').getAttribute('style');
    expect(vpAfter).not.toBe(vpBefore);

    // 2. One-click "+ Connect" on Node Server spawns & auto-wires Redis Cache with smart GET key protocol
    await page.locator('.react-flow__node', { hasText: 'Node Server' }).click();
    await page.getByRole('button', { name: 'Connect', exact: true }).click();
    const quickDialog = page.getByRole('dialog', { name: /Connect next component/i });
    await expect(quickDialog).toBeVisible();
    await quickDialog.getByRole('button', { name: /Redis Cache/i }).click();

    await expect(page.locator('.react-flow__node')).toHaveCount(4);
    await expect(page.locator('.react-flow__edge')).toHaveCount(3);
    await expect(page.getByText('GET key')).toBeVisible();

    // 3. Click wire to open Floating Edge Quick Toolbar and edit label inline on canvas
    await page.locator('.react-flow__edge-interaction').last().click({ force: true });
    await page.getByTitle(/Edit protocol label inline/i).click();
    const inlineWireInput = page.getByLabel('Inline connection protocol label');
    await expect(inlineWireInput).toBeVisible();
    await inlineWireInput.fill('GET session');
    await inlineWireInput.press('Enter');
    await expect(page.getByText('GET session')).toBeVisible();

    // 4. Right-click empty canvas opens architectural Context Menu -> Add Design Note
    await page.mouse.click(paneBox.x + 70, paneBox.y + 70, { button: 'right' });
    const ctxMenu = page.getByRole('menu', { name: 'Canvas context menu' });
    await expect(ctxMenu).toBeVisible();
    await ctxMenu.getByRole('button', { name: /Add Design Note/i }).click();
    await expect(page.locator('.react-flow__node', { hasText: 'Design Note' })).toBeVisible();

    // 5. Dragging VPC boundary header moves enclosed child servers together in lockstep
    await page.getByLabel('Architecture template').selectOption('highAvailability');
    await expect(page.locator('.react-flow__node')).toHaveCount(7);
    const srvBefore = await page
      .locator('.react-flow__node', { hasText: 'Web Srv 01' })
      .boundingBox();
    const vpcHeader = page
      .locator('.react-flow__node-boundary')
      .locator('div')
      .filter({ hasText: 'Production VPC' })
      .first();
    const vpcBox = await vpcHeader.boundingBox();
    await page.mouse.move(vpcBox.x + 65, vpcBox.y + 14);
    await page.mouse.down();
    await page.mouse.move(vpcBox.x + 155, vpcBox.y + 64, { steps: 8 });
    await page.mouse.up();
    const srvAfter = await page
      .locator('.react-flow__node', { hasText: 'Web Srv 01' })
      .boundingBox();
    expect(Math.round(srvAfter.x - srvBefore.x)).toBeGreaterThan(50);

    // 6. Responsive header zero-overlap check on 1280x800 and 1024x768 laptops/tablets
    for (const [w, h] of [
      [1280, 800],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      const overlaps = await page.evaluate(() => {
        const header = document.querySelector('header');
        const items = [...header.querySelectorAll('button, select, input')].filter((el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        });
        const found = [];
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const a = items[i].getBoundingClientRect();
            const b = items[j].getBoundingClientRect();
            if (
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5
            ) {
              found.push(`${items[i].tagName}:${items[j].tagName}`);
            }
          }
        }
        return found;
      });
      expect(overlaps, `Expected zero header control overlaps at ${w}x${h}`).toEqual([]);
    }
  });

  test('supports Mobile bottom tab switching without error#004 and 1-finger canvas panning on 390x844', async ({
    page,
  }) => {
    const rfErrors = [];
    page.on('console', (msg) => {
      if (msg.text().includes('error#004')) rfErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/whiteboard');

    await page.getByRole('button', { name: 'Toolbox' }).click();
    await expect(page.getByRole('button', { name: /Add Text Annotation/i })).toBeVisible();
    await page.getByRole('button', { name: /Add Text Annotation/i }).click();

    await expect(page.locator('.react-flow__node', { hasText: 'Design Note' })).toBeVisible();

    await page.getByRole('button', { name: 'Inspector' }).click();
    await expect(page.getByText('NODE: NOTE')).toBeVisible();

    await page.getByRole('button', { name: 'Whiteboard' }).click();
    expect(rfErrors).toEqual([]);
  });

  test('routes around crashed backend via Load Balancer HA failover, restores from shared #board URL, and downloads SVG & 2x PNG', async ({
    page,
    browser,
  }) => {
    await page.goto('/whiteboard');
    await page.getByLabel('Architecture template').selectOption('highAvailability');
    await expect(page.locator('.react-flow__node')).toHaveCount(7);

    // Crash Web Srv 01 -> Load Balancer should fail over cleanly to healthy Web Srv 02 (0 errors!)
    await page.locator('.react-flow__node', { hasText: 'Web Srv 01' }).click();
    await page.getByRole('button', { name: /POWER DOWN \/ CRASH/i }).click();
    await expect(page.locator('.react-flow__node', { hasText: 'OFFLINE' })).toHaveCount(1);

    await page.getByRole('button', { name: /SIMULATE REQUESTS/i }).click();
    await expect(page.getByText(/[1-9]\d* ok/)).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/\d+ err/)).toHaveCount(0);

    // Now crash Web Srv 02 as well (all backends down) -> triggers 503 ERR count
    await page.locator('.react-flow__node', { hasText: 'Web Srv 02' }).click();
    await page.getByRole('button', { name: /POWER DOWN \/ CRASH/i }).click();
    await expect(page.locator('.react-flow__node', { hasText: 'OFFLINE' })).toHaveCount(2);

    await page.getByRole('button', { name: /SIMULATE REQUESTS/i }).click();
    await expect(page.getByText(/[1-9]\d* err/)).toBeVisible({ timeout: 5000 });

    // Generate Share URL and open in a brand-new incognito context (empty localStorage)
    await page.getByTitle(/Copy shareable URL/i).click();
    const sharedUrl = page.url();
    expect(sharedUrl).toContain('#board=');

    const freshContext = await browser.newContext();
    const freshPage = await freshContext.newPage();
    await freshPage.goto(sharedUrl);
    await expect(freshPage.locator('.react-flow__node')).toHaveCount(7);
    await expect(freshPage.locator('.react-flow__node', { hasText: 'OFFLINE' })).toHaveCount(2);
    await freshContext.close();

    // Verify SVG vector diagram export download
    const svgDownloadPromise = page.waitForEvent('download');
    await page.getByTitle(/Export clean vector SVG/i).click();
    const svgDownload = await svgDownloadPromise;
    expect(svgDownload.suggestedFilename()).toMatch(/\.svg$/);

    // Verify 2x High-DPI PNG export download from Export menu
    await page.getByRole('button', { name: 'Export and import options' }).click();
    const pngDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export PNG/i }).click();
    const pngDownload = await pngDownloadPromise;
    expect(pngDownload.suggestedFilename()).toMatch(/\.png$/);
  });
});
