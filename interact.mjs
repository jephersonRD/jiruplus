import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const log = (...a) => console.log('•', ...a);
await page.goto('http://127.0.0.1:4173/#/', { waitUntil: 'networkidle' });

// Hero slide change
const heroTitle = await page.locator('section h1').first().innerText();
await page.getByLabel('Título siguiente').click();
await page.waitForTimeout(900);
log('hero changed:', heroTitle, '->', await page.locator('section h1').first().innerText());

// Favorite first card
const favBtn = page.locator('article').first().getByRole('button', { name: /favoritos/i }).first();
await favBtn.click(); await page.waitForTimeout(400);
log('toast:', await page.locator('[aria-live] p').first().innerText().catch(() => 'none'));

// Search
await page.keyboard.press('Control+k'); await page.waitForTimeout(400);
await page.fill('input[aria-label="Término de búsqueda"]', 'piano');
await page.waitForTimeout(300);
log('search results:', await page.locator('[role="dialog"] li').count());
await page.locator('[role="dialog"] li button').first().click();
await page.waitForTimeout(800);
log('navigated to:', await page.evaluate(() => location.hash), '| h1:', await page.locator('h1').first().innerText());

// Detail tabs
await page.getByRole('tab', { name: /temporadas/i }).click(); await page.waitForTimeout(300);
log('seasons visible:', await page.getByText('Primer episodio').count());
await page.getByRole('tab', { name: /información/i }).click(); await page.waitForTimeout(300);
log('info heading:', await page.getByText('Sinopsis completa').count());

// Watch
await page.getByRole('button', { name: /continuar . ep|reproducir demo/i }).click(); await page.waitForTimeout(900);
log('watch hash:', await page.evaluate(() => location.hash));
await page.getByRole('button', { name: 'Reproducir simulación' }).click();
await page.waitForTimeout(3200);
log('time label:', await page.locator('.tabular-nums').nth(0).innerText().catch(()=>'?'));
const sidebar = page.getByRole('button', { name: /6\./ }).first();
if (await sidebar.count()) { await sidebar.click(); await page.waitForTimeout(600); log('episode switch:', await page.evaluate(() => location.hash)); }

// Catalog filters
await page.goto('http://127.0.0.1:4173/#/catalogo', { waitUntil: 'networkidle' });
await page.locator('button[aria-haspopup="listbox"]').first().click();
await page.waitForTimeout(250);
await page.getByRole('option', { name: 'Drama' }).click();
await page.waitForTimeout(400);
log('filter count:', await page.getByText(/Mostrando \d+ de \d+ títulos/).first().innerText());
await page.locator('button[aria-haspopup="listbox"]').nth(1).click(); await page.waitForTimeout(200);
await page.getByRole('option', { name: '2025', exact: true }).click(); await page.waitForTimeout(300);
log('stacked filters:', await page.getByText(/Mostrando \d+ de \d+ títulos/).first().innerText());
await page.getByRole('button', { name: 'Vista de lista' }).click(); await page.waitForTimeout(400);
await page.screenshot({ path: '/tmp/shots/catalog-list.png' });

// Favorites tab
await page.goto('http://127.0.0.1:4173/#/favoritos', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
log('favorites heading count:', await page.getByText('Réquiem nº 7').count());

console.log('ERRORS', JSON.stringify(errors));
await browser.close();
