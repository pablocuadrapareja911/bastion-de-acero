# Rendimiento de selección de objetivos

Base: `6409d1ff91717942ffc3439d5e17e3d8e938ba97` (ya incluye el modo lento). Node v22.24.0, npm 10.9.9, Linux x86-64, un núcleo AMD EPYC 9655. Sin cambios de la frecuencia de simulación, prioridades, orden de los empates o reglas de puntería.

## Antes y después

Mismo equipo, procesos nuevos, en orden base/cambio/cambio/base y sin tareas de prueba simultáneas:

| `node --test test/rpg-modes.mjs test/siege.mjs` | Tiempos | Mediana |
|---|---:|---:|
| Base | 22,753 s; 23,133 s | 22,943 s |
| Cambio | 21,167 s; 21,114 s | 21,141 s |

El tiempo de esa prueba bajó un 7,9 %. Una pasada del conjunto completo, con las mismas dos pruebas nuevas en ambos árboles, dio 48,097 s antes y 45,519 s después (5,4 %, 273/273 en ambas). Son tiempos de ejecución de pruebas de simulación, no de FPS, carga web ni duración de una partida. La compilación del cambio también pasó.

El perfil se obtuvo con `node --cpu-prof --cpu-prof-dir=/tmp/bastion-profile --test test/rpg-modes.mjs test/siege.mjs` sobre la versión `ae7163830b143c0ebb1cc3225bf94c8670500787`. `fireTowers` consumió un 26-30 % del tiempo propio y un 40-41 % del inclusivo. La comprobación de alcance en el bucle principal concentró el 60-65 % de sus muestras propias por línea. Comparar los cuadrados evita calcular `Math.hypot` para casi todos los enemigos y conserva la comparación original cerca del límite, para coordenadas `NaN` y para alcances no estándar.

## Repetir

Desde este árbol, con el árbol base en una ruta vecina (`../base`):

```sh
node --test test/tower-targeting-perf.mjs
node tools/replay-targeting.mjs ../base/src/engine.mjs > /tmp/targeting-before.json
node tools/replay-targeting.mjs > /tmp/targeting-after.json
cmp /tmp/targeting-before.json /tmp/targeting-after.json
```

En Node v22.24.0 ambas salidas coincidieron. El hash de todos los estados completos serializados después de cada paso de 1/60 s fue `ef99c012cd9ef61a6c92e399ea66f64cf881ebb5c1ac417884b617ec232de0cc` (11.672 pasos, 15 oleadas, 5 mapas, hasta 17 enemigos a la vez). La comparación se hace con la misma versión de Node en los dos árboles, no contra un hash esperado para todas las versiones de V8. Las pruebas específicas cubren bordes rectos y diagonales, empates y coordenadas no finitas.
