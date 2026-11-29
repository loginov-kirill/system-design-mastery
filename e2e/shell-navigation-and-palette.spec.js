import { test, expect } from '@playwright/test';

test.describe('Shell, Sidebar, Command Palette & Lab Navigation', () => {
  test('Command Palette opens via shortcut & button, supports keyboard navigation, and does not spam page_viewed', async ({
    page,
  }) => {
    const pageViewLogs = [];
    page.on('console', (msg) => {
      if (msg.text().includes('Track event: "page_viewed"')) {
        pageViewLogs.push(msg.text());
      }
    });

    await page.goto('/learn/dns');
    await expect(page.getByRole('heading', { name: /DNS & Networking/i })).toBeVisible();
    const viewsAfterLoad = pageViewLogs.length;
    expect(viewsAfterLoad).toBeGreaterThanOrEqual(1);

    // Open Command Palette via Navbar button
    await page.getByRole('button', { name: 'Search labs' }).click();
    const dialog = page.getByRole('dialog', { name: /Search labs and pages/i });
    await expect(dialog).toBeVisible();

    // Opening and closing Command Palette must NOT fire extra page_viewed events
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(pageViewLogs.length).toBe(viewsAfterLoad);

    // Open via Ctrl+K, search, ArrowDown, Enter
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    const input = dialog.locator('input');
    await input.fill('Raft Consensus');
    await expect(dialog.getByRole('button', { name: /Raft Consensus Visualizer/i })).toBeVisible();
    await input.press('Enter');

    await expect(page).toHaveURL('/learn/raft-consensus');
    await expect(dialog).toBeHidden();
  });

  test('LabNavigation supports Prev/Next, [ and ] hotkeys, Complete & Favorite persistence', async ({
    page,
  }) => {
    await page.goto('/learn/dns');
    await expect(page.getByRole('heading', { name: /DNS & Networking/i })).toBeVisible();

    // First lab has no Previous button, has Next button
    const navBar = page.locator('[aria-label="Lab navigation"]');
    await expect(navBar.locator('button[aria-label^="Previous lab"]')).toHaveCount(0);
    await expect(navBar.locator('button[aria-label^="Next lab"]')).toBeVisible();

    // Press ] to go to next lab (/learn/client-server)
    await page.keyboard.press(']');
    await expect(page).toHaveURL('/learn/client-server');

    // Typing [ or ] inside Sidebar search input must NOT navigate away
    const sidebarSearch = page.getByLabel('Search curriculum');
    await sidebarSearch.fill('[test]');
    await expect(page).toHaveURL('/learn/client-server');
    await page.getByRole('button', { name: 'Clear' }).click();

    // Press [ to go back to /learn/dns
    await sidebarSearch.blur();
    await page.locator('main').click({ position: { x: 20, y: 20 } });
    await page.keyboard.press('[');
    await expect(page).toHaveURL('/learn/dns');

    // Toggle Favorite & Complete and reload to verify localStorage persistence
    await navBar.getByRole('button', { name: 'Save to Favorites' }).click();
    await navBar.getByRole('button', { name: 'Mark lab as complete' }).click();

    // Favorites section appears in Sidebar
    const sidebar = page.getByLabel('Course Curriculum');
    await expect(sidebar.getByText('Favorites')).toBeVisible();

    await page.reload();
    await expect(navBar.getByRole('button', { name: 'Remove from Favorites' })).toBeVisible();
    await expect(navBar.getByRole('button', { name: 'Mark lab as incomplete' })).toBeVisible();
    await expect(sidebar.getByText('Favorites')).toBeVisible();
  });

  test('Mobile curriculum drawer opens, filters, navigates, and auto-closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/learn/dns');

    const sidebar = page.getByLabel('Course Curriculum');
    await expect(sidebar).toHaveClass(/-translate-x-full/);

    // Open mobile drawer
    await page.getByRole('button', { name: 'Toggle curriculum menu' }).click();
    await expect(sidebar).toHaveClass(/translate-x-0/);

    // Search curriculum and navigate to Circuit Breaker
    await sidebar.getByLabel('Search curriculum').fill('Circuit Breaker');
    await sidebar.getByRole('link', { name: /Circuit Breaker Machine/i }).click();

    await expect(page).toHaveURL('/learn/circuit-breaker');
    // Drawer auto-closes on navigation
    await expect(sidebar).toHaveClass(/-translate-x-full/);
  });
});
