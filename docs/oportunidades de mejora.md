# Oportunidades de mejora

Análisis de la migración a Next.js + Prisma + PostgreSQL contra el documento del desafío (`Desafio_Bingo_Familiar.pdf`, secciones 4 a 14), `docs/reglas del negocio.md` y `docs/requerimientos .md`.

La migración conservó el comportamiento de la versión anterior (`legacy/`). Lo que sigue son las brechas que quedan, ordenadas por impacto en la evaluación y en la partida real de aceptación (20 participantes, 60 cartillas).

## 0. Decisión de negocio pendiente

El PDF y `docs/reglas del negocio.md` se contradicen en la economía del juego:

| Tema | PDF (§3, §4.1, §4.6) | Reglas 9-14 (versión actual) |
|---|---|---|
| Precio de la cartilla | Lo configura el anfitrión | Lo define cada jugador (entero ≥ 1) |
| Premio | Monto global que define el anfitrión | Suma de lo que pagaron los jugadores |
| Dinero | Pago manual o simulado, en dinero | 20 monedas ficticias por jugador y ronda |
| Evento | Nombre, descripción, fecha | Sala sin datos del anfitrión |

Hay que decidir cuál rige antes de seguir. El esquema ya soporta cualquiera de las dos: bastaría agregar `name`, `description`, `eventDate`, `cardPrice` y `prize` a `Game`.

## 1. Brechas funcionales frente al PDF

| # | Requerimiento | Estado actual | Propuesta |
|---|---|---|---|
| 1 | Crear, **editar** y consultar eventos (§4.1) | Se crea la sala; no hay edición ni datos del evento | Formulario de evento y pantalla de edición |
| 2 | Abrir y cerrar la venta (§4.1, regla 4) | La venta se cierra sola con la primera bola | Botón explícito del anfitrión, previo al sorteo |
| 3 | Pausar y reanudar (§4.4) | El modo automático es un temporizador del navegador del anfitrión | Estado `PAUSED` y sorteo automático en el servidor |
| 4 | Finalizar partida (§4.1) | El botón solo aparece en modo automático | Mostrarlo siempre |
| 5 | Compra pendiente o confirmada (§4.2) | El modelo tiene `PurchaseStatus`; toda compra nace confirmada y no hay pantalla | El anfitrión confirma o marca pendientes |
| 6 | Límite de cartillas y disponibles (§4.6) | Sin límite | `maxCards` en el evento y validación bajo el mismo bloqueo |
| 7 | Resumen contable (§4.6) | Solo cantidad de jugadores, compradores, cartillas y premio | Panel con participantes, compra por participante, pendientes, confirmadas y recaudación |
| 8 | Revisar y confirmar ganador (§4.5) | Se registra automáticamente | Estado de confirmación del anfitrión sobre `Winner` |
| 9 | Historial de partidas (§4.7) | Se guarda todo (`Draw.drawnAt`, `Winner`, cartillas) pero no hay pantalla | Rutas de historial por sala y por ronda con el orden y la hora de cada bola |
| 10 | Pantalla pública para TV (§2) | No existe | Ruta `/tv/[code]` de solo lectura |
| 11 | Cambiar entre cartillas (§4.3) | Se muestran todas a la vez | Pestañas o carrusel en celular |

## 2. Recuperación y persistencia (§6)

- **El anfitrión cierra la sala al desconectarse.** Si cierra la pestaña o se le va la red, la partida pasa a `FINISHED` a los 0,5 s. Contradice el requisito de recuperación. Debe pausar, no terminar, y dar un margen real de reconexión.
- **El token del anfitrión vive solo en `localStorage`.** Si lo borra, pierde el control de la sala. Falta un PIN de recuperación o una cuenta del anfitrión.
- **El sorteo automático depende del navegador del anfitrión** (ver 1.3).
- Los jugadores sí recuperan su estado al reconectar (token + `GET /player/[token]`), pero falta la prueba que lo demuestre.

## 3. Rendimiento y escala

- Cada cambio de la sala hace que **cada jugador pida otra vez su estado por HTTP** (el evento solo avisa) y `buildGameInfo` hace 5 consultas. Con 20 jugadores, un sorteo son unas 20 peticiones y 100 consultas. Conviene enviar el estado completo en el evento o cachear `buildGameInfo` por sala.
- Cada jugador guarda 10 cartillas de oferta por ronda: 200 filas con 20 jugadores. Es aceptable, pero se podría generar bajo demanda.
- Faltan índices por uso real una vez haya datos (revisar con `EXPLAIN`).

## 4. Seguridad (§6)

- Limitar la frecuencia en `join`, `buy` y `draw`.
- El teléfono se guarda en claro. Decidir si hace falta y por cuánto tiempo.
- El token del jugador es el único secreto de su sesión. Definir expiración.
- Registrar auditoría de acciones del anfitrión (`draw`, `reset`, `finish`).

## 5. Calidad y pruebas (§9, §11.1)

Hoy hay 5 pruebas unitarias del generador de cartillas y de los patrones ganadores. Falta:

- **Integración contra PostgreSQL**, para cada prueba obligatoria del §9:
  - compra concurrente sin sobreventa;
  - sorteo completo sin duplicados (75 bolas);
  - ganadores múltiples;
  - persistencia tras reiniciar.
- **E2E** (Playwright) para: sincronización de varios celulares, reconexión y cartillas múltiples.
- **`docs/testing/FUNCTIONAL_TESTS.md`** con los 10 escenarios del §9.1: identificador, objetivo, pasos, esperado, obtenido, estado y evidencia, más el registro de defectos.
- `CLAUDE.md` con arquitectura y comandos (§13). Hoy solo importa `AGENTS.md`.

## 6. DevOps (§8)

- CI de GitHub Actions con lint, tipos, pruebas y `prisma migrate deploy` contra el Postgres del job.
- Ambientes Development, Staging y Production (Railway permite ambientes por proyecto).
- Documentar backups de PostgreSQL, restauración y rollback.
- Dominio propio y HTTPS (Railway ya da HTTPS en su dominio).
- Flujo con ramas y Pull Requests; hoy todo está en `main`.

## 7. Deuda técnica

- Borrar `legacy/` cuando se valide la nueva versión (la versión anterior sigue en git).
- Tailwind está instalado pero la interfaz usa el CSS portado (`src/app/bingo.css`). Elegir uno.
- `HostRoom` y `PlayerRoom` concentran mucha lógica de estado; extraer hooks (`useHostGame`, `usePlayerGame`).
- El modelo mezcla "sala" y "partida": `Game` es la sala y las rondas son números dentro de ella. Si el historial de partidas pasa a ser central, conviene separar `Game` (sala) de `Round`.
- Accesibilidad: las cartillas son botones, pero falta `aria-label`, foco visible y contraste en los estados marcados.
