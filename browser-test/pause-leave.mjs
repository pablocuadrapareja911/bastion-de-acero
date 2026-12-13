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

async function open(t, options) {
  const context = await browser.newContext(options);
  t.after(() => context.close());
  const errors = [], failures = [];
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
    failures.push(route.request().url());
    return route.abort();
  });
  await context.addInitScript(() => {
    localStorage.setItem('bastion.audio.v1', 'false');
    localStorage.setItem('bastion.medals.v1', JSON.stringify({'0:Normal': {medals: 2, hp: 11, kills: 44}}));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  t.after(() => assert.deepEqual(errors, [], 'No browser errors'));
  t.after(() => assert.deepEqual(failures, [], 'No remote requests'));
  return page;
}
async function snap(page, name) {
  if (evidence) await page.screenshot({path: resolve(evidence, name), animations: 'disabled'});
}
const storage = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('bastion.'))));
const portrait = {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'};
const landscape = {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'};

async function startNormalWave(page) {
  await page.goto(url);
  await page.getByRole('button', {name: /01 Puente Verde/}).click();
  await page.locator('#ba-variant-Normal button').click();
  await page.getByRole('button', {name: 'Saltar la historia'}).click();
  await page.getByRole('button', {name: /^Cuartel ·/}).click();
  await page.getByRole('button', {name: 'Puesto 4, vacío', exact: true}).click();
  await page.getByRole('button', {name: /^Construir ·/}).click();
  await page.getByRole('button', {name: 'Puesto 4: Cuartel', exact: true}).waitFor();
  await page.getByRole('button', {name: 'Empezar oleada'}).click();
}

test('pausa: salir pide confirmación y cancelar conserva la partida intacta', {timeout: 120000}, async t => {
  const page = await open(t, portrait);
  await startNormalWave(page);
  const before = await storage(page);
  await page.getByRole('button', {name: 'Pausar'}).click();
  await page.getByRole('heading', {name: 'En pausa'}).waitFor();
  const battleState = () => page.locator('.ba-mobile-wave-name small').textContent();
  const pausedWave = await battleState();
  assert.match(pausedWave, /EN COMBATE · 1\/12/);
  // El intento de salida no descarta la partida: abre una confirmación dentro del mismo diálogo.
  await page.getByRole('button', {name: 'Volver a la ficha'}).click();
  await page.getByRole('heading', {name: '¿Salir de la misión?'}).waitFor();
  assert.equal(await page.getByRole('button', {name: 'Jugar Normal'}).count(), 0, 'la ficha no se muestra antes de confirmar');
  assert.equal(await page.evaluate(() => document.querySelector('.ba-overlay')?.getAttribute('aria-labelledby')), 'ba-leave-title');
  const stay = page.getByRole('button', {name: 'Volver a la pausa'});
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Volver a la pausa', 'quedarse es la opción primaria enfocada');
  await snap(page, 'pause-leave-confirm.png');
  await stay.tap();
  await page.getByRole('heading', {name: 'En pausa'}).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Volver a la ficha', 'el foco vuelve a la salida');
  // Escape cancela la confirmación en lugar de reanudar.
  await page.getByRole('button', {name: 'Volver a la ficha'}).click();
  await page.getByRole('heading', {name: '¿Salir de la misión?'}).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('heading', {name: 'En pausa'}).waitFor();
  assert.equal(await battleState(), pausedWave, 'la oleada y los enemigos restantes siguen congelados');
  // Reanudar: el estado de la partida sigue ahí.
  await page.getByRole('button', {name: 'Reanudar'}).click();
  await page.getByRole('button', {name: 'Puesto 4: Cuartel', exact: true}).waitFor();
  await page.getByText(/EN COMBATE · 1\/12/).waitFor();
  assert.deepEqual(await storage(page), before, 'nada se escribe en el progreso al cancelar');
  // Confirmar sí sale, hacia la ficha de la misión, y la partida se descarta.
  await page.getByRole('button', {name: 'Pausar'}).click();
  await page.getByRole('button', {name: 'Volver a la ficha'}).click();
  await page.getByRole('button', {name: 'Salir y perder la partida'}).click();
  await page.getByRole('button', {name: 'Jugar Normal'}).waitFor();
  assert.deepEqual(await storage(page), before, 'el progreso permanente no cambia al abandonar');
  await snap(page, 'pause-leave-ficha.png');
  // La siguiente partida empieza de cero, sin la defensa anterior.
  await page.locator('#ba-variant-Normal button').click();
  await page.getByRole('button', {name: 'Saltar la historia'}).click();
  await page.getByRole('button', {name: 'Puesto 4, vacío', exact: true}).waitFor();
});

test('pausa en misión especial: la confirmación vuelve a Misiones especiales', {timeout: 120000}, async t => {
  const page = await open(t, portrait);
  await page.goto(url);
  await page.getByRole('button', {name: 'Misiones especiales'}).click();
  await page.getByRole('button', {name: 'Recuperar suministros'}).click();
  await page.getByRole('button', {name: 'Pausar'}).click();
  const exit = page.getByRole('button', {name: 'Misiones especiales', exact: true});
  await exit.waitFor();
  await exit.click();
  await page.getByRole('heading', {name: '¿Salir de la misión?'}).waitFor();
  await page.getByRole('button', {name: 'Salir y perder la partida'}).click();
  await page.getByRole('heading', {name: 'Misiones especiales', exact: true}).waitFor();
  assert.equal(await page.getByRole('button', {name: 'Misiones especiales', exact: true}).getAttribute('aria-pressed'), 'true');
});

test('pausa en horizontal corto: confirmación usable con teclado y dentro de pantalla', {timeout: 120000}, async t => {
  const page = await open(t, landscape);
  await startNormalWave(page);
  await page.getByRole('button', {name: 'Pausar'}).click();
  await page.getByRole('button', {name: 'Volver a la ficha'}).click();
  const stay = page.getByRole('button', {name: 'Volver a la pausa'});
  await stay.waitFor();
  for (const name of ['Volver a la pausa', 'Salir y perder la partida']) {
    const box = await page.getByRole('button', {name}).boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 844 && box.y >= 0 && box.y + box.height <= 390, `${name} visible en 844×390`);
    assert.ok(box.height >= 44, `${name} mantiene altura táctil`);
  }
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Volver a la pausa');
  const modal = await page.locator('.ba-leave-overlay .ba-modal').boundingBox();
  assert.ok(modal && modal.y >= 0 && modal.y + modal.height <= 390, 'diálogo completo dentro de pantalla');
  await snap(page, 'pause-leave-landscape.png');
  // Tab queda atrapado dentro del diálogo y Enter activa la opción segura.
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Salir y perder la partida');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Volver a la pausa');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', {name: 'En pausa'}).waitFor();
});
