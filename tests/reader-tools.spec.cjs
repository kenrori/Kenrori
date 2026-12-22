const { test, expect } = require('@playwright/test');

const BASE = process.env.KENRORI_TEST_URL || 'http://127.0.0.1:8080/';
const ORIGIN = new URL(BASE).origin;
const SLUG = 'e2e-reader-tools';
const COUNTS = [220, 22, 440, 88, 660, 44, 220, 66];
const words = (count, label) => [label, ...Array(count - 1).fill('từ')].join(' ');
const prose = COUNTS.map((count, index) => words(count, `Đoạn_${index + 1}`));
prose[0] += '[^long-note]';
const caption = words(330, 'Chú_thích_ảnh');
const footnote = words(660, 'Chú_thích_cuối_chương');
const illustration = `[img: images/__reader_tools__/illustration.png | ${caption}]`;
const chapter = [...prose.slice(0, 3), illustration, ...prose.slice(3), `[^long-note]: ${footnote}`].join('\n\n');
const fixture = {
  tips: [], links: [], guides: [], videos: [], projects: [],
  manga: [{
    slug: 'e2e-reader-tools-manga', title: 'Kiểm thử toàn màn hình manga',
    status: 'Hoàn thành', genres: [], country: 'jp',
    chapters: [{ t: 'Chương ảnh', date: '2025-01-01', pages: [
      'images/__reader_tools__/illustration.png', 'images/__reader_tools__/illustration.png'
    ] }]
  }],
  site: { tcap: false, seirin: { on: false }, game: false, cmt: 'off', noEpub: true },
  novels: [{
    slug: SLUG, title: 'Kiểm thử công cụ đọc', author: 'Fixture', format: 'Light Novel',
    status: 'Hoàn thành', genres: [], country: 'vn', desc: 'Nội dung kiểm thử cục bộ.',
    chapters: [
      // Deliberately inaccurate catalog metadata: remaining time must use prose.
      { t: 'Chương nhiều đoạn', text: chapter, words: 9999, date: '2025-01-01' },
      { t: 'Chương kế tiếp', text: [1, 2, 3, 4].map(n => words(220, `Đoạn_mới_${n}`)).join('\n\n'), words: 880, date: '2025-01-02' },
      { t: 'Chỉ có minh họa', text: illustration + '\n\n[^orphan]: ' + footnote, date: '2025-01-03' }
    ]
  }]
};

test.use({
  viewport: { width: 390, height: 844 }, hasTouch: true,
  reducedMotion: 'reduce', serviceWorkers: 'block'
});

test.beforeEach(async ({ page }) => {
  page.__readerAudit = { errors: [], mutations: [], blocked: [] };
  page.on('pageerror', error => page.__readerAudit.errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('bmauto', '0'));
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (!['GET', 'HEAD'].includes(request.method())) {
      page.__readerAudit.mutations.push({ method: request.method(), url: url.href });
      return route.abort('blockedbyclient');
    }
    if (url.origin !== ORIGIN) {
      page.__readerAudit.blocked.push(url.href);
      return route.abort('blockedbyclient');
    }
    if (url.pathname.endsWith('/data.json')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) });
    }
    if (url.pathname.endsWith('/images/__reader_tools__/illustration.png')) {
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body:
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#b7cce8"/></svg>' });
    }
    if (url.pathname.includes('/truyen/') && request.method() === 'HEAD') {
      return route.fulfill({ status: 404, body: '' });
    }
    return route.continue();
  });
});

test.afterEach(async ({ page }, testInfo) => {
  const audit = page.__readerAudit;
  if (audit.errors.length || audit.mutations.length || testInfo.status !== testInfo.expectedStatus) {
    await testInfo.attach('reader-tools-audit', { body: JSON.stringify(audit, null, 2), contentType: 'application/json' });
  }
  expect(audit.errors, 'No uncaught errors while using reader tools').toEqual([]);
  expect(audit.mutations, 'Reader tests must not perform network mutations').toEqual([]);
});

