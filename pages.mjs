import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
async function shot(hash, name, scroll = 0) {
  await page.goto('http://127.0.0.1:4173/' + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  if (scroll) { await page.evaluate(y => window.scrollTo(0, y), scroll); await page.waitForTimeout(800); }
  await page.screenshot({ path: `/tmp/shots/${name}.png` });
}
await shot('#/', 'home-hero2');
await page.evaluate(() => window.scrollTo(0, 2600)); await page.waitForTimeout(900);
await page.screenshot({ path: '/tmp/shots/home-new.png' });
await shot('#/catalogo', 'catalog');
await shot('#/titulo/kaze-no-kioku', 'detail');
await page.evaluate(() => window.scrollTo(0, 1500)); await page.waitForTimeout(800);
await page.screenshot({ path: '/tmp/shots/detail-episodes.png' });
await shot('#/ver/kaze-no-kioku/4?t=1', 'watch');
await shot('#/explorar', 'explore');
await shot('#/generos', 'genres');
await shot('#/favoritos', 'favorites');
await shot('#/', 'search');
await page.keyboard.press('Control+k'); await page.waitForTimeout(500);
await page.fill('input[aria-label="Término de búsqueda"]', 'lluvia');
await page.waitForTimeout(400);
await page.screenshot({ path: '/tmp/shots/searchoverlay.png' });
console.log(JSON.stringify(errors, null, 2));
await browser.close();
