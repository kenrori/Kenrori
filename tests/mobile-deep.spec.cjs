const { test, expect } = require('@playwright/test');

// These are browser tests of the real app/CSS with a small, deterministic catalog.
// They never connect to Supabase or use a signed-in account. External requests and
// every non-read HTTP method are blocked before the first document is loaded.
const BASE = process.env.KENRORI_TEST_URL || 'http://127.0.0.1:8080/';
const ORIGIN = new URL(BASE).origin;
const NOVEL = 'e2e-novel';
const MANGA = 'e2e-manga';
const NOVEL_TITLE = 'E2E Truyện Gió';
const MANGA_TITLE = 'E2E Manga Mây';
const firstText = [
  'Dấu mốc kiểm thử: <b>văn bản an toàn</b> & tên gốc 日本語.',
  ...Array.from({ length: 30 }, (_, i) =>
    `Đoạn ${i + 1}. ` + 'Gió đầu mùa đi qua thư viện, người đọc khẽ lật trang và tiếp tục câu chuyện. '.repeat(4))
].join('\n\n');
const secondText = 'NỘI DUNG CHƯƠNG HAI\n\n' + firstText;
const lastText = 'NỘI DUNG CHƯƠNG CUỐI\n\n' + firstText;
const fixture = {
  tips: [], links: [], guides: [], videos: [], projects: [],
  site: { tcap: false, seirin: { on: false }, game: false, cmt: 'off', noEpub: true },
  novels: [{
    slug: NOVEL, title: NOVEL_TITLE, orig: '風の物語', author: 'Tác giả kiểm thử',
    format: 'Light Novel', status: 'Đang dịch', genres: ['Fantasy'], country: 'jp',
    desc: 'Danh mục giả lập dùng cho kiểm thử, không thay đổi dữ liệu thật.',
    chapters: [
      { t: 'Chương 1: Bình minh', date: '2025-01-01', text: firstText, words: 440 },
      { t: 'Chương 2: Gió về', date: '2025-01-02', file: 'novels/__e2e__/chapter-2.txt', words: 660 },
      { t: 'Chương 3: Kết thúc', date: '2025-01-03', text: lastText, words: 220 }
    ]
  }],
  manga: [{
    slug: MANGA, title: MANGA_TITLE, orig: '雲の漫画', author: 'Họa sĩ kiểm thử',
    status: 'Hoàn thành', genres: ['Fantasy'], country: 'jp',
    desc: 'Ảnh giả lập được phục vụ ngay trong bộ kiểm thử.',
    chapters: [
      { t: 'Chương 1: Mây trắng', date: '2025-01-01', pages: [1, 2, 3].map(i => `images/__e2e__/page-${i}.svg`) },
      { t: 'Chương 2: Mây xanh', date: '2025-01-02', pages: [4, 5].map(i => `images/__e2e__/page-${i}.svg`) }
    ]
  }]
};

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  reducedMotion: 'reduce',
  serviceWorkers: 'block'
});

