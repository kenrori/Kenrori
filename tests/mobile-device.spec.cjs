const { test, expect } = require('@playwright/test');

// Practical layout checks use the real reader, CSS and TTS UI. The catalog and
// unavailable local speech service are fixtures; no account or production writes.
const BASE = process.env.KENRORI_TEST_URL || 'http://127.0.0.1:8080/';
const ORIGIN = new URL(BASE).origin;
const SLUG = 'e2e-mobile-device';
const paragraphs = Array.from({ length: 24 }, (_, i) =>
  `Đoạn ${i + 1}. ` + 'Gió đầu mùa đi qua thư viện, người đọc lật trang và tiếp tục câu chuyện. '.repeat(5)
).join('\n\n');
const fixture = {
  tips: [], links: [], guides: [], videos: [], projects: [], manga: [],
  site: { tcap: false, seirin: { on: false }, game: false, cmt: 'off', noEpub: true, tts: { cloud: false } },
  novels: [{
    slug: SLUG, title: 'Truyện để thử trên màn hình nhỏ', author: 'Fixture',
    format: 'Light Novel', status: 'Hoàn thành', genres: [], country: 'vn',
    chapters: [
      { t: 'Chương 1: Mở đầu', text: paragraphs, date: '2025-01-01' },
      { t: 'Chương 2: Gió qua thư viện', text: paragraphs, date: '2025-01-02' },
      { t: 'Chương 3: Hẹn ngày gặp lại', text: paragraphs, date: '2025-01-03' }
    ]
  }]
};

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  const audit = page.__mobileDeviceAudit = { errors: [], mutations: [], blocked: [] };
  page.on('pageerror', error => audit.errors.push(error.message));
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (!['GET', 'HEAD'].includes(request.method())) {
      audit.mutations.push({ method: request.method(), url: url.href });
      return route.abort('blockedbyclient');
    }
    if (url.origin !== ORIGIN) {
      audit.blocked.push(url.href);
      return route.abort('blockedbyclient');
    }
    if (url.pathname.endsWith('/data.json')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) });
    }
    if (url.pathname.includes('/truyen/') && request.method() === 'HEAD') {
      return route.fulfill({ status: 404, body: '' });
    }
    return route.continue();
  });
  await page.addInitScript(() => {
    localStorage.setItem('bmauto', '0');
    const localVoice = window.speechSynthesis?.getVoices?.().find(v => v.localService && /^vi(?:\b|[-_])/i.test(v.lang || ''));
    const needsSpeechFixture = !localVoice || !window.SpeechSynthesisUtterance;
    const speech = window.__mobileSpeechAudit = { mocked: needsSpeechFixture, calls: 0, cancels: 0 };
    let voiceName = localVoice?.name;
    if (needsSpeechFixture) {
      const voice = { name: 'Giọng Việt kiểm thử cục bộ', lang: 'vi-VN', localService: true, default: true, voiceURI: 'fixture:vi-VN' };
      voiceName = voice.name;
      const synth = new EventTarget();
      synth.getVoices = () => [voice];
      synth.speak = utterance => { speech.calls++; speech.text = utterance.text; };
      synth.cancel = () => { speech.cancels++; };
      synth.pause = () => {};
      synth.resume = () => {};
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class {
        constructor(text) { this.text = text; }
      } });
    }
    localStorage.setItem('tts', JSON.stringify({ on: true, voice: voiceName, next: false, follow: false, title: false }));
  });
});

test.afterEach(async ({ page }, testInfo) => {
  const audit = page.__mobileDeviceAudit;
  const speech = await page.evaluate(() => window.__mobileSpeechAudit).catch(() => null);
  await testInfo.attach('mobile-device-audit', { body: JSON.stringify({ ...audit, speech }, null, 2), contentType: 'application/json' });
  expect(audit.errors, 'Mobile controls must not cause uncaught errors').toEqual([]);
  expect(audit.mutations, 'Mobile QA must not make network mutations').toEqual([]);
});

async function openReader(page) {
  await page.goto(new URL(`#novel/${SLUG}/1`, BASE).href, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.rh h1')).toHaveText(fixture.novels[0].chapters[1].t);
  await expect(page.locator('#rd > p')).toHaveCount(24);
  await expect(page.locator('#meta .reader-remaining')).toContainText('phút đọc');
}

const settingsButton = page => page.locator('#rsb:visible, .mobile-reader-nav [data-settings]:visible').first();
const focusButton = page => page.locator('#fsb:visible, .mobile-reader-nav [data-focus]:visible').first();

async function expectUncovered(locator, message = 'Touch target receives the tap at its center') {
  await expect.poll(() => locator.evaluate(el => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    return r.width > 0 && r.height > 0 && x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight && !!hit && (hit === el || el.contains(hit));
  }), { message }).toBe(true);
}

