import { test, expect } from '@playwright/test';

async function connectHandles(page, sourceSelector, targetSelector) {
  const source = page.locator(sourceSelector).first();
  const target = page.locator(targetSelector).first();
  const sBox = await source.boundingBox();
  const tBox = await target.boundingBox();
  await page.mouse.move(sBox.x + sBox.width / 2, sBox.y + sBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(tBox.x + tBox.width / 2, tBox.y + tBox.height / 2, { steps: 10 });
  await page.mouse.up();
}

test.describe('Architecture Challenge: Fix the SPOF', () => {
  test('rejects invalid architectures (missing ELB, decoy ELB, 1 server) and validates redundant ELB solution', async ({
    page,
  }) => {
    await page.goto('/learn/challenge-spof');
    await expect(page.getByText('Challenge: Fix the SPOF (AWS)')).toBeVisible();
    await expect(page.locator('.react-flow__node')).toHaveCount(3);

    const testBtn = page.getByRole('button', { name: 'Test Architecture' });

    // 1. No Load Balancer yet
    await testBtn.click();
    await expect(page.getByText('Architecture Failed')).toBeVisible();
    await expect(page.getByText(/You need an Elastic Load Balancer/i)).toBeVisible();

    // 2. Add ELB #1 via click, still not connected to Client
    await page.getByRole('button', { name: 'Add ELB' }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(4);
    const elbNode = page.locator('.react-flow__node[data-id^="dndnode_"]').first();
    const elbId = await elbNode.getAttribute('data-id');

    await testBtn.click();
    await expect(page.getByText(/The client must connect to the Load Balancer/i)).toBeVisible();

    // 3. Connect Client -> ELB #1, and ELB #1 -> ONLY Server 1 (still SPOF!)
    await connectHandles(
      page,
      '.react-flow__node[data-id="client"] .react-flow__handle-right',
      `.react-flow__node[data-id="${elbId}"] .react-flow__handle-left`
    );
    await connectHandles(
      page,
      `.react-flow__node[data-id="${elbId}"] .react-flow__handle-right`,
      '.react-flow__node[data-id="target"] .react-flow__handle-left'
    );

    await testBtn.click();
    await expect(
      page.getByText(/The Load Balancer must connect to at least 2 distinct EC2 instances/i)
    ).toBeVisible();

    // 4. Add a decoy ELB #2 connected to BOTH servers (not connected to Client) -> must STILL fail!
    await page.getByRole('button', { name: 'Add ELB' }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(5);
    const decoyElbNode = page.locator('.react-flow__node[data-id^="dndnode_"]').nth(1);
    const decoyElbId = await decoyElbNode.getAttribute('data-id');

    await connectHandles(
      page,
      `.react-flow__node[data-id="${decoyElbId}"] .react-flow__handle-right`,
      '.react-flow__node[data-id="target"] .react-flow__handle-left'
    );
    await connectHandles(
      page,
      `.react-flow__node[data-id="${decoyElbId}"] .react-flow__handle-right`,
      '.react-flow__node[data-id="target2"] .react-flow__handle-left'
    );

    await testBtn.click();
    await expect(
      page.getByText(/The Load Balancer must connect to at least 2 distinct EC2 instances/i)
    ).toBeVisible();

    // Remove decoy ELB #2 via double-click (verifies node + connected edge cleanup)
    await decoyElbNode.dblclick();
    await expect(page.locator('.react-flow__node')).toHaveCount(4);

    // 5. Connect Client-facing ELB #1 -> Server 2 as well -> Architecture Validated!
    await connectHandles(
      page,
      `.react-flow__node[data-id="${elbId}"] .react-flow__handle-right`,
      '.react-flow__node[data-id="target2"] .react-flow__handle-left'
    );

    await testBtn.click();
    await expect(page.getByText('Success!')).toBeVisible();
    await expect(page.getByText(/Architecture Validated!/i)).toBeVisible();

    // Challenge completion is recorded in localStorage without inflating active 136-lab count
    const savedCompleted = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('sysarch_completed_labs') || '[]')
    );
    expect(savedCompleted).toContain('/learn/challenge-spof');
    await expect(page.locator('nav a[href="/#curriculum"]')).toContainText('0/136');
  });
});
