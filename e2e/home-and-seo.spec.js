import { test, expect } from '@playwright/test';

test.describe('Home Page, Filters, Progress & SEO', () => {
  test('renders hero, tracks last visited lab, and updates progress & favorites', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Master System Design');
    await expect(page.getByRole('link', { name: /Start First Lab/i })).toBeVisible();

    // Favorite a card on Home page
    const firstFavBtn = page.getByRole('button', { name: 'Add to favorites' }).first();
    await firstFavBtn.click();
    await expect(page.getByRole('button', { name: 'Remove from favorites' }).first()).toBeVisible();

    // Click Start First Lab -> navigates to /learn/dns
    await page.getByRole('link', { name: /Start First Lab/i }).click();
    await expect(page).toHaveURL('/learn/dns');
    await expect(page).toHaveTitle(/DNS & Networking — Interactive Simulator/i);

    // Mark DNS lab complete
    await page.getByRole('button', { name: /Mark lab as complete/i }).click();
    await expect(page.getByRole('button', { name: /Mark lab as incomplete/i })).toBeVisible();

    // Navigate back to Home -> CTA now says "Continue: DNS & Networking" & progress bar shows 1 / 137
    await page.locator('nav a[href="/"]').click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('link', { name: /Continue: DNS & Networking/i })).toBeVisible();
    await expect(page.getByText(/Your Progress: 1 \/ \d+ Labs Mastered/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('syncs search query and category filter to URL params, supports pagination and reset', async ({
    page,
  }) => {
    await page.goto('/');

    // Default shows 12 cards initially with Load More & Show All buttons
    await expect(page.getByRole('button', { name: /Load More/i })).toBeVisible();
    await page.getByRole('button', { name: /Load More/i }).click();
    await expect(page.locator('#curriculum a[href^="/learn/"]')).toHaveCount(36);

    // Filter by AI Engineering category
    await page
      .locator('#curriculum')
      .getByRole('button', { name: /^AI Engineering/i })
      .click();
    await expect(page).toHaveURL(/\?category=AI\+Engineering/);

    // Search within category
    const searchInput = page.getByLabel('Search interactive modules');
    await searchInput.fill('GraphRAG');
    await expect(page).toHaveURL(/category=AI\+Engineering&q=GraphRAG/);
    const cards = page.locator('#curriculum a[href^="/learn/"]');
    await expect(cards).toHaveCount(2);

    // Navigate into a lab and press Back -> restores filter & search state from URL
    await cards.first().click();
    await expect(page).toHaveURL(/\/learn\/graph-rag/);
    await page.goBack();
    await expect(searchInput).toHaveValue('GraphRAG');
    await expect(cards).toHaveCount(2);

    // Search for non-existent query -> empty state & Reset all filters
    await searchInput.fill('zzzz_nonexistent_topic_999');
    await expect(page.getByText(/No matching labs found/i)).toBeVisible();
    await page.getByRole('button', { name: /Reset all filters/i }).click();
    await expect(searchInput).toHaveValue('');
    await expect(page).toHaveURL('http://127.0.0.1:4173/');
  });

  test('updates dynamic SEO tags and handles redirects cleanly', async ({ page }) => {
    // /learn redirects to /learn/dns
    await page.goto('/learn');
    await expect(page).toHaveURL('/learn/dns');
    await expect(page).toHaveTitle(/DNS & Networking — Interactive Simulator \| SystemBlocks\.dev/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://systemblocks.dev/learn/dns'
    );

    // /whiteboard updates title, description & canonical
    await page.goto('/whiteboard');
    await expect(page).toHaveTitle(/System Design Whiteboard Sandbox \| SystemBlocks\.dev/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://systemblocks.dev/whiteboard'
    );

    // Unknown route redirects to /
    await page.goto('/totally-unknown-route-xyz');
    await expect(page).toHaveURL('/');
    await expect(page).toHaveTitle(/SystemBlocks\.dev — Interactive System Design/);

    // Minimalist footer, live Whiteboard link, and "Soon" gated Challenges render properly on Home & Navbar
    await expect(page.getByRole('contentinfo')).toContainText('Kirill Login');
    await expect(page.locator('nav').getByRole('link', { name: /Whiteboard/i })).toHaveAttribute(
      'href',
      '/whiteboard'
    );
    await expect(page.locator('nav').getByTitle(/Architecture Challenges/i)).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });
});
