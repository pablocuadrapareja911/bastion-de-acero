import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {test, before, after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

let server, browser, url;
const evidence = process.env.BASTION_SCREENSHOTS;
before(async () => {
  server = await preview({preview: {host: '127.0.0.1', port: 0}});
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
  });
  if (evidence) await mkdir(evidence, {recursive: true});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function guardedPage(t) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'no-preference'});
  t.after(() => context.close());
  const external = [], errors = [];
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  return {page, external, errors};
}

test('campaña: Puente Verde juega con los modelos nuevos, incluido el Ametrallador', {timeout: 150_000}, async t => {
  const {page, external, errors} = await guardedPage(t);
  const atlasRequests=[];
  page.on('request', req => {if(/\/(?:roster-|burst-|idle-|scout-|colossus-)/.test(req.url()))atlasRequests.push(req.url());});
  await page.goto(url, {waitUntil:'networkidle'});
  await page.getByRole('heading', {name: 'Bastión de Acero'}).waitFor();
  assert.deepEqual(atlasRequests, [], 'The cover does not fetch combat atlases');
  await page.getByRole('button', {name: /01 Puente Verde/}).click();
  await page.locator('#ba-variant-Normal button').click();
  await page.getByRole('button', {name: 'Saltar la historia'}).click();
  // El selector de defensas muestra las insignias con los modelos nuevos.
  await page.getByRole('button', {name: 'Puesto 4, vacío', exact: true}).click();
  await page.getByRole('button', {name: /Ver refuerzos/}).click();
  await page.getByRole('button', {name: /^Ametrallador ·/}).waitFor();
  if (evidence) await page.locator('.ba-mobile-panel, .ba-picker, body').first().screenshot({path: resolve(evidence, 'selector-defensas.png')});
  await page.getByRole('button', {name: /^Ametrallador ·/}).click();
  await page.getByRole('button', {name: /^Construir ·/}).click();
  assert.ok(await page.getByRole('button', {name: 'Puesto 4: Ametrallador', exact: true}).isVisible());
  await page.waitForFunction(() => /^\d+\/$/.test(document.querySelector('canvas.ba-world')?.dataset.sprites ?? ''));
  assert.ok(atlasRequests.some(url => url.includes('/roster-guard-map-')));
  assert.ok(atlasRequests.some(url => url.includes('/idle-')));
  assert.ok(!atlasRequests.some(url => url.includes('/colossus-')), 'Do not fetch the Colossus before it is needed');
  const dump = name => page.evaluate(() => document.querySelector('canvas.ba-world').toDataURL('image/png').split(',')[1])
    .then(data => writeFile(resolve(evidence, name), Buffer.from(data, 'base64')));
  if (evidence) await dump('campania-preparacion-raw.png');
  await page.getByRole('button', {name: 'Empezar oleada'}).click();
  await page.getByText(/EN COMBATE · 1\//).waitFor();
  await page.waitForTimeout(7000);
  if (evidence) await dump('campania-oleada-raw.png');
  assert.deepEqual(external, [], 'No remote resources during play');
  assert.deepEqual(errors, [], 'No console errors during play');
});

test('la maniobra de Puente Verde sigue igual con el render unificado', {timeout: 150_000}, async t => {
  const {page, external, errors} = await guardedPage(t);
  await page.goto(url);
  await page.getByRole('heading', {name: 'Bastión de Acero'}).waitFor();
  await page.getByRole('button', {name: 'Misiones especiales'}).click();
  await page.getByRole('button', {name: /Jugar la maniobra/}).click();
  const skip = page.getByRole('button', {name: 'Saltar la historia'});
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.getByRole('button', {name: 'Empezar misión'}).waitFor();
  const dump = name => page.evaluate(() => document.querySelector('canvas.ba-world').toDataURL('image/png').split(',')[1])
    .then(data => writeFile(resolve(evidence, name), Buffer.from(data, 'base64')));
  if (evidence) await dump('maniobra-preparacion-raw.png');
  await page.getByRole('button', {name: 'Empezar misión'}).click();
  await page.waitForTimeout(9000);
  if (evidence) await dump('maniobra-oleada-raw.png');
  assert.deepEqual(external, [], 'No remote resources during the maneuver');
  assert.deepEqual(errors, [], 'No console errors during the maneuver');
});

test('enciclopedia: las fichas de defensas y enemigos usan los modelos nuevos', {timeout: 120_000}, async t => {
  const {page, external, errors} = await guardedPage(t);
  await page.goto(url);
  await page.getByRole('heading', {name: 'Bastión de Acero'}).waitFor();
  await page.getByRole('button', {name: 'Enciclopedia'}).click();
  await page.getByRole('heading', {name: 'Enciclopedia de campaña'}).waitFor();
  const plate = page.locator('.ba-book-plate');
  if (evidence) await plate.screenshot({path: resolve(evidence, 'enciclopedia-guardia.png')});
  for (let i = 0; i < 4; i++) await page.getByRole('button', {name: 'Página siguiente'}).click();
  await page.getByRole('heading', {name: 'Ametrallador'}).waitFor();
  if (evidence) await plate.screenshot({path: resolve(evidence, 'enciclopedia-ametrallador.png')});
  await page.getByRole('button', {name: 'Página siguiente'}).click();
  await page.getByRole('button', {name: 'Página siguiente'}).click();
  await page.getByRole('heading', {name: 'Tanque'}).waitFor();
  if (evidence) await plate.screenshot({path: resolve(evidence, 'enciclopedia-tanque.png')});
  await page.getByRole('button', {name: 'Enemigos'}).click();
  await page.getByRole('heading', {name: /Tropa/}).waitFor();
  if (evidence) await plate.screenshot({path: resolve(evidence, 'enciclopedia-tropa.png')});
  await page.getByRole('button', {name: 'Página siguiente'}).click();
  await page.getByRole('button', {name: 'Página siguiente'}).click();
  if (evidence) await plate.screenshot({path: resolve(evidence, 'enciclopedia-blindado.png')});
  assert.deepEqual(external, [], 'No remote resources in the encyclopedia');
  assert.deepEqual(errors, [], 'No console errors in the encyclopedia');
});

test('el atlas de Coloso emitido por la compilación conserva los bytes originales', {timeout: 30_000}, async t => {
  const {page, external, errors} = await guardedPage(t);
  await page.goto(url);
  await page.getByRole('button', {name: 'Enciclopedia'}).click();
  await page.getByRole('button', {name: 'Enemigos'}).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', {name: 'Página siguiente'}).click();
  await page.getByRole('button', {name: 'Página siguiente'}).click();
  await page.getByRole('heading', {name: 'Coloso'}).waitFor();
  const asset = await page.waitForFunction(() => performance.getEntriesByType('resource').find(r => /\/colossus-[^/]+\.webp$/.test(r.name))?.name);
  const image = await page.request.get(await asset.jsonValue());
  assert.equal(image.status(), 200);
  const {default: source} = await import('../src/five-crates-sprites.mjs');
  assert.deepEqual(await image.body(), Buffer.from(source.colossus.split(',')[1], 'base64'));
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
});
