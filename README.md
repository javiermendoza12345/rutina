# Rutina

Generador de rutinas de ejercicio en español. Se usa de dos formas:

- **Computadora:** doble clic en `index.html`, sin servidor ni cuenta.
- **Celular:** publicada en una dirección HTTPS, se instala como app y funciona sin conexión.

La versión publicada explica cada ejercicio con pasos escritos, sin imágenes ni animaciones.

## Qué hace
- Crea un bloque de 4 semanas según objetivo, experiencia, días, tiempo, equipo, prioridad y zonas a cuidar.
- Permite cambiar cualquier ejercicio por otro equivalente que se ajuste al perfil.
- Registra series, pesos y repeticiones, con temporizador de descanso.
- Sugiere cuándo subir, mantener o bajar el peso (doble progresión) y baja la carga en la semana 4.
- Muestra las series semanales por músculo y el historial; imprime la rutina y exporta/importa un respaldo.

## Instalar en el celular
Los navegadores solo permiten instalar y usar sin conexión páginas servidas por HTTPS. Sube la carpeta a un alojamiento estático (por ejemplo, GitHub Pages) y abre la dirección en el celular:
- **Android (Chrome):** Perfil → Instalar Rutina.
- **iPhone (Safari):** Compartir → Agregar a inicio. Hazlo antes de crear la rutina, porque la app instalada guarda sus datos aparte.

Cada dispositivo guarda sus propios datos. Para pasarlos: Perfil → Guardar respaldo en uno e Importar respaldo en el otro.

**Después de cambiar cualquier archivo de la app**, ejecuta `node tools/build-sw.js`; si no, los celulares seguirán con la versión anterior. La versión nueva se descarga en segundo plano y aparece al cerrar y volver a abrir la app.

## Estructura
- `tools/curated.txt`: ejercicios elegidos, con nombre en español, patrón, nivel, equipo y zonas que cargan. **Aquí se agregan ejercicios.**
- `tools/build-data.js`: une ese archivo con el dataset y genera `data/catalog.js`.
- `src/engine.js`: reglas del generador, sin interfaz. `src/app.js`: interfaz.
- `sw.js`: modo sin conexión, generado por `tools/build-sw.js`. `tools/build-icons.js` dibuja los iconos.
- `tests/`: `node --test tests/*.test.js`

`tools/build-data.js` también crea `data/media.js`, con enlaces a las animaciones de Gym visual. Es opcional, solo se usa al abrir `index.html` desde la computadora y **no se publica** (está en `.gitignore`).

Para regenerar los datos, descarga `data/exercises.json` del dataset y ejecuta:

    node tools/build-data.js <exercises.json> <sha-del-commit>

## Créditos y licencias
- Datos e instrucciones: [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset), licencia MIT, Copyright (c) 2026 Hasan Emir Yıldırım. Texto completo en `data/LICENSE-dataset.txt`.
- Imágenes y animaciones: © Gym visual, https://gymvisual.com/. **No** están cubiertas por la licencia MIT, así que este repositorio no las incluye ni las enlaza.

El nivel, el patrón y las zonas a cuidar son una clasificación propia, no vienen del dataset ni los ha revisado un profesional. La app da orientación general, no consejo médico.