test.beforeEach(async ({ page }) => {
  const audit = page.__kenroriAudit = {
    errors: [], mutationRequests: [], externalRequests: [], imageRequests: [],
    failSecondChapter: false, failedImage: null, chapterGate: null
  };
  page.on('pageerror', error => audit.errors.push(error.message));
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (!['GET', 'HEAD'].includes(request.method())) {
      audit.mutationRequests.push({ method: request.method(), url: url.href });
      return route.abort('blockedbyclient');
    }
    if (url.origin !== ORIGIN) {
      audit.externalRequests.push(url.href);
      return route.abort('blockedbyclient');
    }
    if (url.pathname.endsWith('/data.json')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) });
    }
    if (url.pathname.endsWith('/novels/__e2e__/chapter-2.txt')) {
      if (audit.chapterGate) await audit.chapterGate;
      return route.fulfill({
        status: audit.failSecondChapter ? 404 : 200,
        contentType: 'text/plain; charset=utf-8',
        body: audit.failSecondChapter ? 'Missing test chapter' : secondText
      });
    }
    const image = url.pathname.match(/\/images\/__e2e__\/page-(\d+)\.svg$/);
    if (image) {
      const number = Number(image[1]);
      audit.imageRequests.push(number);
      return route.fulfill({
        status: audit.failedImage === number ? 404 : 200,
        contentType: audit.failedImage === number ? 'text/plain' : 'image/svg+xml',
        body: audit.failedImage === number ? 'Missing test image' :
          `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="900" viewBox="0 0 400 900"><rect width="400" height="900" fill="#dce7f7"/><text x="50" y="90" font-size="40">Test page ${number}</text></svg>`
      });
    }
    if (url.pathname.includes('/truyen/') && request.method() === 'HEAD') {
      return route.fulfill({ status: 404, body: '' });
    }
    return route.continue();
  });
  // Observe the real IntersectionObserver lifecycle without faking visibility or
  // callbacks. Detached manga roots must not remain subscribed after navigation.
  await page.addInitScript(() => {
    window.__kenroriObservers = [];
    const NativeObserver = window.IntersectionObserver;
    if (!NativeObserver) return;
    window.IntersectionObserver = class extends NativeObserver {
      constructor(callback, options) {
        super(callback, options);
        this.audit = { root: options?.root || null, targets: new Set() };
        window.__kenroriObservers.push(this.audit);
      }
      observe(target) { this.audit.targets.add(target); return super.observe(target); }
      unobserve(target) { this.audit.targets.delete(target); return super.unobserve(target); }
      disconnect() { this.audit.targets.clear(); return super.disconnect(); }
    };
  });
});

test.afterEach(async ({ page }, testInfo) => {
  const audit = page.__kenroriAudit;
  if (!audit) return;
  if (audit.errors.length || audit.mutationRequests.length || testInfo.status !== testInfo.expectedStatus) {
    await testInfo.attach('runtime-audit', {
      body: JSON.stringify({
        errors: audit.errors,
        mutationRequests: audit.mutationRequests,
        blockedExternalRequests: audit.externalRequests,
        imageRequests: audit.imageRequests
      }, null, 2),
      contentType: 'application/json'
    });
  }
  expect(audit.errors, 'No uncaught browser errors').toEqual([]);
  expect(audit.mutationRequests, 'The reader must not submit any network mutations').toEqual([]);
});

