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
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
  });
  if (evidence) await mkdir(evidence, {recursive: true});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t, options) {
  const context = await browser.newContext(options);
  t.after(() => context.close());
  const external = [], errors = [], failures = [];
  const audio = new Set();
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('requestfailed', req => failures.push(req.url()));
  page.on('response', response => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
    if (response.ok() && response.url().endsWith('.mp3')) audio.add(response.url());
  });
  return {page, context, audio, verify() {
    assert.deepEqual(external, [], 'No remote resources during play');
    assert.deepEqual(failures, [], 'No failing requests');
    assert.deepEqual(errors, [], 'No browser errors');
  }};
}
async function snap(page, name) {
  if (evidence) await page.screenshot({path: resolve(evidence, name), animations: 'disabled'});
}

async function startMission(page) {
  await page.getByRole('button', {name: /01 Puente Verde/}).click();
  await page.locator('#ba-variant-Normal button').click();
  await page.getByRole('button', {name: 'Saltar la historia'}).click();
  await page.getByRole('button', {name: /^Guardia ·/}).click();
  const post = page.getByRole('button', {name: 'Puesto 4, vacío', exact: true});
  await post.click();
  await page.getByRole('button', {name: /^Construir ·/}).click();
  assert.ok(await page.getByRole('button', {name: 'Puesto 4: Guardia', exact: true}).isVisible());
}

test('desktop: built app plays the first wave, pauses, resumes and loads audio locally', {timeout: 45_000}, async t => {
  const {page, audio, verify} = await open(t, {viewport: {width: 1200, height: 960}, reducedMotion: 'reduce'});
  await page.goto(url);
  await page.getByRole('heading', {name: 'Bastión de Acero'}).waitFor();
  await snap(page, 'bastion-portada.png');
  await startMission(page);
  const canvas = page.locator('canvas.ba-world');
  await page.waitForFunction(() => /^\d+\/$/.test(document.querySelector('canvas.ba-world')?.getAttribute('data-sprites') ?? ''));
  const colors = await canvas.evaluate(cv => {
    const {data} = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height);
    const sample = new Set();
    for (let i = 0; i < data.length; i += 96) sample.add(data.slice(i, i+3).join(','));
    return sample.size;
  });
  assert.ok(colors > 100, 'Board has been drawn to the canvas');
  await page.getByRole('button', {name: 'Empezar oleada'}).click();
  await page.getByText(/EN COMBATE · 1\//).waitFor();
  await page.locator('.ba-battle-pace').click();
  await page.locator('.ba-battle-pace').click();
  await page.keyboard.press('Escape');
  await page.getByRole('heading', {name: 'En pausa'}).waitFor();
  await page.getByRole('button', {name: 'Reanudar'}).click();
  await snap(page, 'bastion-combate.png');
  await page.getByText(/PREPARACIÓN · 2\//).waitFor({timeout: 35_000});
  assert.equal(audio.size, 3, 'All three audio banks load from the local server');
  verify();
});

test('mobile viewport: local preference survives reload and save code can be copied', {timeout: 30_000}, async t => {
  const {page, context, verify} = await open(t, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(url);
  // Seed a known prior medal; the preference below is saved through the UI.
  await page.evaluate(() => localStorage.setItem('bastion.medals.v1', JSON.stringify({
    '0:Normal': {medals: 2, hp: 16, kills: 46},
  })));
  await page.reload();
  assert.ok(await page.getByRole('button', {name: /SIGUIENTE MISIÓN.*Paso Helado/i}).isVisible());
  await page.getByRole('button', {name: 'Silenciar', exact: true}).click();
  await page.reload();
  await page.getByRole('button', {name: 'Activar sonido', exact: true}).waitFor();
  await page.getByText('Trasladar progreso', {exact: true}).click();
  await page.getByRole('button', {name: 'Preparar código'}).click();
  const code = await page.getByRole('textbox', {name: 'Código de progreso'}).inputValue();
  assert.equal(JSON.parse(code).data.sound, false);
  assert.deepEqual(JSON.parse(code).data.records['0:Normal'], {medals: 2, hp: 16, kills: 46});
  await page.getByRole('button', {name: 'Copiar código'}).click();
  await page.getByText('Código copiado.', {exact: true}).waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), code);
  await startMission(page);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await snap(page, 'bastion-movil.png');
  verify();
});

test('blocked browser storage still permits play while explaining that saves are temporary', {timeout: 20_000}, async t => {
  const {page, context, verify} = await open(t);
  await context.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Storage disabled', 'SecurityError'); },
  }));
  await page.goto(url);
  await page.locator('.ba-atlas-storage').filter({hasText: /solo duran mientras el juego esté abierto/}).waitFor();
  await startMission(page);
  verify();
});
