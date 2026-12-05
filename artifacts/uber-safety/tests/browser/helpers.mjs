import { test as base, expect } from '@playwright/test';

export const STORE_KEY = 'uber-design-lab-v2';

// Each test receives a fresh browser context (including localStorage).
// Never clear or seed the creator's browser or connect to a real service.
export const test = base.extend({
  clockTime: [null, { option: true }],
  page: async ({ page, baseURL, clockTime }, use) => {
    const errors = [];
    const forbidden = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/*', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      // Metro's development error formatter is tooling, not a product API.
      if (url.origin === new URL(baseURL).origin
        && url.pathname === '/symbolicate' && request.method() === 'POST') {
        return route.continue();
      }
      if (url.origin !== new URL(baseURL).origin
        || url.pathname.startsWith('/api/')
        || !['GET', 'HEAD'].includes(request.method())) {
        forbidden.push(`${request.method()} ${url.origin}${url.pathname}`);
        return route.abort('blockedbyclient');
      }
      return route.continue();
    });
    // Install before navigation: timers created while mounting AppContext
    // must belong to this clock, not to the browser's original timer APIs.
    if (clockTime) {
      await page.clock.install({ time: clockTime });
      await page.clock.setFixedTime(clockTime);
    }
    await page.goto('/');
    await expect(control(page, 'home-recent-0')).toBeVisible();
    // Wait for the initial AsyncStorage hydration/save, not a guessed delay.
    await expect.poll(() => readStore(page)).not.toBeNull();
    await use(page);
    expect(errors, 'No uncaught browser errors').toEqual([]);
    expect(forbidden, 'No external services or API writes').toEqual([]);
  },
});

export { expect };

// Expo keeps previous screens mounted. Scope to visible controls so tests do
// not accidentally operate on an old form hidden behind the current screen.
export const control = (page, id) => page.locator(`[data-testid="${id}"]:visible`);
export const press = (page, id) => control(page, id).click();
export const readStore = (page) => page.evaluate((key) => {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}, STORE_KEY);

export async function book(page, { preauth = false, remember = false } = {}) {
  await press(page, 'home-recent-0');
  await press(page, 'vehicle-confirm');
  await expect(control(page, 'pref-rec-c1')).toHaveCount(0);
  if (preauth) {
    await press(page, 'pref-preauth');
    await expect(control(page, 'pref-submit')).toBeDisabled();
    await press(page, 'pref-rec-c1');
    // The two minimally selected fields may both be withdrawn.
    await press(page, 'pref-field-eta');
    await press(page, 'pref-field-route');
    await expect(control(page, 'pref-submit')).toBeDisabled();
    await press(page, 'pref-field-eta');
    await press(page, 'pref-wait-2');
  }
  if (remember) await press(page, 'pref-remember');
  await press(page, 'pref-submit');
  await expect(control(page, 'demo-route')).toBeEnabled();
  await expect(control(page, 'trip-share-card')).toContainText('Only you can see this trip');
}

export async function share(page, { duration = '30' } = {}) {
  await press(page, 'trip-share');
  await expect(control(page, 'share-consent')).toBeDisabled();
  await press(page, 'share-recipient-c1');
  await press(page, 'share-field-eta');
  await press(page, 'share-field-route');
  await expect(control(page, 'share-consent')).toBeDisabled();
  await press(page, 'share-field-eta');
  await press(page, `share-duration-${duration}`);
  await press(page, 'share-consent');
  await expect(control(page, 'share-stop')).toBeVisible();
  await expect(page.getByText('Jordan Ellis can see:', { exact: true })).toBeVisible();
  await expect(page.getByText(/Purpose: /)).toBeVisible();
}

export async function account(page) {
  await press(page, 'trip-home');
  await page.getByRole('tab', { name: 'Account' }).click();
  await expect(control(page, 'contact-remove-c1')).toBeVisible();
}

export async function returnToTrip(page) {
  // Expo's development-only nested-button diagnostic covers the bottom tabs
  // at phone sizes. Dismiss that known warning using its real close control;
  // do not force clicks through overlays or hide unexpected errors.
  const toast = page.locator('#error-toast');
  if (await toast.getByText(/cannot contain a nested/).isVisible()) {
    await toast.locator('button').click();
  }
  await page.getByRole('tab', { name: /Home/ }).click();
  await press(page, 'home-return-trip');
}

export async function editTripPrefs(page) {
  await press(page, 'trip-monitoring');
  await press(page, 'monitoring-edit');
}

export async function eligibleSignals(page) {
  await press(page, 'demo-route');
  await press(page, 'demo-wait');
  await press(page, 'demo-wait');
  await expect(page.getByText('A second signal was detected', { exact: true })).toHaveCount(0);
  await expect(control(page, 'escalation-resolve')).toHaveCount(0);
  await press(page, 'demo-signal');
}
