# Reglas del negocio

Estas reglas definen cómo se comporta el sistema de bingo y deben respetarse en toda la aplicación.

## Eventos y cartillas

1. **URL única por evento.** Cada evento tiene su propia URL, que lo identifica de forma exclusiva.
2. **Pertenencia de la cartilla.** Cada cartilla pertenece a un único evento y a una única compra o participante.
3. **Cartilla inmutable.** Una cartilla emitida no puede cambiar sus números.

## Venta y sorteo

4. **Cierre de ventas.** La venta debe cerrarse antes de iniciar el sorteo.
5. **Sin números repetidos.** Un número sorteado no puede volver a salir en la misma partida.

## Fuente de verdad e historial

6. **Backend como autoridad.** El backend es la fuente oficial del estado del juego y de los ganadores.
7. **Historial protegido.** El historial de sorteos conserva su orden y no puede editarse desde la interfaz.

## Participantes

8. **Varias cartillas por participante.** Un participante puede jugar con varias cartillas desde una sola sesión y conexión.

## Monedas y compra de cartillas

9. **Monedas por jugador.** Cada jugador recibe 20 monedas al ingresar a una ronda.
10. **Precio definido por el jugador.** El jugador indica el precio por cartilla (entero ≥ 1); el total es cantidad × precio y no puede superar sus monedas.
11. **Importe antes de confirmar.** El sistema muestra el importe total y las monedas restantes antes de confirmar la compra.
12. **Compra única y cierre.** Cada jugador compra una sola vez por ronda y solo antes de que salga la primera bola.
13. **Nueva ronda.** Al iniciar una nueva ronda las monedas vuelven a 20 y el jugador compra de nuevo.
14. **Resultado.** El servidor detecta a los ganadores y cada jugador ve si ganó o no.
