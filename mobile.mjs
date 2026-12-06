import { chromium, devices } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
async function shot(hash, name, scroll = 0) {
  await page.goto('http://127.0.0.1:4173/' + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  if (scroll) { await page.evaluate(y => window.scrollTo(0, y), scroll); await page.waitForTimeout(700); }
  await page.screenshot({ path: `/tmp/shots/m-${name}.png` });
}
await shot('#/', 'home');
await shot('#/', 'home-sections', 950);
await shot('#/catalogo', 'catalog');
await shot('#/titulo/kaze-no-kioku', 'detail');
await shot('#/ver/kaze-no-kioku/4?t=1', 'watch');
await shot('#/explorar', 'explore');
await shot('#/favoritos', 'favorites');
await page.goto('http://127.0.0.1:4173/#/', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.getByLabel('Abrir menú de navegación').click();
await page.waitForTimeout(600);
await page.screenshot({ path: '/tmp/shots/m-menu.png' });
console.log(JSON.stringify(errors, null, 2));
console.log('docWidth', await page.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
