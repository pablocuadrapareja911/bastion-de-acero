import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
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

const cueCount = () => Number(document.querySelector('canvas.ba-world')?.dataset.cue ?? 0);

test('viewport móvil: el enemigo bloqueado anuncia su golpe con una pausa y un gesto en Puente Verde 1', {timeout: 150_000}, async t => {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'no-preference'});
  t.after(() => context.close());
  const external = [], errors = [], failures = [];
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('requestfailed', req => failures.push(req.url()));
  await page.goto(url);
  await page.getByRole('heading', {name: 'Bastión de Acero'}).waitFor();
  // Puente Verde, variante Normal, con un Cuartel junto al camino.
  await page.getByRole('button', {name: /01 Puente Verde/}).click();
  await page.locator('#ba-variant-Normal button').click();
  await page.getByRole('button', {name: 'Saltar la historia'}).click();
  await page.getByRole('button', {name: /^Cuartel ·/}).click();
  await page.getByRole('button', {name: 'Puesto 4, vacío', exact: true}).click();
  await page.getByRole('button', {name: /^Construir ·/}).click();
  assert.ok(await page.getByRole('button', {name: 'Puesto 4: Cuartel', exact: true}).isVisible());
  await page.getByRole('button', {name: 'Empezar oleada'}).click();
  await page.getByText(/EN COMBATE · 1\//).waitFor();
  // El aviso aparece cuando un enemigo bloqueado se detiene antes de golpear.
  await page.waitForFunction(cueCount, undefined, {timeout: 60_000});
  if (evidence) {
    const frames = await page.evaluate(async () => {
      const board = document.querySelector('canvas.ba-world');
      const frames = [];
      const start = performance.now();
      let last = -Infinity;
      await new Promise(done => {
        const frame = now => {
          if (now - last >= 39) {
            frames.push({t: now-start, active: Number(board.dataset.cue), image: board.toDataURL('image/png').split(',')[1]});
            last = now;
          }
          if(now-start<1600)requestAnimationFrame(frame);else done();
        };
        requestAnimationFrame(frame);
      });
      return frames;
    });
    assert.ok(frames.some(f=>f.active>0));
    await Promise.all(frames.map((f,i)=>writeFile(resolve(evidence,`aviso-${String(i).padStart(2,'0')}.png`),Buffer.from(f.image,'base64'))));
    await writeFile(resolve(evidence,'aviso-tiempos.json'),JSON.stringify(frames.map(({t,active})=>({t,active}))));
  }
  // El golpe llega al terminar la pausa: el aviso desaparece.
  await page.waitForFunction(() => Number(document.querySelector("canvas.ba-world")?.dataset.cue) === 0, undefined, {timeout: 10_000});
  // La oleada termina con normalidad.
  await page.locator('.ba-battle-pace').click();
  await page.locator('.ba-battle-pace').click();
  await page.getByText(/PREPARACIÓN · 2\//).waitFor({timeout: 90_000});
  assert.deepEqual(external, [], 'No remote resources during play');
  assert.deepEqual(failures, [], 'No failing requests');
  assert.deepEqual(errors, [], 'No browser errors');
});
