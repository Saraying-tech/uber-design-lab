import { test, expect, control, press, readStore, STORE_KEY } from './helpers.mjs';

// Only this isolated browser context is affected. No real storage is filled.
async function rejectWrites(page, name) {
  await page.evaluate(({ key, name }) => {
    const original = Storage.prototype.setItem;
    window.storageFault = {
      attempts: 0,
      restore: () => { Storage.prototype.setItem = original; },
    };
    Storage.prototype.setItem = function (k, value) {
      if (k === key) {
        window.storageFault.attempts++;
        throw new DOMException('Injected storage write failure', name);
      }
      return original.call(this, k, value);
    };
  }, { key: STORE_KEY, name });
}

for (const error of ['SecurityError', 'QuotaExceededError']) {
  test(`${error}: unsaved authorizations and contacts stay session-only until retry succeeds`, async ({ page }) => {
    await page.getByRole('tab', { name: 'Account' }).click();
    await expect(control(page, 'storage-status')).toContainText('Saved on this device only');
    const before = await readStore(page);
    await rejectWrites(page, error);

    await press(page, 'pref-preauth');
    await press(page, 'pref-rec-c1');
    await press(page, 'contact-remove-c2');
    await expect(control(page, 'storage-status')).toContainText('Changes are not saved');
    await expect(control(page, 'storage-status')).toContainText('apply only to this session');
    await expect(control(page, 'storage-status')).not.toContainText('Saved on this device only');
    expect(await readStore(page)).toEqual(before);
    await expect(control(page, 'contact-remove-c2')).toHaveCount(0);

    // A denied retry must not clear the warning or claim success.
    const attempts = await page.evaluate(() => window.storageFault.attempts);
    await press(page, 'storage-retry');
    await expect.poll(() => page.evaluate(() => window.storageFault.attempts)).toBeGreaterThan(attempts);
    await expect(control(page, 'storage-status')).toContainText('Changes are not saved');
    expect(await readStore(page)).toEqual(before);

    // The warning follows navigation, including leaving the remembered form.
    await page.getByRole('tab', { name: /Home/ }).click();
    await expect(control(page, 'storage-warning')).toContainText('only to this session');
    await press(page, 'storage-review');
    await expect(control(page, 'storage-retry')).toBeVisible();
    await page.evaluate(() => window.storageFault.restore());
    await press(page, 'storage-retry');
    await expect(control(page, 'storage-status')).toContainText('Saved on this device only');
    const saved = await readStore(page);
    expect(saved.settings.safety.contactPreauth).toBe(true);
    expect(saved.settings.safety.preauthRecipients).toContain('c1');
    expect(saved.contacts.some((p) => p.id === 'c2')).toBe(false);
    await page.reload();
    await expect(control(page, 'pref-rec-c1')).toBeVisible();
    await expect(control(page, 'contact-remove-c2')).toHaveCount(0);
    await expect(control(page, 'storage-status')).toContainText('Saved on this device only');
  });
}

test('without a successful retry, reloading restores older saved choices, not rejected changes', async ({ page }) => {
  await page.getByRole('tab', { name: 'Account' }).click();
  await rejectWrites(page, 'QuotaExceededError');
  await press(page, 'contact-remove-c1');
  await expect(control(page, 'storage-status')).toContainText('Changes are not saved');
  await page.reload(); // Injection is removed on reload, like storage becoming available.
  await expect(control(page, 'contact-remove-c1')).toBeVisible();
});

test('a read denial does not overwrite unread data; explicit retry restores saved choices', async ({ page }) => {
  const before = await readStore(page);
  await page.addInitScript((key) => {
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    window.storageFault = {
      writes: 0,
      read: () => get.call(localStorage, key),
      restore: () => { Storage.prototype.getItem = get; Storage.prototype.setItem = set; },
    };
    Storage.prototype.getItem = function (k) {
      if (k === key) throw new DOMException('Injected read denial', 'SecurityError');
      return get.call(this, k);
    };
    Storage.prototype.setItem = function (k, value) {
      if (k === key) window.storageFault.writes++;
      return set.call(this, k, value);
    };
  }, STORE_KEY);
  await page.reload();
  await page.getByRole('tab', { name: 'Account' }).click();
  await expect(control(page, 'storage-status')).toContainText('Saved data could not be loaded');
  await expect(control(page, 'storage-status')).toContainText('discards changes made in this session');
  await press(page, 'contact-remove-c1');
  await expect(control(page, 'contact-remove-c1')).toHaveCount(0);
  expect(await page.evaluate(() => window.storageFault.writes)).toBe(0);
  expect(JSON.parse(await page.evaluate(() => window.storageFault.read()))).toEqual(before);
  await press(page, 'storage-retry');
  await expect(control(page, 'storage-status')).toContainText('Saved data could not be loaded');
  await page.evaluate(() => window.storageFault.restore());
  await press(page, 'storage-retry');
  await expect(control(page, 'storage-status')).toContainText('Saved on this device only');
  await expect(control(page, 'contact-remove-c1')).toBeVisible();
  expect(await readStore(page)).toEqual(before);
});
