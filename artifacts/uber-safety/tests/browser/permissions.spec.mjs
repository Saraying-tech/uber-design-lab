import {
  test, expect, control, press, readStore, book, share, account,
  returnToTrip, editTripPrefs, eligibleSignals,
} from './helpers.mjs';

test('preauthorization is per-trip, separate from sharing, and silence alone is insufficient', async ({ page }) => {
  await book(page, { preauth: true });
  await expect.poll(async () => (await readStore(page)).settings.safety.contactPreauth).toBe(false);
  await eligibleSignals(page);
  // Positive control: the UI really can escalate when every consent gate passes.
  await expect(control(page, 'escalation-resolve')).toBeVisible();
  await expect(page.getByText(/Simulated notice to Jordan Ellis with:/)).toBeVisible();
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');

  await page.reload();
  await expect(control(page, 'trip-empty-home')).toBeVisible();
  await press(page, 'trip-empty-home');
  await book(page); // The earlier trip's authorization was not restored.
});

test('withdrawing current-trip preauthorization blocks an otherwise eligible notice', async ({ page }) => {
  await book(page, { preauth: true, remember: true });
  await expect.poll(async () => (await readStore(page)).settings.safety.contactPreauth).toBe(true);
  await editTripPrefs(page);
  await expect(control(page, 'pref-rec-c1')).toBeVisible();
  await press(page, 'pref-preauth');
  await press(page, 'pref-submit');
  await press(page, 'header-back'); // monitoring -> trip
  await eligibleSignals(page);
  await expect(page.getByText('Off. Monitoring consent does not include contacting anyone', { exact: true })).toBeVisible();
  await expect(control(page, 'escalation-resolve')).toHaveCount(0);
  // Going back into the editor must show the revoked trip authorization.
  await editTripPrefs(page);
  await expect(control(page, 'pref-rec-c1')).toHaveCount(0);
  await press(page, 'header-back');
  await press(page, 'header-back');

  await account(page);
  // Defaults and this-trip consent are intentionally separate.
  await expect(control(page, 'pref-rec-c1')).toBeVisible();
  await page.reload();
  await expect(control(page, 'pref-rec-c1')).toBeVisible();
  await press(page, 'pref-preauth');
  await expect.poll(async () => (await readStore(page)).settings.safety.contactPreauth).toBe(false);
  await page.reload();
  await expect(control(page, 'pref-rec-c1')).toHaveCount(0);
  await page.getByRole('tab', { name: /Home/ }).click();
  await book(page);
});

test('sharing requires consent and browser forward/back cannot undo Stop sharing', async ({ page }) => {
  await book(page);
  await share(page);
  await press(page, 'share-stop');
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
  await page.goForward(); // revisit the share route after router.back()
  await expect(control(page, 'share-consent')).toBeVisible();
  await expect(control(page, 'share-stop')).toHaveCount(0);
  await page.goBack();
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
  await page.reload();
  await expect(control(page, 'trip-empty-home')).toBeVisible();
});

