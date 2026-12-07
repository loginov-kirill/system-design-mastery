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

  test('supports Mobile bottom tab switching on 390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/whiteboard');

    await page.getByRole('button', { name: 'Toolbox' }).click();
    await expect(page.getByRole('button', { name: /Add Text Annotation/i })).toBeVisible();
    await page.getByRole('button', { name: /Add Text Annotation/i }).click();

    await expect(page.locator('.react-flow__node', { hasText: 'Design Note' })).toBeVisible();

    await page.getByRole('button', { name: 'Inspector' }).click();
    await expect(page.getByText('NODE: NOTE')).toBeVisible();
  });

  test('routes around crashed backend via Load Balancer HA failover, restores from shared #board URL, and downloads SVG', async ({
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
    const downloadPromise = page.waitForEvent('download');
    await page.getByTitle(/Export clean vector SVG/i).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.svg$/);
  });
});
