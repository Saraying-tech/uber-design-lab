import { test, expect, control, press, book, readStore } from './helpers.mjs';

test.use({ viewport: { width: 320, height: 568 } });

// Text-only 200% enlargement exercises reflow in RN Web. It is deliberately
// not described as native Dynamic Type or a screen-reader speech test.
async function enlargeText(page) {
  await page.evaluate(() => {
    const enlarge = () => {
      for (const element of document.querySelectorAll('div, input, textarea')) {
        if (element.dataset.a11yEnlarged
          || !(element.matches('input, textarea')
            || [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()))) continue;
        const style = getComputedStyle(element);
        const size = parseFloat(style.fontSize);
        const line = parseFloat(style.lineHeight);
        element.dataset.a11yEnlarged = 'true';
        element.style.fontSize = `${size * 2}px`;
        if (Number.isFinite(line)) element.style.lineHeight = `${line * 2}px`;
      }
    };
    new MutationObserver(enlarge).observe(document.body, { childList: true, subtree: true });
    enlarge();
  });
}

async function reachable(page, id) {
  const element = control(page, id);
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  expect(box.width, `${id} touch width`).toBeGreaterThanOrEqual(44);
  expect(box.height, `${id} touch height`).toBeGreaterThanOrEqual(44);
  expect(box.x, `${id} left edge`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${id} right edge`).toBeLessThanOrEqual(321);
  return element;
}

test('short-screen contact form: labels, keyboard focus, errors, selection and local save', async ({ page }) => {
  await page.getByRole('tab', { name: 'Account' }).click();
  await press(page, 'contact-add');
  await enlargeText(page);
  await expect(page.getByRole('heading', { name: 'Add trusted contact' })).toBeVisible();
  const name = page.getByRole('textbox', { name: 'Name, required' });
  const phone = page.getByRole('textbox', { name: 'Phone, required' });
  await name.focus();
  await page.keyboard.press('Tab');
  await expect(phone).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(control(page, 'person-rel-Family')).toBeFocused();
  await (await reachable(page, 'person-save')).click();
  await expect(name).toBeFocused();
  await expect(page.getByRole('alert')).toHaveText('Enter a name');
  await name.fill('Accessibility Demo');
  await name.press('Enter');
  await expect(phone).toBeFocused();
  await (await reachable(page, 'person-save')).click();
  await expect(phone).toBeFocused();
  await expect(page.getByRole('alert')).toHaveText('Enter at least 6 digits (demo)');
  await phone.fill('2025550148');
  const friend = await reachable(page, 'person-rel-Friend');
  await friend.focus();
  await expect(friend).toHaveCSS('outline-style', 'solid');
  await friend.press('Space');
  await expect(friend).toHaveAttribute('aria-pressed', 'true');
  await (await reachable(page, 'person-save')).click();
  await expect.poll(async () => (await readStore(page)).contacts.some((p) => p.name === 'Accessibility Demo')).toBe(true);
});

test('short-screen safety choices expose states and full action text at 200% text size', async ({ page }) => {
  await press(page, 'home-recent-0');
  await press(page, 'vehicle-confirm');
  await enlargeText(page);
  const monitoring = await reachable(page, 'pref-monitoring');
  await expect(monitoring).toHaveRole('switch');
  await expect(monitoring).toHaveAttribute('aria-checked', 'true');
  await (await reachable(page, 'pref-confirm-keep')).click();
  await (await reachable(page, 'pref-preauth')).click();
  const recipient = await reachable(page, 'pref-rec-c1');
  await expect(recipient).toHaveRole('checkbox');
  await expect(recipient).toHaveAttribute('aria-checked', 'false');
  await recipient.click();
  await expect(recipient).toHaveAttribute('aria-checked', 'true');
  const wait = await reachable(page, 'pref-wait-2');
  await wait.click();
  await expect(wait).toHaveAttribute('aria-pressed', 'true');
  await (await reachable(page, 'pref-submit')).click();
  await press(page, 'demo-route');
  const keep = await reachable(page, 'checkin-keep');
  await expect(keep).toHaveAccessibleName('Keep Monitoring');
  const label = keep.getByText('Keep Monitoring', { exact: true });
  expect(await label.evaluate((e) => e.scrollHeight <= e.clientHeight + 1)).toBe(true);
  await keep.click();
  await expect(control(page, 'checkin-confirm-keep')).toHaveAccessibleName('Keep Monitoring');
  await (await reachable(page, 'checkin-confirm-cancel')).click();
  await (await reachable(page, 'checkin-help')).click();
  await expect(page.getByRole('alert')).toContainText('No real call or message is made');
  await (await reachable(page, 'checkin-confirm-cancel')).click();
});

test('chat remains operable on a short screen with enlarged text and reduced keyboard space', async ({ page }) => {
  await book(page);
  await press(page, 'trip-chat');
  await enlargeText(page);
  await page.setViewportSize({ width: 320, height: 420 });
  const input = page.getByRole('textbox', { name: 'Message', exact: true });
  await input.fill('Short screen message');
  const send = await reachable(page, 'chat-send');
  await send.focus();
  await expect(send).toHaveCSS('outline-width', '2px');
  await send.press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.getByLabel('You: Short screen message', { exact: true })).toBeVisible();
  const quick = await reachable(page, 'chat-quick-2');
  await expect(quick).toHaveAccessibleName("Send quick reply: I'm wearing a dark jacket");
  await quick.click();
  await expect(page.getByLabel("You: I'm wearing a dark jacket", { exact: true })).toBeVisible();
  const messages = await page.locator('[aria-label^="You:"]').all();
  const labels = await Promise.all(messages.map((m) => m.getAttribute('aria-label')));
  expect(labels).toEqual(['You: Short screen message', "You: I'm wearing a dark jacket"]);
});