async function openChapter(page, index = 0) {
  await page.goto(new URL(`#novel/${SLUG}/${index}`, BASE).href, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#rd')).toBeVisible();
  await expect(page.locator('.rh h1')).toHaveText(fixture.novels[0].chapters[index].t);
  await expect.poll(() => snapshot(page)).not.toBeNull();
}

const mobileToggle = page => page.locator('.mobile-reader-nav [data-focus]');
const remaining = page => page.locator('#meta .reader-remaining');
const mobileRemaining = page => page.locator('.mobile-reader-nav .reader-remaining');
async function snapshot(page) { return page.evaluate(() => window.ReaderProgress.snapshot()); }

async function settleIllustrations(page) {
  // Lazy images change subsequent paragraph positions when their size becomes
  // known. Visit and decode them before measuring a fixed prose target.
  for (const illustration of await page.locator('#rd .rimg img').all()) {
    if (!await illustration.evaluate(img => img.complete && img.naturalWidth > 0)) {
      await illustration.scrollIntoViewIfNeeded();
    }
    await expect.poll(() => illustration.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await illustration.evaluate(img => img.decode());
  }
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function scrollAtParagraph(page, index, fraction = 0) {
  // The public snapshot supplies the actual unobscured reading line. The expected
  // word/minute counts below come from the independent fixture, not module code.
  await settleIllustrations(page);
  for (let i = 0; i < 2; i++) {
    await page.evaluate(({ index, fraction }) => {
      const p = document.querySelectorAll('#rd > p')[index];
      const r = p.getBoundingClientRect();
      const line = window.ReaderProgress.snapshot().readingLine;
      // Two animation frames do not guarantee that a smooth scroll has ended.
      scrollTo({ top: scrollY + r.top + r.height * fraction - line, behavior: 'instant' });
    }, { index, fraction });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
}

async function mockFullscreen(page, mode) {
  await page.addInitScript(mode => {
    const state = window.__readerFullscreenMock = { calls: 0, exits: 0, element: null, jobs: [] };
    const change = () => document.dispatchEvent(new Event('fullscreenchange'));
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => mode !== 'absent' });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => state.element });
    for (const name of ['webkitFullscreenEnabled', 'webkitFullScreenEnabled']) {
      Object.defineProperty(document, name, { configurable: true, value: false });
    }
    for (const proto of [Element.prototype, HTMLElement.prototype]) {
      for (const name of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) {
        Object.defineProperty(proto, name, { configurable: true, writable: true, value: undefined });
      }
    }
    if (mode !== 'absent') {
      Element.prototype.requestFullscreen = function () {
        state.calls++;
        if (mode === 'reject') return Promise.reject(new DOMException('Denied by test platform', 'NotAllowedError'));
        const target = this;
        return new Promise((resolve, reject) => {
          const job = {
            resolve() { state.element = target; change(); resolve(); },
            reject() { reject(new DOMException('Delayed denial by test platform', 'NotAllowedError')); }
          };
          state.jobs.push(job);
          if (mode === 'success') state.jobs.shift().resolve();
        });
      };
      // The element itself normally inherits this method from Element.prototype.
      delete HTMLElement.prototype.requestFullscreen;
    }
    document.exitFullscreen = async () => { state.exits++; state.element = null; change(); };
    state.settle = outcome => {
      const job = state.jobs.shift();
      if (!job) throw new Error('No pending fullscreen request');
      job[outcome]();
    };
    state.externalExit = () => { state.element = null; change(); };
  }, mode);
}

