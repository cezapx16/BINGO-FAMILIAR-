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
