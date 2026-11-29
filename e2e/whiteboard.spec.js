import { test, expect } from '@playwright/test';

test.describe('Whiteboard Sandbox Full E2E Lifecycle', () => {
  test('loads templates, persists Blank Slate and last-node deletion across reload', async ({
    page,
  }) => {
    await page.goto('/whiteboard');
    await expect(page.locator('.react-flow__node')).toHaveCount(3);
    await expect(page.locator('.react-flow__edge')).toHaveCount(2);

    const templateSelect = page.locator('header select');
    await templateSelect.selectOption('highAvailability');
    await expect(page.locator('.react-flow__node')).toHaveCount(6);
    await expect(page.locator('.react-flow__edge')).toHaveCount(6);

    // Select Blank Slate and verify reload keeps Blank Slate (0 nodes, 0 edges)
    await templateSelect.selectOption('blank');
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
    await expect(page.getByText('Empty Canvas')).toBeVisible();

    await page.reload();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
    await expect(page.locator('header select')).toHaveValue('blank');

    // Add 1 node, reload (1 node), then delete that last node and reload -> stays 0 nodes!
    await page.getByRole('button', { name: /Web Server/i }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(1);

    await page.reload();
    await expect(page.locator('.react-flow__node')).toHaveCount(1);

    await page.locator('.react-flow__node').first().click();
    await page.getByRole('button', { name: /DELETE COMPONENT/i }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);

    await page.reload();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
  });

  test('supports Inspector node/edge editing, Undo/Redo, Copy/Paste, and Packet Simulation', async ({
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

    // Click Web Server node ("Node Server") and edit title, crash state, and specs in Inspector
    await page.locator('.react-flow__node', { hasText: 'Node Server' }).click();
    const titleInput = page.locator('aside').last().locator('input[type="text"]').first();
    await titleInput.fill('Orders API');
    await expect(page.locator('.react-flow__node', { hasText: 'Orders API' })).toBeVisible();

    await page.getByRole('button', { name: /POWER DOWN \/ CRASH/i }).click();
    await expect(page.locator('.react-flow__node', { hasText: 'OFFLINE' })).toBeVisible();
    await page.getByRole('button', { name: /POWER ON SERVER/i }).click();

    // Reload -> Inspector edits persisted!
    await page.reload();
    await expect(page.locator('.react-flow__node', { hasText: 'Orders API' })).toBeVisible();

    // Select node and delete with Backspace -> a SINGLE Undo restores it!
    await page.locator('.react-flow__node', { hasText: 'Orders API' }).click();
    await page.keyboard.press('Backspace');
    await expect(page.locator('.react-flow__node')).toHaveCount(2);

    await page.getByTitle('Undo (Ctrl+Z)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);
    await expect(page.locator('.react-flow__node', { hasText: 'Orders API' })).toBeVisible();

    await page.getByTitle('Redo (Ctrl+Y)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(2);

    // Undo back to 3 nodes, Copy + Paste selected node (3 -> 4), then Undo back to 3
    await page.getByTitle('Undo (Ctrl+Z)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);

    await page.locator('.react-flow__node', { hasText: 'Orders API' }).click();
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    await expect(page.locator('.react-flow__node')).toHaveCount(4);

    await page.getByTitle('Undo (Ctrl+Z)').click();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);

    // Click an edge to open Edge Inspector and edit Request Label
    await page.locator('.react-flow__edge-interaction').first().click({ force: true });
    await expect(page.getByText('CONNECTION', { exact: true })).toBeVisible();
    const edgeLabelInput = page.getByPlaceholder('e.g. GET /users, SQL Query');
    await edgeLabelInput.fill('POST /orders');
    await expect(page.getByText('POST /orders')).toBeVisible();

    const simBtn = page.getByRole('button', { name: /SIMULATE REQUESTS/i });
    await simBtn.click();
    await expect(page.getByRole('button', { name: /SIMULATING/i })).toBeVisible();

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

    // Adding a component automatically switches mobile view back to canvas and selects node
    await expect(page.locator('.react-flow__node', { hasText: 'Notes...' })).toBeVisible();

    await page.getByRole('button', { name: 'Inspector' }).click();
    await expect(page.getByText('NODE: NOTE')).toBeVisible();
  });
});
