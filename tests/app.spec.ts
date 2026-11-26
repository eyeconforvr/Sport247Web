import { test, expect } from '@playwright/test';
test('real backend integration, cache, score motion, reconnect, writes, mobile and errors', async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  const endpoints = new Set<string>();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', (req) => {
    if (req.url().includes('/api')) endpoints.add(`${req.method()} ${new URL(req.url()).pathname}`);
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /The game/ })).toBeVisible();
  await expect(page.getByText('Live connection', { exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Player event activity' })).toBeVisible();
  await expect(page.getByTestId('score-animation')).toHaveCount(0);
  await expect(page.getByText(/event histories 7\/7/)).toBeVisible();
  await page.screenshot({ path: 'docs/previews/dashboard-desktop.png', fullPage: true });
  await page.goto('/matches/1');
  await expect(page.getByTestId('detail-score-1')).toHaveText('2:1');
  await expect(page.getByTestId('score-animation')).toHaveCount(0);
  await page.evaluate(() => {
    const seen = new Set<string>();
    const ids: string[] = [];
    const observer = new MutationObserver(() => {
      document.querySelectorAll('[data-score-event]').forEach((node) => {
        const id = node.getAttribute('data-score-event')!;
        if (!seen.has(id)) {
          seen.add(id);
          ids.push(id);
        }
      });
    });
    observer.observe(document.body, { subtree: true, childList: true });
    Object.assign(window, { scoreAnimationIds: ids });
  });
  await request.post('http://127.0.0.1:8010/_test/score', { data: { home: 3 } });
  await expect(page.getByTestId('detail-score-1')).toHaveText('3:1');
  await expect(page.getByTestId('score-animation')).toHaveCount(1);
  await expect(page.getByTestId('score-animation')).toHaveCount(0);
  // Repeated same score + manual refresh + re-render must not celebrate again.
  await request.post('http://127.0.0.1:8010/_test/score', { data: { home: 3 } });
  await page.getByRole('button', { name: 'Refresh data' }).click();
  await page.getByRole('tab', { name: 'Match data', exact: true }).click();
  await page.getByRole('tab', { name: 'Overview', exact: true }).click();
  expect(
    await page.evaluate(
      () => (window as unknown as { scoreAnimationIds: string[] }).scoreAnimationIds.length,
    ),
  ).toBe(1);
  // Negative score correction does not animate.
  await request.post('http://127.0.0.1:8010/_test/score', { data: { home: 2 } });
  await expect(page.getByTestId('detail-score-1')).toHaveText('2:1');
  await expect(page.getByTestId('score-animation')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Match timeline' }).click();
  await request.post('http://127.0.0.1:8010/_test/retract');
  await page.getByRole('tabpanel').getByLabel('Include withdrawn events').check();
  await expect(page.getByText('Withdrawn', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('tab', { name: /Publish/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Commentary desk', exact: true })).toHaveCount(0);
  const conversation = page.getByRole('region', { name: 'Match conversation', exact: true });
  await expect(
    conversation.getByRole('heading', { name: 'Latest Moments', exact: true }),
  ).toBeVisible();
  await expect(
    conversation.getByRole('button', { name: 'Publish Comment', exact: true }),
  ).toBeDisabled();
  await expect(page.getByLabel('Event type')).toHaveCount(0);
  await expect(page.getByLabel('Minute', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Match', exact: true })).toHaveCount(0);
  await conversation.getByLabel('Your comment').fill('Browser integration match comment');
  const publishing = page.waitForRequest(
    (req) => req.method() === 'POST' && req.url().includes('/api/matches/1/commentary'),
  );
  await conversation.getByRole('button', { name: 'Publish Comment', exact: true }).click();
  expect((await publishing).postDataJSON()).toEqual({
    message: 'Browser integration match comment',
    eventType: 'comment',
  });
  await expect(conversation.getByText('Comment published.', { exact: true })).toBeVisible();
  await expect(conversation.getByLabel('Your comment')).toHaveValue('');
  await expect(
    conversation.getByText('Browser integration match comment', { exact: true }),
  ).toHaveCount(1);
  await page.screenshot({ path: 'docs/previews/match-desktop.png', fullPage: true });
  await request.post('http://127.0.0.1:8010/_test/disconnect');
  await expect(page.getByText('REST fallback', { exact: true })).toBeVisible();
  await expect(page.getByText('Live connection', { exact: true })).toBeVisible();
  await page.goto('/service');
  await expect(page.getByText('Hello from Sport247!', { exact: true })).toBeVisible();
  await expect(page.getByText('ok', { exact: true }).first()).toBeVisible();
  expect(endpoints.has('GET /api/')).toBe(true);
  expect(endpoints.has('GET /api/healthz')).toBe(true);
  expect(endpoints.has('GET /api/matches')).toBe(true);
  expect(endpoints.has('GET /api/matches/1/commentary')).toBe(true);
  expect(endpoints.has('POST /api/matches/1/commentary')).toBe(true);
  expect([...endpoints].some((value) => value === 'POST /api/matches')).toBe(false);
  await page.goto('/matches');
  await page.getByRole('textbox', { name: 'Search teams or competition' }).fill('not-a-real-team');
  await expect(page.getByRole('heading', { name: 'No matching fixtures' })).toBeVisible();
  await page.goto('/matches/999999');
  await expect(
    page.getByRole('heading', { name: 'This match is outside the loaded window' }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /The game/ })).toBeVisible();
  await expect(page.getByText(/event histories 7\/7/)).toBeVisible();
  await page.screenshot({ path: 'docs/previews/dashboard-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: /Live centre/ })
    .click();
  await expect(page.getByRole('heading', { name: 'Live centre.' })).toBeVisible();
  // Do not count deliberate HTTP-error scenario below as an unexpected console error.
  expect(errors).toEqual([]);
});

test('explicit empty, error and reduced-motion states', async ({ page, request }) => {
  await page.route('**/api/matches?*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: [] }),
    }),
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Waiting for the football feed' })).toBeVisible();
  await page.unroute('**/api/matches?*');
  await page.route('**/api/matches?*', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Test backend unavailable' }),
    }),
  );
  await page.goto('/matches');
  await expect(page.getByRole('alert')).toContainText('Test backend unavailable');
  await page.unroute('**/api/matches?*');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/matches/7');
  await expect(page.getByTestId('detail-score-7')).toHaveText('70:68');
  await expect(page.getByTestId('score-animation')).toHaveCount(0);
  await request.post('http://127.0.0.1:8010/_test/basket', { data: { home: 73 } });
  await expect(page.getByTestId('detail-score-7')).toHaveText('73:68');
  const animation = page.getByTestId('score-animation');
  await expect(animation).toContainText('3-point score');
  expect(await animation.evaluate((node) => getComputedStyle(node).animationName)).toBe('none');
});

test('REST fallback refreshes a score while WebSocket transport is unavailable', async ({
  page,
  request,
}) => {
  await page.routeWebSocket('**/ws', (socket) => socket.close());
  await page.goto('/matches/1');
  await expect(page.getByTestId('detail-score-1')).toHaveText('2:1');
  await expect(page.getByTestId('score-animation')).toHaveCount(0);
  await request.post('http://127.0.0.1:8010/_test/score', { data: { home: 4 } });
  await expect(page.getByTestId('detail-score-1')).toHaveText('4:1', { timeout: 35000 });
  await expect(page.getByTestId('score-animation')).toHaveCount(1);
});

test('global theme slider persists and comments remain isolated to their match', async ({
  page,
}) => {
  await page.goto('/');
  const toggle = page.getByRole('switch', { name: 'Dark mode', exact: true });
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(244, 245, 242)');
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 23, 17)');
  await expect(page.locator('section').first()).toHaveCSS('background-color', 'rgb(24, 33, 27)');
  await expect(page.locator('svg[aria-label="Home and away score trend"] line').first()).toHaveCSS(
    'stroke',
    'rgb(53, 68, 56)',
  );
  await expect(page.getByText(/event histories 7\/7/)).toBeVisible();
  await page.screenshot({ path: 'docs/previews/dashboard-dark.png', fullPage: true });
  await page.goto('/matches/1');
  await expect(page.getByRole('switch', { name: 'Dark mode' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  const conversation = page.getByRole('region', { name: 'Match conversation', exact: true });
  await expect(conversation).toHaveCSS('background-color', 'rgb(24, 33, 27)');
  await expect(
    conversation.getByText('Browser integration match comment', { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: 'docs/previews/match-dark.png', fullPage: true });
  await page.goto('/matches/2');
  const other = page.getByRole('region', { name: 'Match conversation', exact: true });
  await expect(other.getByText('Browser integration match comment', { exact: true })).toHaveCount(
    0,
  );
  await expect(other.getByLabel('Your comment')).toHaveValue('');
  await expect(other).toContainText('Oakwood Athletic vs Westfield City');
  await page.getByRole('switch', { name: 'Dark mode' }).click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(244, 245, 242)');
  await expect(other).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Dark mode' })).toHaveAttribute(
    'aria-checked',
    'false',
  );
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Join conversation/ }).first()).toHaveAttribute(
    'href',
    /\/matches\/\d+#comments/,
  );
  await page
    .getByRole('link', { name: /Join conversation/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/matches\/\d+#comments$/);
  await expect(page.getByLabel('Your comment')).toBeInViewport();
});
