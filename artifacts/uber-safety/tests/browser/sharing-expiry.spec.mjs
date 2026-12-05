import { test, expect, control, press, readStore, book, share } from './helpers.mjs';

const START = new Date('2026-11-25T12:00:00.000Z');
const CHECK_INTERVAL = 5000;

test.use({ clockTime: START });

async function expectActive(page) {
  await expect(control(page, 'share-stop')).toBeVisible();
  await expect(page.getByText('Jordan Ellis can see:', { exact: true })).toBeVisible();
}

async function expectStopped(page) {
  await expect(control(page, 'share-stop')).toHaveCount(0);
  await expect(control(page, 'share-consent')).toBeVisible();
  await expect(page.getByText('Jordan Ellis can see:', { exact: true })).toHaveCount(0);
}

async function expectExpiryReceipt(page, duration, expiresAt) {
  await press(page, 'share-cancel');
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
  await expect(control(page, 'trip-stop-share')).toHaveCount(0);
  await press(page, 'demo-arrival');
  await press(page, 'completed-next');
  const reason = `Stopped automatically after ${duration} minutes`;
  await expect(page.getByText(new RegExp(reason))).toBeVisible();
  // Active trips deliberately do not persist. Complete the trip through the
  // UI to inspect its receipt, never inject state or expose a test-only API.
  await expect.poll(async () => {
    const stored = await readStore(page);
    const sharing = stored.history[0]?.sharing;
    return sharing && {
      active: sharing.active,
      startedAt: sharing.startedAt,
      expiresAt: sharing.expiresAt,
      endedAt: sharing.endedAt,
      endReason: sharing.endReason,
      expiryEvents: stored.history[0].events.filter(
        (event) => event.text === 'Sharing duration reached, stopped automatically',
      ).length,
    };
  }).toEqual({
    active: false, startedAt: START.getTime(), expiresAt, endedAt: expiresAt,
    endReason: reason, expiryEvents: 1,
  });
}

for (const duration of ['30', '60']) {
  test(`${duration} minutes: periodic check stops sharing at the absolute deadline`, async ({ page }) => {
    // Date is fixed, but timers/animations still run. Exercise the real
    // interval at exact boundary values without waiting 30 or 60 minutes.
    await book(page);
    await share(page, { duration });
    const expiresAt = START.getTime() + Number(duration) * 60_000;

    await page.clock.setFixedTime(expiresAt - 1);
    await page.clock.fastForward(CHECK_INTERVAL);
    await expectActive(page); // a full check one millisecond before expiry

    await page.clock.setFixedTime(expiresAt);
    await page.clock.fastForward(CHECK_INTERVAL);
    await expectStopped(page); // >=, not just >, the absolute deadline
    await page.clock.fastForward(CHECK_INTERVAL * 2);
    await expectStopped(page); // subsequent checks cannot restart sharing
    await expectExpiryReceipt(page, duration, expiresAt);
  });

  test(`${duration} minutes: returning from a suspended page expires sharing without a timer tick`, async ({ page }) => {
    await book(page);
    await share(page, { duration });
    const expiresAt = START.getTime() + Number(duration) * 60_000;

    await press(page, 'share-back');
    await page.clock.setFixedTime(expiresAt - 1);
    await page.clock.fastForward(CHECK_INTERVAL);
    await expect(control(page, 'trip-share-card')).toContainText('Sharing trip status');
    await press(page, 'trip-share');
    await expectActive(page); // leaving/returning before expiry preserves consent
    await press(page, 'share-back');

    // Freeze all browser timers before crossing the deadline, reproducing a
    // suspended tab. setSystemTime alone must NOT fire the polling interval.
    await page.clock.pauseAt(expiresAt - 1);
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true, get: () => 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.setSystemTime(expiresAt + 10 * 60_000);
    await expect(control(page, 'trip-share-card')).toContainText('Sharing trip status');
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true, get: () => 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    // Timers remain paused: only the real AppState foreground listener can
    // make this assertion pass, rather than an incidental five-second poll.
    await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
    await page.clock.resume();
    await press(page, 'trip-share');
    await expectStopped(page);
    await press(page, 'share-cancel');
    await press(page, 'trip-share');
    await expectStopped(page); // reopening does not revive the old consent
    await expectExpiryReceipt(page, duration, expiresAt);
  });
}
