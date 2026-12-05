import { test, expect, book, control, press } from './helpers.mjs';

test.use({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });

async function visibleInside(page, id) {
  const element = control(page, id);
  if (!await element.count()) return false;
  const rect = await element.boundingBox();
  const scroll = await control(page, 'share-options-scroll').boundingBox();
  return !!rect && !!scroll && rect.y >= scroll.y
    && rect.y + rect.height <= scroll.y + scroll.height;
}

// Actual touch drags, not scrollIntoView/click auto-scrolling: those can make
// an unscrollable phone form appear to pass a normal browser interaction test.
async function swipeUp(page, session) {
  const box = await control(page, 'share-options-scroll').boundingBox();
  const x = box.x + box.width / 2;
  const start = box.y + box.height - 20;
  const end = box.y + 20;
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x, y: start }],
  });
  for (let step = 1; step <= 12; step++) {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x, y: start + (end - start) * step / 12 }],
    });
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function swipeTo(page, session, id) {
  for (let attempt = 0; attempt < 14 && !await visibleInside(page, id); attempt++) {
    await swipeUp(page, session);
  }
  expect(await visibleInside(page, id), `${id} reachable by touch scrolling`).toBe(true);
}

async function expectActionsInScreen(page) {
  const viewport = page.viewportSize();
  for (const id of ['share-consent', 'share-cancel']) {
    const element = control(page, id);
    await expect(element).toBeInViewport({ ratio: 1 });
    const box = await element.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
}

test('selected recipients do not trap touch scrolling or hide sharing actions', async ({ page, context }) => {
  await book(page);
  await press(page, 'trip-share');
  const session = await context.newCDPSession(page);
  await expectActionsInScreen(page);
  await expect(control(page, 'share-consent')).toBeDisabled();

  for (const id of ['share-recipient-c1', 'share-recipient-c2']) {
    await swipeTo(page, session, id);
    await control(page, id).tap();
    await expect(control(page, id)).toHaveAttribute('aria-checked', 'true');
  }
  const purpose = 'share-purpose-Someone keeps an eye on a late ride';
  await swipeTo(page, session, purpose);
  await control(page, purpose).tap();
  await expect(control(page, purpose)).toHaveAttribute('aria-pressed', 'true');
  const offsetBefore = await control(page, 'share-options-scroll').evaluate((e) => e.scrollTop);
  await swipeTo(page, session, 'share-field-eta');
  await control(page, 'share-field-eta').tap();
  await swipeTo(page, session, 'share-field-route');
  await control(page, 'share-field-route').tap();
  await expect(control(page, 'share-consent')).toBeDisabled();
  await control(page, 'share-field-route').tap();
  await expect(control(page, 'share-consent')).toBeEnabled();

  await swipeTo(page, session, 'share-duration-30');
  await control(page, 'share-duration-30').tap();
  await expect(control(page, 'share-duration-30')).toHaveAttribute('aria-pressed', 'true');
  expect(await control(page, 'share-options-scroll').evaluate((e) => e.scrollTop)).toBeGreaterThan(offsetBefore);
  await expectActionsInScreen(page);
  // A shorter/narrower display must not push the fixed actions offscreen.
  await page.setViewportSize({ width: 320, height: 568 });
  await expectActionsInScreen(page);
  await control(page, 'share-consent').tap();
  await expect(control(page, 'share-stop')).toBeVisible();
  await expect(page.getByText('Jordan Ellis, Priya Shah can see:', { exact: true })).toBeVisible();
  await expect(page.getByText('Purpose: Someone keeps an eye on a late ride', { exact: true })).toBeVisible();
  await press(page, 'share-stop');
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
});

test('Not now remains reachable without creating sharing consent', async ({ page }) => {
  await book(page);
  await press(page, 'trip-share');
  await expectActionsInScreen(page);
  await control(page, 'share-cancel').tap();
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
});
