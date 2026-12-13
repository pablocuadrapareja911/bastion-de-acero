import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {test, before, after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

let server, browser, url;
const evidence = process.env.BASTION_SCREENSHOTS;
before(async () => {
  server = await preview({preview: {host: '127.0.0.1', port: 0}});
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined});
  if (evidence) await mkdir(evidence, {recursive: true});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t, reducedMotion) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion});
  t.after(() => context.close());
  const errors = [];
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
    return route.abort();
  });
  await context.addInitScript(() => localStorage.setItem('bastion.audio.v1', 'false'));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', err => errors.push(err.message));
  t.after(() => assert.deepEqual(errors, [], 'No browser errors'));
  await page.goto(url);
  await page.getByRole('button', {name: /01 Puente Verde/}).click();
  await page.locator('#ba-variant-Normal button').click();
  await page.getByRole('heading', {name: 'Puente Verde', level: 2}).waitFor();
  return page;
}
const fullText = page => page.locator('.ba-bubble-ghost').textContent();
const shownText = page => page.locator('.ba-bubble-live').textContent();

test('prólogo con movimiento reducido: texto completo al instante y avance en un toque', {timeout: 60000}, async t => {
  const page = await open(t, 'reduce');
  assert.equal(await page.locator('.ba-caret').count(), 0, 'sin animación de escritura');
  assert.equal(await shownText(page), await fullText(page), 'la viñeta muestra el texto entero');
  // Un solo toque en Seguir leyendo avanza de viñeta; no hace falta completar el texto primero.
  const dots = await page.locator('.ba-intro-dots span').count();
  if (dots > 1) {
    await page.getByRole('button', {name: 'Seguir leyendo'}).click();
    assert.equal(await page.evaluate(() => document.querySelectorAll('.ba-intro-dots span')[1]?.className), 'ba-on');
    assert.equal(await shownText(page), await fullText(page), 'la segunda viñeta también sale completa');
  }
  if (evidence) await page.screenshot({path: resolve(evidence, 'intro-reduced-motion.png'), animations: 'disabled'});
});

test('prólogo animado: el botón de continuar no se mueve mientras crece el texto', {timeout: 60000}, async t => {
  const page = await open(t, 'no-preference');
  const next = page.getByRole('button', {name: /Seguir leyendo|Empezar misión/});
  await next.waitFor();
  const before = await next.boundingBox();
  assert.ok(await page.locator('.ba-caret').count() >= 1 || (await shownText(page)) === (await fullText(page)));
  await page.waitForFunction(() => !document.querySelector('.ba-caret'), null, {timeout: 30000});
  assert.equal(await shownText(page), await fullText(page), 'la animación termina con el texto completo');
  const afterBox = await next.boundingBox();
  assert.ok(Math.abs(afterBox.y - before.y) <= 1 && Math.abs(afterBox.x - before.x) <= 1, `continuar estable (${before.y} → ${afterBox.y})`);
});
