import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('response', r => { if (r.status() >= 400) console.log(r.status(), r.url()); });
page.on('requestfailed', r => console.log('FAILED', r.url(), r.failure()?.errorText));
await page.goto('http://127.0.0.1:4173/#/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await browser.close();
