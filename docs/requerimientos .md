# Requerimientos funcionales
---

## 4.1. Administración de eventos

- Crear, editar y consultar eventos.
- Configurar nombre, descripción, fecha, precio por cartilla y premio total.
- Generar una URL pública única para cada evento.
- Abrir y cerrar la inscripción/venta de cartillas.
- Iniciar, pausar, reanudar y finalizar una partida.
- Consultar participantes, compras, cartillas vendidas y resumen de recaudación.

## 4.2. Participantes y compras

- Permitir el ingreso mediante la URL del evento, sin instalar una aplicación.
- Solicitar los datos mínimos del participante, por ejemplo nombre y un medio de contacto.
- Permitir seleccionar y comprar una o varias cartillas.
- Mostrar el importe total antes de confirmar.
- Registrar cantidad, precio unitario, total, fecha y estado de cada compra.
- Permitir que el anfitrión registre la compra como pendiente o confirmada.
- Para el MVP, el pago puede ser manual o simulado; no se requiere integrar una pasarela real.
- Evitar sobreventa mediante transacciones y validaciones en el servidor.

## 4.3. Cartillas

- Generar cartillas de bingo de 5 × 5 con columnas B, I, N, G y O.
- Utilizar los rangos tradicionales: B 1–15, I 16–30, N 31–45, G 46–60 y O 61–75.
- Mantener la casilla central como FREE.
- Evitar números repetidos dentro de una misma cartilla.
- Asignar un identificador único a cada cartilla y asociarla a una compra y participante.
- Permitir que un participante tenga varias cartillas activas.
- Mostrar todas las cartillas del participante y permitir cambiar entre ellas.
- Marcar automáticamente las coincidencias a medida que se reciben los números sorteados.

## 4.4. Sorteo y juego en tiempo real

- El anfitrión dispone de un panel para sortear el siguiente número.
- El sorteo se ejecuta en el servidor; el navegador no decide el resultado.
- No se pueden repetir números durante una partida.
- Cada resultado se guarda en la base de datos antes de notificarse a los clientes.
- Todos los participantes conectados reciben el resultado mediante WebSockets/Socket.IO.
- Cada cliente actualiza todas las cartillas asociadas al participante.
- Mostrar el último número sorteado y el historial en orden.
- El anfitrión puede pausar, reanudar y finalizar la partida.

## 4.5. Detección de ganadores

- Detectar como mínimo línea horizontal, línea vertical, diagonal y cartón lleno.
- Evaluar todas las cartillas del evento, no solo las del participante conectado.
- Permitir que un participante gane con más de una cartilla.
- Permitir varios ganadores en el mismo sorteo.
- Registrar cartilla ganadora, participante, patrón y número de sorteo en el que se completó.
- El anfitrión podrá revisar y confirmar el resultado.

## 4.6. Resumen contable del evento

El panel del anfitrión deberá mostrar, como mínimo:

- Cantidad de participantes.
- Cartillas vendidas y disponibles, si se configura un límite.
- Compras pendientes y confirmadas.
- Precio unitario y total registrado por participante.
- Recaudación correspondiente a compras confirmadas.
- Premio total configurado y ganador o ganadores registrados.

> El premio es un monto global definido por el anfitrión. En esta primera versión, la plataforma registra la información, pero no recauda, custodia ni distribuye dinero automáticamente.

## 4.7. Historial de partidas

- Guardar los datos del evento, participantes, compras y cartillas.
- Guardar todos los números sorteados en el orden exacto en que salieron.
- Registrar fecha y hora de cada sorteo.
- Guardar el resultado de la partida y las cartillas ganadoras.
- Permitir al anfitrión consultar partidas anteriores.
- Permitir visualizar el historial de números de una partida finalizada.
