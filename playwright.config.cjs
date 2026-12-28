const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.cjs',
  timeout: 30000,
  expect: { timeout: 7000 },
  workers: 2,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:8080',
    // Tắt trang trí theo mùa để kết quả không phụ thuộc ngày chạy. tests/mua.spec.cjs tự bật lại để kiểm tra riêng.
    storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:8080', localStorage: [{ name: 'mua', value: '0' }] }] },
    // Trang cuộn mượt và thẻ có hiệu ứng nổi lên, bấm đúng lúc đang chạy thì trượt nút (hay gặp nhất ở WebKit). Ca nào cần kiểm tra hiệu ứng thì tự bật lại bằng page.emulateMedia
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: 'python3 -m http.server 8080 --bind 127.0.0.1',
    url: 'http://127.0.0.1:8080',
    reuseExistingServer: !process.env.CI,
    timeout: 15000
  }
});