async function observeNativeFullscreen(page) {
  await page.addInitScript(() => {
    const state = window.__readerNativeFullscreen = {
      calls: 0, failures: [], enabled: document.fullscreenEnabled !== false, hasMethod: false
    };
    for (const proto of [Element.prototype, HTMLElement.prototype]) {
      for (const name of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) {
        const descriptor = Object.getOwnPropertyDescriptor(proto, name);
        const native = descriptor?.value;
        if (typeof native !== 'function') continue;
        if (name === 'requestFullscreen') state.hasMethod = true;
        Object.defineProperty(proto, name, { ...descriptor, value: function (...args) {
          state.calls++;
          try {
            const result = native.apply(this, args);
            if (result?.then) result.then(() => {}, error => state.failures.push(String(error)));
            return result;
          } catch (error) { state.failures.push(String(error)); throw error; }
        } });
      }
    }
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`fullscreen uses the native API or an explained platform fallback at ${viewport.width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await observeNativeFullscreen(page);
    await openChapter(page);
    const toggle = viewport.width <= 760 ? mobileToggle(page) : page.locator('#fsb[data-focus]');
    await expect(toggle).toBeVisible();
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => {
      const s = window.__readerNativeFullscreen;
      if (document.fullscreenElement || document.webkitFullscreenElement) return 'native';
      if (s.failures.length) return 'denied';
      if (s.calls) return 'pending';
      if (!s.enabled || !s.hasMethod) return 'unavailable';
      return 'pending';
    })).not.toBe('pending');
    const actual = await page.evaluate(() => ({
      ...window.__readerNativeFullscreen,
      element: (document.fullscreenElement || document.webkitFullscreenElement)?.tagName || null,
      mode: document.body.dataset.readerFullscreen || null
    }));
    await testInfo.attach(`fullscreen-platform-${viewport.width}`, { body: JSON.stringify(actual, null, 2), contentType: 'application/json' });
    console.log('[reader-fullscreen] ' + JSON.stringify({ browser: testInfo.project.name, width: viewport.width, ...actual }));
    if (actual.element) {
      expect(actual.element).toBe('HTML');
      expect(actual.calls).toBeGreaterThan(0);
      await expect(page.locator('body')).toHaveAttribute('data-reader-fullscreen', 'native');
      if (viewport.width > 760) await page.keyboard.press('Escape');
      else {
        // A browser/UI-driven exit fires the same native event as an external
        // exit. Use the real API; do not simulate the event in this case.
        await page.evaluate(async () => {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          await exit.call(document);
        });
      }
    } else {
      expect(!actual.enabled || !actual.hasMethod || actual.failures.length > 0).toBe(true);
      await expect(page.locator('body')).toHaveAttribute('data-reader-fullscreen', 'focus');
      await toggle.tap();
    }
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('body')).not.toHaveClass(/\breader-focus\b/);
    await expect.poll(() => page.evaluate(() => document.fullscreenElement || document.webkitFullscreenElement || null)).toBeNull();
  });
}

for (const mode of ['absent', 'reject']) {
  test(`fullscreen falls back to focus mode when the API is ${mode}, and Escape exits`, async ({ page }) => {
    await mockFullscreen(page, mode);
    await openChapter(page);
    await mobileToggle(page).tap();
    await expect(page.locator('body')).toHaveAttribute('data-reader-fullscreen', 'focus');
    await expect(page.locator('body')).toHaveClass(/\breader-focus\b/);
    await expect(page.locator('#top')).toBeHidden();
    await expect(page.locator('.rbar')).toBeHidden();
    await expect(mobileToggle(page)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await snapshot(page)).readingLine).toBe(14);
    expect(await page.evaluate(() => window.__readerFullscreenMock.calls)).toBe(mode === 'reject' ? 1 : 0);
    await page.keyboard.press('Escape');
    await expect(page.locator('body')).not.toHaveClass(/\breader-focus\b/);
    await expect(mobileToggle(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.rbar')).toBeVisible();
  });
}

test('external fullscreenchange synchronizes both controls without entering fallback', async ({ page }) => {
  await mockFullscreen(page, 'success');
  await openChapter(page);
  await mobileToggle(page).tap();
  await expect(page.locator('body')).toHaveAttribute('data-reader-fullscreen', 'native');
  await expect(mobileToggle(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#fsb[data-focus]')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => window.__readerFullscreenMock.externalExit());
  await expect(mobileToggle(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#fsb[data-focus]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).not.toHaveClass(/\breader-focus\b/);
  expect(await page.locator('body').getAttribute('data-reader-fullscreen')).toBeNull();
});

test('manga fullscreen controls share state and do not display prose reading time', async ({ page }) => {
  await mockFullscreen(page, 'success');
  await page.goto(new URL('#manga/e2e-reader-tools-manga/0', BASE).href, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#mr')).toBeVisible();
  await page.locator('.mrh [data-focus]').tap();
  await expect(page.locator('body')).toHaveAttribute('data-reader-fullscreen', 'native');
  await expect(page.locator('.mrh [data-focus]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#mrp [data-focus]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#mrk').tap();
  await page.locator('#mrp [data-focus]').tap();
  await expect(page.locator('.mrh [data-focus]')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.evaluate(() => window.__readerFullscreenMock.element)).toBeNull();
  await expect(page.locator('.reader-remaining')).toHaveCount(0);
  expect(await snapshot(page)).toBeNull();
});

for (const outcome of ['resolve', 'reject']) {
  test(`a fullscreen request that ${outcome}s after navigation cannot reactivate the old reader`, async ({ page }) => {
    await mockFullscreen(page, 'deferred');
    await openChapter(page);
    await mobileToggle(page).tap();
    await expect.poll(() => page.evaluate(() => window.__readerFullscreenMock.calls)).toBe(1);
    await page.locator('.mobile-reader-nav [data-step="1"]').tap();
    await expect(page.locator('.rh h1')).toHaveText('Chương kế tiếp');
    await page.evaluate(outcome => window.__readerFullscreenMock.settle(outcome), outcome);
    await expect(mobileToggle(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('body')).not.toHaveClass(/\breader-focus\b/);
    await expect.poll(() => page.evaluate(() => window.__readerFullscreenMock.element?.tagName || null)).toBeNull();
    await expect(remaining(page)).toHaveText('Còn khoảng 4 phút đọc');
  });
}

test('remaining time counts prose and excludes image captions, footnotes, and catalog metadata', async ({ page }) => {
  await openChapter(page);
  await expect(page.locator('#rd > p')).toHaveCount(COUNTS.length);
  await expect(page.locator('#rd figcaption')).toContainText('Chú_thích_ảnh');
  await expect(page.locator('#fns')).toContainText('Chú_thích_cuối_chương');
  await expect(remaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  await expect(mobileRemaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  await expect(mobileRemaining(page)).toBeVisible();
  const progress = await snapshot(page);
  expect(progress.totalWords).toBe(1760);
  expect(progress.remainingWords).toBe(1760);
  expect(progress.complete).toBe(false);
});

test('remaining time follows unequal paragraph lengths and increases when scrolling back', async ({ page }) => {
  await openChapter(page);
  await expect(remaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  await scrollAtParagraph(page, 4);
  await expect(remaining(page)).toHaveText('Còn khoảng 5 phút đọc');
  await expect(mobileRemaining(page)).toHaveText('Còn khoảng 5 phút đọc');
  await scrollAtParagraph(page, 7);
  await expect(remaining(page)).toHaveText('Còn dưới 1 phút đọc');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(remaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  await expect(mobileRemaining(page)).toHaveText('Còn khoảng 8 phút đọc');
});

test('desktop keeps the remaining-time indicator visible while reading and in focus fallback', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mockFullscreen(page, 'absent');
  await openChapter(page);
  await scrollAtParagraph(page, 4);
  const floating = page.locator('.reader-floating-time.reader-remaining');
  await expect(remaining(page)).not.toBeInViewport();
  await expect(floating).toBeVisible();
  await expect(floating).toHaveText('Còn khoảng 5 phút đọc');
  const bounds = await floating.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(1281);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(801);
  await page.locator('#fsb[data-focus]').tap();
  await expect(page.locator('body')).toHaveAttribute('data-reader-fullscreen', 'focus');
  await expect(floating).toBeVisible();
  await expect(floating).toBeInViewport();
  await expect.poll(async () => {
    const shown = await floating.textContent();
    return !!shown && shown === await remaining(page).textContent();
  }).toBe(true);
});

test('remaining time reaches completion only after the prose and resets on upward scroll', async ({ page }) => {
  await openChapter(page);
  await expect(remaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  await settleIllustrations(page);
  await page.evaluate(() => {
    const paragraphs = document.querySelectorAll('#rd > p');
    const last = paragraphs[paragraphs.length - 1];
    const range = document.createRange();
    range.selectNodeContents(last);
    scrollTo({ top: scrollY + range.getBoundingClientRect().bottom, behavior: 'instant' });
    range.detach();
  });
  await expect.poll(() => page.evaluate(() => {
    const paragraphs = document.querySelectorAll('#rd > p');
    const range = document.createRange();
    range.selectNodeContents(paragraphs[paragraphs.length - 1]);
    const unreadPixels = range.getBoundingClientRect().bottom - window.ReaderProgress.snapshot().readingLine;
    range.detach();
    return unreadPixels;
  }), { message: 'Final prose is above the unobscured reading line before expecting completion' }).toBeLessThanOrEqual(0);
  await expect(remaining(page)).toHaveText('Đã đến cuối chương');
  await expect(mobileRemaining(page)).toHaveText('Đã đến cuối chương');
  expect((await snapshot(page)).complete).toBe(true);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(remaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  expect((await snapshot(page)).complete).toBe(false);
});

test('remaining time recalculates after resizing the reader', async ({ page }) => {
  await openChapter(page);
  await scrollAtParagraph(page, 4, 0.3);
  await page.setViewportSize({ width: 320, height: 700 });
  // Snapshot, independent geometry, and rendered labels must describe one frame;
  // a later layout update can legitimately change a previously captured string.
  await expect.poll(() => page.evaluate(counts => {
    const state = window.ReaderProgress.snapshot();
    if (!state) return { active: false };
    const expectedWords = [...document.querySelectorAll('#rd > p')].reduce((sum, p, i) => {
      const range = document.createRange();
      range.selectNodeContents(p);
      const r = range.getBoundingClientRect();
      range.detach();
      return sum + counts[i] * Math.max(0, Math.min(1, (r.bottom - state.readingLine) / r.height));
    }, 0);
    const expectedText = state.remainingWords <= 220 ? 'Còn dưới 1 phút đọc' : `Còn khoảng ${Math.ceil(state.remainingWords / 220)} phút đọc`;
    return {
      active: true, totalWords: state.totalWords, viewportWidth: innerWidth,
      validWords: Number.isFinite(state.remainingWords) && state.remainingWords > 0 && state.remainingWords <= state.totalWords,
      geometryMatches: Math.abs(state.remainingWords - expectedWords) <= 1,
      headerMatches: document.querySelector('#meta .reader-remaining').textContent === expectedText,
      mobileMatches: document.querySelector('.mobile-reader-nav .reader-remaining').textContent === expectedText,
      remainingWords: state.remainingWords, expectedWords, expectedText
    };
  }, COUNTS), { message: 'Resized progress and both labels match the current prose geometry' }).toMatchObject({
    active: true, totalWords: 1760, viewportWidth: 320,
    validWords: true, geometryMatches: true, headerMatches: true, mobileMatches: true
  });
  await expect(mobileRemaining(page)).toBeInViewport();
  const bounds = await mobileRemaining(page).boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(321);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(701);
});

test('chapter navigation resets progress and quick search disposes the previous reader', async ({ page }) => {
  await openChapter(page);
  await scrollAtParagraph(page, 7);
  await expect(remaining(page)).toHaveText('Còn dưới 1 phút đọc');
  await page.locator('.mobile-reader-nav [data-step="1"]').tap();
  await expect(page.locator('.rh h1')).toHaveText('Chương kế tiếp');
  await expect(remaining(page)).toHaveText('Còn khoảng 4 phút đọc');
  expect((await snapshot(page)).totalWords).toBe(880);
  await page.locator('#q').fill('Kiểm thử');
  await expect(page.locator('#app')).toContainText('Kết quả cho');
  await expect(page.locator('#rd')).toHaveCount(0);
  await expect(page.locator('.reader-remaining')).toHaveCount(0);
  await expect.poll(() => snapshot(page)).toBeNull();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.evaluate(() => dispatchEvent(new Event('scroll')));
  await expect(page.locator('#app')).toContainText('Kết quả cho');
  await expect.poll(() => snapshot(page)).toBeNull();
});

test('detaching the prose stops progress updates without touching stale nodes', async ({ page }) => {
  await openChapter(page);
  await expect(remaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  await page.evaluate(() => {
    document.querySelector('#rd').remove();
    dispatchEvent(new Event('scroll'));
    dispatchEvent(new Event('resize'));
  });
  await expect.poll(() => snapshot(page)).toBeNull();
  const after = await remaining(page).textContent();
  await page.evaluate(() => { dispatchEvent(new Event('scroll')); dispatchEvent(new Event('resize')); });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await remaining(page).textContent()).toBe(after);
});

test('an illustration-only chapter does not inherit a remaining-time label', async ({ page }) => {
  await openChapter(page);
  await expect(remaining(page)).toHaveText('Còn khoảng 8 phút đọc');
  await page.locator('.rbar select[aria-label="Chọn chương"]').selectOption('2');
  await expect(page.locator('.rh h1')).toHaveText('Chỉ có minh họa');
  await expect(page.locator('#rd > p')).toHaveCount(0);
  await expect(remaining(page)).toBeHidden();
  await expect(mobileRemaining(page)).toBeHidden();
});