async function open(page, hash = '#home') {
  await page.goto(new URL(hash, BASE).href, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#app')).not.toBeEmpty();
}

async function readNovel(page, chapter = 0) {
  await open(page, `#novel/${NOVEL}/${chapter}`);
  await expect(page.locator('#rd > p').first()).toBeVisible();
  await expect(page.locator('.rh h1')).toHaveText(fixture.novels[0].chapters[chapter].t);
}

async function readManga(page, chapter = 0) {
  await open(page, `#manga/${MANGA}/${chapter}`);
  await expect(page.locator('#mr')).toBeVisible();
  await expect(page.locator('#mrcs')).toHaveValue(String(chapter));
}

async function seed(page, values) {
  await page.addInitScript(values => {
    // Keep edits made by the user interactions when a test reloads the page.
    if (sessionStorage.getItem('__kenrori_seeded')) return;
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
    sessionStorage.setItem('__kenrori_seeded', '1');
  }, values);
}

async function stored(page, key) {
  return page.evaluate(key => localStorage.getItem(key), key);
}

async function observerCounts(page) {
  return page.evaluate(() => {
    const manga = window.__kenroriObservers.filter(o => o.root?.id === 'mrv' && o.targets.size > 0);
    return { live: manga.filter(o => o.root.isConnected).length, detached: manga.filter(o => !o.root.isConnected).length };
  });
}

test('search returns matching titles and chapter-number filtering opens the requested chapter', async ({ page }) => {
  await open(page, '#tim-kiem');
  await page.locator('#fq').fill('風の物語');
  await expect(page.locator('#fres .sc')).toHaveCount(1);
  await expect(page.locator('#fres')).toContainText(NOVEL_TITLE);
  await page.locator('#fq').fill('không có tên này');
  await expect(page.locator('#fres .sc')).toHaveCount(0);
  await expect(page.locator('#fres')).toContainText('Không có bộ nào khớp');
  await page.locator('#fq').fill('Truyện Gió');
  await page.locator(`#fres a[href="#novel/${NOVEL}"]`).tap();
  await expect(page.locator('.tpt h1')).toHaveText(NOVEL_TITLE);
  await page.locator('#cq').fill('2');
  await expect(page.locator('#cl a.ch')).toHaveCount(1);
  await page.locator('#cl a.ch').tap();
  await expect(page).toHaveURL(new RegExp(`#novel/${NOVEL}/1$`));
  await expect(page.locator('#rd')).toContainText('NỘI DUNG CHƯƠNG HAI');
});

test('mobile menu opens, follows a navigation link, and closes its overlay', async ({ page }) => {
  await open(page);
  await page.locator('#bnm').tap();
  await expect(page.locator('body')).toHaveClass(/\bso\b/);
  await page.locator('#nv a[data-k="manga"]').tap();
  await expect(page.locator('#fpq')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/\bso\b/);
  await page.locator('#bnav a[data-k="tim-kiem"]').tap();
  await expect(page.locator('#fq')).toBeVisible();
  await expect(page.locator('#bnav a[data-k="tim-kiem"]')).toHaveAttribute('aria-current', 'page');
});

test('Aa remains open after a touch and reader preferences survive reload', async ({ page }) => {
  await readNovel(page);
  const trigger = page.locator('.mobile-reader-nav [data-settings]');
  await trigger.tap();
  await expect(page.locator('#rsp')).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#rsp .stp').first().getByRole('button', { name: 'Tăng', exact: true }).tap();
  await expect(page.locator('#rd')).toHaveCSS('font-size', '20px');
  await page.locator('#rsp [data-v="sepia"]').tap();
  await expect(page.locator('#rd')).toHaveClass(/\bsepia\b/);
  await expect(page.locator('#rsp')).toBeVisible();
  await page.locator('#rsp .x').tap();
  await expect(page.locator('#rsp')).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#rd')).toHaveCSS('font-size', '20px');
  await expect(page.locator('#rd')).toHaveClass(/\bsepia\b/);
  await page.locator('.mobile-reader-nav [data-settings]').tap();
  await page.keyboard.press('Escape');
  await expect(page.locator('#rsp')).toBeHidden();
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 }
]) {
  test(`reader and settings stay within ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await readNovel(page);
    const mobile = viewport.width <= 760;
    const trigger = page.locator(mobile ? '.mobile-reader-nav [data-settings]' : '#rsb');
    await trigger.tap();
    await expect(page.locator('#rsp')).toBeVisible();
    const bounds = await page.locator('#rsp').boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width + 1);
    if (mobile) {
      const controls = await page.locator('.mobile-reader-nav button').evaluateAll(buttons => buttons.map(b => {
        const r = b.getBoundingClientRect();
        return { height: r.height, left: r.left, right: r.right, bottom: r.bottom };
      }));
      for (const r of controls) {
        expect(r.height).toBeGreaterThanOrEqual(44);
        expect(r.left).toBeGreaterThanOrEqual(0);
        expect(r.right).toBeLessThanOrEqual(viewport.width + 1);
        expect(r.bottom).toBeLessThanOrEqual(viewport.height + 1);
      }
    }
  });
}

test('novel estimates remaining text and treats chapter markup as literal text', async ({ page }) => {
  await readNovel(page);
  const minutes = Math.ceil(firstText.trim().split(/\s+/).length / 220);
  await expect(page.locator('#meta .reader-estimate')).toHaveText(`Còn khoảng ${minutes} phút đọc`);
  await expect(page.locator('#meta')).toContainText('440 chữ');
  await expect(page.locator('#rd > p').first()).toHaveText(firstText.split('\n')[0]);
  await expect(page.locator('#rd b')).toHaveCount(0);
});

test('next, browser back/forward, and the library retain chapter and read-count state', async ({ page }) => {
  await readNovel(page);
  await expect(page.locator('.mobile-reader-nav [data-step="-1"]')).toBeDisabled();
  await page.locator('.mobile-reader-nav [data-step="1"]').tap();
  await expect(page.locator('#rd')).toContainText('NỘI DUNG CHƯƠNG HAI');
  await page.goBack();
  await expect(page.locator('.rh h1')).toHaveText('Chương 1: Bình minh');
  await page.goForward();
  await expect(page.locator('.rh h1')).toHaveText('Chương 2: Gió về');
  expect(await stored(page, `novel:${NOVEL}`)).toBe('1');
  expect(JSON.parse(await stored(page, `r:novel:${NOVEL}`))).toEqual([0, 1]);
  await page.locator('.rbar .t').tap();
  await page.locator('#bnav a[data-k="library"]').tap();
  const row = page.locator('#lbl .tvr').filter({ has: page.locator(`.tvt[href="#novel/${NOVEL}"]`) });
  await expect(row).toContainText('2/3 chương');
  await expect(row.locator('.tva a.pri')).toHaveAttribute('href', `#novel/${NOVEL}/1`);
  await row.locator('.tva a.pri').tap();
  await page.locator('.mobile-reader-nav [data-step="1"]').tap();
  await expect(page.locator('.rh h1')).toHaveText('Chương 3: Kết thúc');
  await expect(page.locator('.mobile-reader-nav [data-step="1"]')).toBeDisabled();
  await expect(page.locator('.endc')).toContainText('Bạn đã đọc đến chương mới nhất');
});

