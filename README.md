# Bastión de Acero · versión web independiente

Copia de prueba basada en el commit `3e2d5084928791e55aeeedca6372e0ebccff2c21`. Mantiene los mapas, las reglas, las imágenes y el sonido del juego. No necesita iniciar sesión ni acceder al alojamiento original para jugar.

## Compilar y jugar

Necesitas Node.js 20.19 o posterior de la rama 20, o Node.js 22.12 o posterior. La instalación de dependencias requiere acceso al registro de npm.

1. Descomprime el ZIP y abre una terminal en la carpeta `bastion-de-acero-independiente`.
2. Ejecuta `npm ci` y luego `npm run build`.
3. Ejecuta `npm run preview` y abre la dirección que indique la terminal en tu navegador. Deja la terminal abierta mientras juegas.

El resultado está en `dist/`. Se sirve como web estática; abrir `dist/index.html` directamente con `file://` no funciona. Una vez compilado, el juego carga sus recursos desde el mismo servidor local. `npm run dev` inicia el modo de desarrollo.

## Guardado

Las medallas, mejoras, logros, marca de Relevo y preferencias se guardan en el navegador para esa dirección y puerto. Mantén la misma dirección si quieres recuperar el progreso. No se sincroniza con la web publicada ni con la app y no guarda la partida en curso. Si el navegador bloquea el almacenamiento, se puede jugar pero los cambios duran solo mientras el juego esté abierto. En «Trasladar progreso» puedes exportar un código. Esta edición no importa códigos.

## Pruebas

- `npm test`: pruebas del motor de juego y los datos.
- Para repetir las pruebas de interfaz sobre la compilación: `npm run build`, `npx playwright-core install chromium` y `npm run test:browser`. Si ya tienes Chromium o Chrome, puedes indicar su ruta con `CHROME_BIN`. Para guardar capturas de las pruebas, indica una carpeta con `BASTION_SCREENSHOTS`.

Esta copia no modifica GitHub, la web publicada ni la app. Los créditos de los recursos se mantienen en el juego.
