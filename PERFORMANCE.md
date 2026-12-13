# Rendimiento de carga de Bastión

Los atlas WebP conservan exactamente sus bytes. Los de tropa usan los archivos WebP del repositorio. El complemento de Vite genera los grandes atlas de Cinco Cajas desde los datos originales de `src/five-crates-sprites.mjs`; no se guardan copias binarias generadas. La portada no los descarga. Al abrir una partida, se piden los modelos de preparación y los enemigos anunciados para la oleada; al avanzar se anticipan los de la siguiente. Las fichas piden solo su modelo. Un atlas que no estaba previsto sigue cargándose al primer uso.

## Medición reproducible

En la raíz: `npm ci && npm run build`, después `CHROME_BIN=/usr/bin/google-chrome BENCH_SAMPLES=3 node tools/bench-startup.mjs`. Para medir otro build con el mismo script: `BENCH_DIR=/ruta/absoluta/al/dist`. Chromium 159, Node 22.24, 440×956, DPR 3, 4× CPU, 150 ms de latencia y 1,6 Mbps de descarga simulada. Servidor local con gzip. Tres pares frío/caliente en cada variante; la segunda visita usa la caché HTTP de la primera. Son cifras de laboratorio, no de un iPhone físico ni de la CDN.

| Mediana | Antes (`6409d1f`) | Solo atlas externos | Atlas externos y carga selectiva |
| --- | ---: | ---: | ---: |
| JS principal (gzip, informe de Vite) | 1.851 KB | 221 KB | ~221 KB |
| Primer contenido visible, frío | 10,49 s | 2,00 s | 1,99 s |
| Inicio hasta recursos listos de Puente Verde 1, frío | 15,09 s | 16,77 s | 10,26 s |
| Primer contenido visible, caliente | 0,98 s | 0,76 s | 0,72 s |
| Inicio hasta recursos listos de Puente Verde 1, caliente | 2,16 s | 1,84 s | 1,71 s |

El recorrido pulsa inmediatamente la siguiente misión, Normal y Saltar la historia. La métrica de recursos listos espera los modelos previstos de la primera oleada y el terreno. Entre la aparición del tablero y ese punto, la espera medida en frío pasa de 3,76 s a 7,68 s: el tablero y sus controles aparecen mucho antes y se dibujan primero con respaldo. No se ha medido una mejora de FPS, ni un ahorro del 81 % para todo el juego. Cargar todos los atlas de golpe, incluso al entrar en la misión, empeoró el recorrido completo y se descartó.

## Publicación de la app instalable

El paquete sin conexión debe incluir todos los archivos emitidos en `dist/assets/`, también los WebP que solo se usan en oleadas tardías. En el empaquetado plano de Surge, incluir los archivos junto a la entrada JS y en la lista de precarga del service worker. No cambiar la URL, la identidad del manifiesto, la política de activación después de cerrar la partida ni las claves de guardado. Para Pages y la web personal se conserva el árbol `dist/` completo.