test('focus fallback hides chrome and resets on chapter navigation', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => false }));
  await readNovel(page);
  await page.locator('.mobile-reader-nav [data-focus]').tap();
  await expect(page.locator('body')).toHaveClass(/\breader-focus\b/);
  await expect(page.locator('#top')).toBeHidden();
  await expect(page.locator('.rbar')).toBeHidden();
  await expect(page.locator('.mobile-reader-nav [data-focus]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.mobile-reader-nav [data-step="1"]').tap();
  await expect(page.locator('.rh h1')).toHaveText('Chương 2: Gió về');
  await expect(page.locator('body')).not.toHaveClass(/\breader-focus\b/);
  await expect(page.locator('.rbar')).toBeVisible();
  await expect(page.locator('.mobile-reader-nav [data-focus]')).toHaveAttribute('aria-pressed', 'false');
});

test('manual bookmark returns from another chapter to the saved paragraph', async ({ page }) => {
  await readNovel(page);
  await page.locator('#rd > p').nth(12).scrollIntoViewIfNeeded();
  await expect.poll(async () => JSON.parse(await stored(page, `bm:novel/${NOVEL}`) || 'null')?.p || 0).toBeGreaterThan(0);
  await page.locator('#bmk').tap();
  await page.locator('#bmpop [data-b="mark"]').tap();
  const saved = JSON.parse(await stored(page, `bmm:novel/${NOVEL}`));
  expect(saved.c).toBe('0');
  expect(saved.p).toBeGreaterThan(0);
  await page.locator('.mobile-reader-nav [data-step="1"]').tap();
  await expect(page.locator('.rh h1')).toHaveText('Chương 2: Gió về');
  await page.locator('#bmk').tap();
  await page.locator('#bmpop [data-b="go"]').tap();
  await expect(page).toHaveURL(new RegExp(`#novel/${NOVEL}/0$`));
  await expect(page.locator('#rd > p').nth(saved.p)).toHaveClass(/\bbmhit\b/);
  await expect(page.locator('#toast')).toContainText('Đã tới dấu trang');
});

test('a slow chapter response cannot replace a page visited after leaving the reader', async ({ page }) => {
  let release;
  page.__kenroriAudit.chapterGate = new Promise(resolve => { release = resolve; });
  try {
    await open(page, `#novel/${NOVEL}/1`);
    await expect(page.locator('#rd')).toHaveText('Đang tải chương...');
    await page.locator('.rbar .t').tap();
    await expect(page.locator('.tpt h1')).toHaveText(NOVEL_TITLE);
    const finished = page.waitForResponse(response => response.url().includes('/novels/__e2e__/chapter-2.txt'));
    release();
    await finished;
    await expect(page.locator('.tpt h1')).toHaveText(NOVEL_TITLE);
    await expect(page.locator('#rd')).toHaveCount(0);
    await expect(page.locator('#cl a.ch')).toHaveCount(3);
  } finally { release(); }
});

test('a missing text chapter reports failure and still allows the next chapter', async ({ page }) => {
  page.__kenroriAudit.failSecondChapter = true;
  await open(page, `#novel/${NOVEL}/1`);
  await expect(page.locator('#rd')).toContainText('Không tải được chương');
  await page.locator('.mobile-reader-nav [data-step="1"]').tap();
  await expect(page.locator('#rd')).toContainText('NỘI DUNG CHƯƠNG CUỐI');
});

