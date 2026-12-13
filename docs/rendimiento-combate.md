# Rendimiento de dibujo en combate

Este cambio reutiliza celdas de 80 × 80 píxeles del atlas al dibujarlas en un rectángulo alineado con la cuadrícula de píxeles del lienzo. En posiciones fraccionarias o con rotación se usa el atlas original sin redondear la posición. El caché FIFO conserva hasta 256 celdas (6,25 MiB de píxeles RGBA, sin contar la memoria que gestione el navegador fuera de esos lienzos). No cambia la carga de los atlas, la calidad de la imagen, el zoom, la cadencia de dibujo ni el reloj del juego.

## Volver a medir

Con Node 22.24, `npm ci` y `npx playwright-core install chromium firefox`, ejecuta desde cada árbol de trabajo:

```sh
MINIFIED=1 FIRST_FRAME=1 WARMUP_MS=0 REPS=1 SCENES=oasis SAMPLE_MS=4500 \
  OUTPUT=/tmp/bastion-combate.json node /ruta/al/tools/bench-combat.mjs
```

Alterna rama base, candidata, candidata, base. La base de esta comparación es `6409d1ff91717942ffc3439d5e17e3d8e938ba97`. Para Firefox añade `BROWSER=firefox` (pantalla táctil simulada, sin la opción móvil de Chromium). El banco incluye Puente Verde normal, que se ejecuta con `SCENES=verde` y `FIRST_FRAME=0`. No ejecutes compilaciones en paralelo con la prueba. El script escribe los eventos de cada fotograma y sus percentiles en JSON.

El escenario de Oasis arranca la última oleada normal con diez defensas permitidas, aumenta la vida inicial para observar la oleada sin interrupciones, y avanza hasta el segundo 18 a 60 pasos/s antes de medir. Llegan 54 enemigos en total; hasta 43 coinciden en las muestras. Ventana 440 × 956, DPR emulado 3 (lienzo limitado a 2), sin sonido, ritmo ×1. Se mide la llamada de dibujo en milisegundos desde JavaScript, no la GPU ni los FPS de un teléfono real.

| Navegador | Medianas de dibujo, antes → después | p95 por ejecución, antes → después |
| --- | --- | --- |
| Chromium 160, Canvas por software | 13,1 / 13,3 → 10,6 / 11,0 ms | 15,3 / 16,7 → 15,3 / 14,5 ms |
| Firefox 162, headless | 21 / 20 → 19 / 20 ms | 26 / 24 → 24 / 24 ms |

En Chromium el tiempo mediano de dibujo en este escenario bajó cerca del 18 %. En Firefox no se observó un cambio claro. Safari y la aceleración por hardware no se midieron. Cada prueba dibujó unas 140 veces y simuló 281–284 pasos contando la preparación. La primera llamada de dibujo de la oleada, al introducir 38 enemigos de golpe, bajó de 82,5–89 a 55,4–59 ms en Chromium; este salto artificial no estima la latencia de la primera oleada para quien juega.

Regresión: `node --test browser-test/sprite-cells.mjs` (repite con `BROWSER=firefox`). Compara píxeles contra el atlas sin caché, comprueba que se recorren ambos caminos, y prueba animaciones, solapamientos, varios escalados, y cuatro fotogramas del combate de Oasis. No se aceptan diferencias de píxeles en esas escenas.

### Alternativas descartadas

El caché de puestos prerenderizados bajaba el coste de dibujo, pero alteraba los bordes al mezclar transparencias. Una variante con `Path2D` conservó los píxeles y no dio una mejora repetible. El caché de recortes para cualquier posición era más rápido en Chromium, pero introducía diferencias subpíxel y no mejoró Firefox. Un caché del atlas completo conservó los píxeles, pero apenas redujo el tiempo medido y ocupaba más memoria.
