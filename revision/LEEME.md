# Revisión por un entrenador

La clasificación de los ejercicios y las reglas de la app **todavía no las ha validado un profesional**. Esta carpeta sirve para pedir esa revisión.

1. Abre `ejercicios.csv` en Excel y llena las cuatro últimas columnas. Empieza por las filas con texto en «Duda a revisar».
2. Abre `hoja.html` en el navegador (también se puede imprimir): tiene los dibujos con sus indicaciones y las reglas de abajo, con casillas. Los dibujos son esquemas propios, no fotografías.
3. Revisa también las reglas generales:

| Regla | Valor actual |
|---|---|
| Ganar músculo | 8–12 reps en básicos, 10–15 en aislados; descanso 90 y 60 s |
| Ganar fuerza | 4–6 y 8–12; descanso 150 y 75 s |
| Perder grasa | 10–15 y 12–15; descanso 60 y 45 s, más unos minutos de cardio |
| Salud general | 8–12 y 10–15; descanso 75 y 60 s |
| Repeticiones en reserva, semanas 1 a 4 | 3, 2, 1, 4 (una más para principiantes en las tres primeras) |
| Semana 4 | Una serie menos y cerca de 10 % menos peso |
| Subir peso | Al completar el rango en todas las series sin llegar al límite; antes, si todas fueron fáciles y van al menos a la mitad del rango |
| Salto grande (más de 15 %) | Primero 3 repeticiones por encima del rango |
| Pausa de 14, 28 o 56 días | 10, 20 o 30 % menos peso |
| Zonas a cuidar | Se excluyen por completo los ejercicios que las cargan |
| Calentamiento y estiramiento | 3 movimientos de 60 s antes y 3 estiramientos de 45 s después |
| Series de aproximación | Solo antes del primer ejercicio pesado. Barra: 40, 60 y 80 % del peso con 10, 6 y 3 reps. Otros pesos: 50 y 75 % con 8 y 4 reps |
| Siguiente bloque: conservar | Se queda el ejercicio que mejoró más de 1 % entre su primer y su último registro (sin contar la semana 4) |
| Siguiente bloque: cambiar | Se cambia por uno del mismo tipo si no mejoró tras 3 registros o más, o si no se hizo nunca |
| Siguiente bloque: series | Hasta 2 series más por día en ejercicios básicos, si caben en el tiempo y no más de la mitad de las series llegaron al límite. Máximo por ejercicio: 3 principiante, 4 los demás |
| Poco tiempo (20 o 30 min) | Quedan primero los básicos, luego la prioridad y luego el resto; 2 series por ejercicio y más si caben. Calentamiento de 2 movimientos, sin estiramiento guiado |
| Molestia de un día | Se cambia todo ejercicio que cargue esa zona por otro que no la cargue; si no hay, se quita. Avisa de no entrenar con dolor fuerte, repentino o que empeora |
| Superseries | Dos ejercicios sin músculos en común, una serie de cada uno y el descanso más largo de los dos. Sentadilla y peso muerto nunca; en fuerza, ningún básico |
| Día perdido | Se propone el día libre de esa semana más separado de los otros entrenamientos |

Las correcciones se aplican en `tools/curated.txt` (ejercicios) y `src/engine.js` (reglas). Después, ejecuta `node tools/build-review.js`.