test('manga page controls, RTL, reload, and chapter boundaries preserve the current page', async ({ page }) => {
  await seed(page, { mr: JSON.stringify({ mode: 'single', fit: 'both', dir: 'ltr', pin: 0 }) });
  await readManga(page);
  await expect(page.locator('#mrn')).toHaveText('1 / 3');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#mrn')).toHaveText('2 / 3');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#mrn')).toHaveText('2 / 3');
  await page.locator('#mrk').tap();
  await page.locator('#mrp [data-k="dir"]').tap();
  await expect(page.locator('#mr')).toHaveAttribute('data-dir', 'rtl');
  await page.locator('#mrpx').tap();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#mrn')).toHaveText('3 / 3');
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(new RegExp(`#manga/${MANGA}/1$`));
  await expect(page.locator('#mrn')).toHaveText('1 / 2');
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(new RegExp(`#manga/${MANGA}/0$`));
  await expect(page.locator('#mrn')).toHaveText('3 / 3');
});

test('manga strip observers are disconnected when leaving or replacing the reader', async ({ page }) => {
  await readManga(page);
  await expect(page.locator('#mr')).toHaveAttribute('data-mode', 'strip');
  await expect.poll(() => observerCounts(page)).toEqual({ live: 1, detached: 0 });
  await page.locator('#mrk').tap();
  await page.locator('#mrcn').tap();
  await expect(page).toHaveURL(new RegExp(`#manga/${MANGA}/1$`));
  await expect.poll(() => observerCounts(page)).toEqual({ live: 1, detached: 0 });
  await page.locator('.mrh .mrb').tap();
  await expect(page.locator('.tpt h1')).toHaveText(MANGA_TITLE);
  await expect.poll(() => observerCounts(page)).toEqual({ live: 0, detached: 0 });
  await page.keyboard.press('m');
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.locator('#mr')).toHaveCount(0);
  await expect(page.locator('.tpt h1')).toHaveText(MANGA_TITLE);
});

test('manga navigation remains usable when an image returns HTTP 404', async ({ page }) => {
  page.__kenroriAudit.failedImage = 2;
  await seed(page, { mr: JSON.stringify({ mode: 'single', fit: 'both', dir: 'ltr', pin: 0 }) });
  await readManga(page);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#mrn')).toHaveText('2 / 3');
  await expect.poll(() => page.locator('#mrv img').evaluate(img => img.complete && img.naturalWidth === 0)).toBe(true);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#mrn')).toHaveText('3 / 3');
  await expect.poll(() => page.locator('#mrv img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.locator('#mrk').tap();
  await page.locator('#mrcn').tap();
  await expect(page.locator('#mrcs')).toHaveValue('1');
});

for (const raw of ['{}', 'null', 'not-json']) {
  test(`malformed saved favorites and read history recover safely: ${raw}`, async ({ page }) => {
    await seed(page, { favs: raw, [`r:novel:${NOVEL}`]: raw });
    await open(page);
    await expect(page.locator(`#app a[href="#novel/${NOVEL}"]`).first()).toBeVisible();
    await readNovel(page);
    expect(JSON.parse(await stored(page, `r:novel:${NOVEL}`))).toEqual([0]);
    await page.locator('.rbar .t').tap();
    await page.locator('#fvb').tap();
    await expect(page.locator('#fvb')).toHaveAttribute('aria-pressed', 'true');
    expect(JSON.parse(await stored(page, 'favs'))).toEqual([`novel:${NOVEL}`]);
  });
}

test('malformed hash encoding falls back to a usable page', async ({ page }) => {
  await open(page, '#%E0%A4%A');
  await expect(page.locator(`#app a[href="#novel/${NOVEL}"]`).first()).toBeVisible();
  await page.locator('#bnav a[data-k="tim-kiem"]').tap();
  await expect(page.locator('#fq')).toBeVisible();
  await page.locator('#fq').fill('Truyện Gió');
  await expect(page.locator('#fres .sc')).toHaveCount(1);
});