test('removing the final contact stops sharing and prunes persisted default recipients', async ({ page }) => {
  await book(page, { preauth: true, remember: true });
  await share(page);
  await press(page, 'share-back');
  await account(page);
  await press(page, 'contact-remove-c2');
  await press(page, 'contact-remove-c3');
  await press(page, 'contact-remove-c1');
  await expect.poll(async () => {
    const store = await readStore(page);
    return [store.contacts.length, store.settings.safety.preauthRecipients.length];
  }).toEqual([0, 0]);
  await returnToTrip(page);
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
  await eligibleSignals(page);
  await expect(page.getByText('On, but no recipient chosen', { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(control(page, 'escalation-resolve')).toHaveCount(0);
  await press(page, 'trip-share');
  await expect(control(page, 'share-add-contact')).toBeVisible();
  await expect(control(page, 'share-consent')).toBeDisabled();
  await page.reload();
  await expect(control(page, 'share-add-contact')).toBeVisible();
  await expect(control(page, 'share-consent')).toBeDisabled();
  await expect.poll(async () => (await readStore(page)).contacts).toEqual([]);
});

for (const ending of ['arrival', 'cancel']) {
  test(`${ending}: completion and privacy closure end permissions, including old browser routes and restored history`, async ({ page }) => {
    await book(page, { preauth: true });
    await share(page);
    await press(page, 'share-back');
    // Confirm that the live-trip editor and booking editor share the trip state.
    await editTripPrefs(page);
    await press(page, 'pref-submit');
    await press(page, 'header-back');
    await press(page, ending === 'arrival' ? 'demo-arrival' : 'demo-cancel');
    await expect(control(page, 'completed-next')).toBeVisible();
    await expect(page.getByText(ending === 'arrival' ? /You've arrived at/ : 'Trip cancelled', { exact: ending === 'cancel' })).toBeVisible();
    await press(page, 'completed-next');
    await expect(page.getByText('Location Sharing Stopped', { exact: true })).toBeVisible();
    await expect(page.getByText(/Expired at .*never used/)).toBeVisible();
    await expect(page.getByText(/Stopped automatically when the trip/)).toBeVisible();
    await expect.poll(async () => {
      const trip = (await readStore(page)).history[0];
      return trip && {
        phase: trip.phase, active: trip.sharing.active,
        sharingEnded: !!trip.sharing.endedAt, monitoringEnded: !!trip.monitor.endedAt,
      };
    }).toEqual({
      phase: ending === 'arrival' ? 'completed' : 'cancelled',
      active: false, sharingEnded: true, monitoringEnded: true,
    });

    // Expo replaces the trip route and pops saved editors. The previous
    // browser entry is the vehicle chooser, not an assumed editor stack.
    await page.goBack();
    await expect(page).toHaveURL(/\/vehicle$/);
    await expect(control(page, 'vehicle-confirm')).toBeVisible();
    await expect(control(page, 'share-stop')).toHaveCount(0);
    await expect(control(page, 'demo-signal')).toHaveCount(0);
    await expect(control(page, 'monitoring-edit')).toHaveCount(0);
    await page.goForward();
    await expect(page).toHaveURL(/\/closure$/);
    await expect(control(page, 'closure-done')).toBeVisible();
    await press(page, 'closure-done');
    await expect(control(page, 'home-recent-0')).toBeVisible();
    await expect(control(page, 'home-return-trip')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/vehicle$/);
    await expect(control(page, 'vehicle-confirm')).toBeVisible();
    await expect(control(page, 'monitoring-edit')).toHaveCount(0);

    // A full document reload must not turn the persisted receipt into a live trip.
    await page.goto('/share');
    await expect(control(page, 'share-consent')).toBeDisabled();
    await expect(page.getByText(/No active trip. Sharing can only start/)).toBeVisible();
    await page.goto('/closure');
    await expect(page.getByText('Nothing to close', { exact: true })).toBeVisible();
    const stored = await readStore(page);
    expect(stored.history).toHaveLength(1);
    expect(stored.history[0].sharing.active).toBe(false);
  });
}

test('an ended trip locks preferences reached through an old booking route', async ({ page }) => {
  await book(page, { preauth: true });
  await press(page, 'demo-arrival');
  await press(page, 'completed-next');
  await expect(control(page, 'closure-done')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/vehicle$/);
  await press(page, 'vehicle-confirm');
  await expect(page.getByText('This trip has ended. Its permissions are closed and cannot be changed or reopened.', { exact: true })).toBeVisible();
  await expect(control(page, 'pref-preauth')).toBeDisabled();
  await expect(control(page, 'pref-submit')).toHaveCount(0);
  await expect(control(page, 'pref-back')).toBeVisible();
  await page.goBack();
  await page.goForward();
  await expect(control(page, 'pref-back')).toBeVisible();
  await expect(control(page, 'pref-submit')).toHaveCount(0);
});
