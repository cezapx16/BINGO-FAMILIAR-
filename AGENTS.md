# AGENTS.md

## Documentación del negocio

Toda la información del proyecto relacionada con el negocio (casos de uso, reglas, flujos y requisitos) está en la carpeta [`docs/`](./docs).

- Antes de implementar o modificar cualquier funcionalidad, consulta `docs/` para entender el contexto de negocio.
- Si hay dudas sobre el comportamiento esperado, `docs/` es la fuente de verdad.
- Cuando se defina nueva información del negocio, agrégala en `docs/` y no en este archivo.

Documentos disponibles:

- [`docs/casos de uso.md`](<./docs/casos de uso.md>): flujo principal de una partida de bingo.
- [`docs/reglas del negocio.md`](<./docs/reglas del negocio.md>): reglas que debe respetar toda la aplicación.
- [`docs/requerimientos .md`](<./docs/requerimientos .md>): requerimientos funcionales.
- [`docs/criterios de aceptacion.md`](<./docs/criterios de aceptacion.md>): escenario de la partida de aceptación.
- [`docs/oportunidades de mejora.md`](<./docs/oportunidades de mejora.md>): brechas frente al documento del desafío.

## Arquitectura

Proyecto único Next.js + Prisma + PostgreSQL con Socket.IO en un servidor Node persistente (`server.ts`). Ver `README.md` para la estructura de carpetas y comandos.

- Un módulo por área de negocio en `src/modules/<modulo>/` (`service.ts` con las reglas, `ui/` con los componentes). Los route handlers de `src/app/api` son delgados y llaman a los servicios.
- El backend es la autoridad: el sorteo, las compras y los ganadores se resuelven en el servidor, dentro de `withGameLock` (`src/shared/db.ts`), que bloquea la sala para evitar sobreventa y números repetidos.
- Los secretos van en `.env` (no se sube). Los tokens de anfitrión y jugador solo se guardan como hash.
- `legacy/` es la versión anterior; no se modifica.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