async function expectInViewport(locator) {
  await expect.poll(() => locator.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
  }), { message: 'The entire control panel stays inside the viewport' }).toBe(true);
}

async function expectPanel(page) {
  const panel = page.locator('#rsp');
  await expect(panel).toBeVisible();
  await expectInViewport(panel);
  const metrics = await panel.evaluate(el => ({
    content: el.scrollHeight, visible: el.clientHeight,
    overflow: getComputedStyle(el).overflowY, width: el.scrollWidth, availableWidth: el.clientWidth
  }));
  expect(metrics.width).toBeLessThanOrEqual(metrics.availableWidth + 1);
  if (metrics.content > metrics.visible + 1) expect(['auto', 'scroll']).toContain(metrics.overflow);
}

async function panelTop(page) {
  await page.locator('#rsp').evaluate(el => el.scrollTo({ top: 0, behavior: 'instant' }));
  await expectUncovered(page.locator('#rsp .stp').first().getByRole('button', { name: 'Tăng', exact: true }));
}

async function panelBottom(page) {
  await page.locator('#rsp').evaluate(el => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('#rsp .rsmore')).toBeInViewport();
  await expectUncovered(page.locator('#rsp .rsmore'), 'The final settings link remains touch reachable');
}

async function expectFooter(page) {
  const nav = page.locator('.mobile-reader-nav');
  await expect(nav).toBeVisible();
  await expectInViewport(nav);
  await expect(nav.locator('[data-step="-1"]')).toHaveText('‹ Trước');
  await expect(nav.locator('[data-step="1"]')).toHaveText('Sau ›');
  const counter = nav.locator('.reader-remaining');
  await expect(counter).toContainText('phút đọc');
  await expectInViewport(counter);
  const clipped = await counter.evaluate(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
  expect(clipped, 'Remaining-time text must not be clipped').toBe(false);
  for (const button of await nav.locator('button').all()) {
    const r = await button.boundingBox();
    expect(r.height).toBeGreaterThanOrEqual(44);
    await expectUncovered(button);
  }
}

async function expectPlayerDock(page, panelOpen = false) {
  await expect(page.locator('#ttsbar')).toBeVisible();
  await expectInViewport(page.locator('#ttsbar'));
  await expect.poll(() => page.evaluate(panelOpen => {
    const player = document.querySelector('#ttsbar').getBoundingClientRect();
    const nav = document.querySelector('.mobile-reader-nav');
    const navShown = nav && getComputedStyle(nav).display !== 'none';
    const panel = document.querySelector('#rsp');
    return {
      navClear: !navShown || player.bottom <= nav.getBoundingClientRect().top + 1,
      panelClear: !panelOpen || panel.getBoundingClientRect().bottom <= player.top + 1
    };
  }, panelOpen)).toEqual({ navClear: true, panelClear: true });
  for (const button of await page.locator('#ttsbar button').all()) {
    await expectInViewport(button);
    await expectUncovered(button, 'Every player control remains touch reachable');
  }
}

async function capture(page, testInfo, name) {
  await testInfo.attach(name, { body: await page.screenshot({ fullPage: false }), contentType: 'image/png' });
}

for (const viewport of [
  { width: 390, height: 844 }, { width: 320, height: 568 },
  { width: 844, height: 390 }, { width: 896, height: 414 }
]) {
  test(`all reader settings remain reachable with enlarged text at ${viewport.width}x${viewport.height}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await openReader(page);
    await settingsButton(page).tap();
    await expectPanel(page);
    await panelTop(page);
    for (let i = 0; i < 7; i++) await page.locator('#rsp .stp').first().getByRole('button', { name: 'Tăng', exact: true }).tap();
    await expect(page.locator('#rd')).toHaveCSS('font-size', '32px');
    await page.locator('#rsp .stp').nth(1).getByRole('button', { name: 'Tăng', exact: true }).tap();
    await expect(page.locator('#rd')).toHaveCSS('line-height', '64px');
    await page.locator('#rsp [data-v="sans"]').tap();
    await expect(page.locator('#rd')).toHaveClass(/\bsans\b/);
    await page.locator('#rsp [data-v="sepia"]').tap();
    await expect(page.locator('#rd')).toHaveClass(/\bsepia\b/);
    await page.locator('#rsp [data-v="w"]').tap();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('rs')).w)).toBe('w');
    await expectPanel(page);
    await panelBottom(page);
    await panelTop(page);
    if (viewport.width <= 760) await expectFooter(page);
    else await expectInViewport(page.locator('.reader-floating-time'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width + 1);
    await capture(page, testInfo, `settings-${viewport.width}x${viewport.height}-32px`);
    await page.locator('#rsp .x').tap();
    await expect(page.locator('#rsp')).toBeHidden();
    await expect(settingsButton(page)).toHaveAttribute('aria-expanded', 'false');
  });
}

for (const viewports of [
  { portrait: { width: 390, height: 844 }, landscape: { width: 844, height: 390 } },
  { portrait: { width: 320, height: 568 }, landscape: { width: 896, height: 414 } }
]) {
  test(`listening, settings, fullscreen and chapter navigation coexist at ${viewports.portrait.width}px and after rotation`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewports.portrait);
    await openReader(page);
    // Exercise the production entry point and player; do not call TTS.play/attach.
    await page.getByRole('button', { name: 'Nghe chương này', exact: true }).tap();
    await expect(page.locator('#ttsbar')).toContainText(fixture.novels[0].chapters[1].t);
    await expect(page.locator('#ttsbar [data-t="voice"]')).toBeVisible();
    await expect(page.locator('#ttsbar [data-t="voice"]')).toHaveAttribute('aria-label', 'Đổi giọng đọc');
    await expect(page.locator('#ttsbar [data-t="pp"]')).toHaveAttribute('aria-label', 'Tạm dừng');
    await page.locator('#ttsbar [data-t="pp"]').tap();
    await expect(page.locator('#ttsbar [data-t="pp"]')).toHaveAttribute('aria-label', 'Đọc tiếp');
    await expectPlayerDock(page);
    await expectFooter(page);
    await capture(page, testInfo, `listening-${viewports.portrait.width}x${viewports.portrait.height}`);

    await settingsButton(page).tap();
    await expectPanel(page);
    await expectPlayerDock(page, true);
    await panelBottom(page);
    await panelTop(page);
    await page.locator('#rsp .x').tap();
    await focusButton(page).tap();
    await expect(page.locator('body')).toHaveClass(/\breader-focus\b/);
    await expect(focusButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expectPlayerDock(page);
    await expectUncovered(focusButton(page), 'The fullscreen exit stays reachable with the player open');
    await focusButton(page).tap();
    await expect(page.locator('body')).not.toHaveClass(/\breader-focus\b/);
    await page.setViewportSize(viewports.portrait);

    await settingsButton(page).tap();
    await expect(page.locator('#rsp')).toBeVisible();
    await page.setViewportSize(viewports.landscape);
    await expectPanel(page);
    await expectPlayerDock(page, true);
    await panelBottom(page);
    await panelTop(page);
    await page.locator('#rsp .stp').first().getByRole('button', { name: 'Tăng', exact: true }).tap();
    await expect(page.locator('#rd')).toHaveCSS('font-size', '20px');
    await capture(page, testInfo, `listening-settings-${viewports.landscape.width}x${viewports.landscape.height}`);
    await page.locator('#rsp .x').tap();

    await page.setViewportSize(viewports.portrait);
    await expectPlayerDock(page);
    await expectFooter(page);
    await page.locator('.mobile-reader-nav [data-step="1"]').tap();
    await expect(page.locator('.rh h1')).toHaveText(fixture.novels[0].chapters[2].t);
    await expect(page.locator('#ttsbar')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/\bttson\b/);
    await expect(page.locator('.mobile-reader-nav [data-step="1"]')).toBeDisabled();
    await page.locator('.mobile-reader-nav [data-step="-1"]').tap();
    await expect(page.locator('.rh h1')).toHaveText(fixture.novels[0].chapters[1].t);
  });
}

test('voice shortcut opens listening settings without remote speech', async ({page}) => {
  await openReader(page);
  await page.getByRole('button', {name:'Nghe chương này',exact:true}).click();
  await expect(page.locator('#ttsbar [data-t="voice"]')).toBeVisible();
  await page.locator('#ttsbar [data-t="voice"]').click();
  await expect(page).toHaveURL(/#cai-dat\/nghe$/);
  expect(page.__mobileDeviceAudit.mutations).toEqual([]);
});
