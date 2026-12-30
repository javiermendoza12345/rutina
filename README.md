# Rutina

Generador de rutinas de ejercicio en español. Se usa de dos formas:

- **Computadora:** doble clic en `index.html`, sin servidor ni cuenta.
- **Celular:** publicada en una dirección HTTPS, se instala como app y funciona sin conexión.

La versión publicada explica cada ejercicio con pasos escritos y un dibujo esquemático propio, visible en el plan y en movimiento al entrenar. No usa imágenes ni animaciones de terceros.

## Qué hace
- Crea un bloque de 4 semanas según objetivo, experiencia, días, tiempo, equipo, prioridad y zonas a cuidar.
- Permite cambiar ejercicios en el plan o a mitad del entrenamiento, y agregar, quitar, reordenar o ajustar los de cada día.
- Guía el entrenamiento paso a paso: calentamiento, un ejercicio a la vez, series de aproximación, cronómetros de trabajo y descanso, y estiramiento.
- Registra series, pesos, repeticiones, esfuerzo y notas, con temporizador de descanso. Lo guardado se puede corregir.
- Sugiere el siguiente peso solo entre los que tienes y dice qué discos poner por lado.
- Tiene en cuenta el esfuerzo, la semana de descarga y las pausas de dos semanas o más.
- Muestra gráficas, récords, peso y medidas corporales, resumen semanal y un calendario con tus días.
- Al terminar las 4 semanas propone el siguiente bloque: conserva lo que mejoró y cambia lo que se estancó o no se hizo.
- Admite ejercicios propios, imprime la rutina, guarda e importa respaldos, y recuerda hacerlos.

## Instalar en el celular
Los navegadores solo permiten instalar y usar sin conexión páginas servidas por HTTPS. Sube la carpeta a un alojamiento estático (por ejemplo, GitHub Pages) y abre la dirección en el celular:
- **Android (Chrome):** Perfil → Instalar Rutina.
- **iPhone (Safari):** Compartir → Agregar a inicio. Hazlo antes de crear la rutina, porque la app instalada guarda sus datos aparte.

Cada dispositivo guarda sus propios datos. Para pasarlos: Perfil → Guardar respaldo en uno e Importar respaldo en el otro.

**Después de cambiar cualquier archivo de la app**, ejecuta `node tools/build-sw.js`; si no, los celulares seguirán con la versión anterior. La versión nueva se descarga en segundo plano y la app muestra un botón «Actualizar» (nunca a mitad de un entrenamiento).

## Estructura
- `tools/curated.txt`: ejercicios elegidos, con nombre en español, patrón, nivel, equipo y zonas que cargan. **Aquí se agregan ejercicios.**
- `tools/build-data.js`: une ese archivo con el dataset y genera `data/catalog.js`.
- `src/engine.js`: reglas del generador y de los pesos, sin interfaz.
- `src/store.js`: datos guardados y su validación. `src/charts.js`: gráficas. `src/app.js`: interfaz.
- `src/figures.js`: dibujos propios (posición inicial y final, con flechas, y las intermedias para el movimiento). `src/cues.js`: la indicación de cada posición. Los tienen todos menos dos (0228 y 0339): sus instrucciones contradicen su nombre y la app ya no los propone.
- `revision/`: hoja para que un entrenador valide la clasificación; se genera con `tools/build-review.js`.
- `sw.js`: modo sin conexión, generado por `tools/build-sw.js`. `tools/build-icons.js` dibuja los iconos.
- `tests/`: `node --test tests/*.test.js`

`tools/build-data.js` también crea `data/media.js`, con enlaces a las animaciones de Gym visual. Es opcional, solo se usa al abrir `index.html` desde la computadora y **no se publica** (está en `.gitignore`).

Para regenerar los datos, descarga `data/exercises.json` del dataset y ejecuta:

    node tools/build-data.js <exercises.json> <sha-del-commit>

## Créditos y licencias
- Datos e instrucciones: [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset), licencia MIT, Copyright (c) 2026 Hasan Emir Yıldırım. Texto completo en `data/LICENSE-dataset.txt`.
- Imágenes y animaciones: © Gym visual, https://gymvisual.com/. **No** están cubiertas por la licencia MIT, así que este repositorio no las incluye ni las enlaza.

El nivel, el patrón y las zonas a cuidar son una clasificación propia, no vienen del dataset ni los ha revisado un profesional. La app da orientación general, no consejo médico.
