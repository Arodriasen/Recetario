# Recetario

Web app (PWA) para seguir recetas paso a paso con la Thermomix TM6 desde el iPhone.

- **Frontend:** React + Vite + TypeScript, instalable en la pantalla de inicio.
- **Datos:** IndexedDB en cada iPhone + copias `.json` exportables a la app Archivos.
- **Servidor:** Cloudflare Pages Functions (`functions/api`):
  - `GET /api/extract?url=…` lee la receta de una web (JSON-LD schema.org/Recipe o texto).
  - `POST /api/convert` la adapta a pasos TM6 con Workers AI (gratis, salida JSON por esquema).

## Estructura

```
src/domain          Modelo (Recipe, Step, Tm6Settings), parser "5 min/100°/vel 1", esquemas zod
src/infrastructure  IndexedDB, cliente de /api, copias de seguridad, ajustes
src/ui              Páginas, componentes y hooks (wake lock, temporizador)
server/             Lógica del servidor (extractor JSON-LD, conversor con Workers AI)
functions/api/      Endpoints de Cloudflare Pages
```

## Desarrollo local

```bash
npm install
cp .dev.vars.example .dev.vars   # pon una APP_TOKEN
npx wrangler login               # la IA llama a Cloudflare también en local
npm run build && npm run dev:api # servidor /api en :8788
npm run dev                      # app en :5173 (proxy de /api a :8788)
```

## Publicar en Cloudflare Pages (gratis)

```bash
npx wrangler login
npx wrangler pages project create recetario --production-branch main
npx wrangler pages secret put APP_TOKEN --project-name recetario
npm run deploy
```

La IA es Workers AI (binding `AI` en `wrangler.toml`): 10.000 neuronas gratis al día,
unas 15 adaptaciones de receta con el modelo por defecto. Si se agotan, la app avisa
y se recargan a las 00:00 UTC; nunca se cobra sin añadir un método de pago.
Opcional: `AI_MODEL` para cambiar el modelo (por defecto `@cf/meta/llama-3.3-70b-instruct-fp8-fast`).

En el iPhone: abrir la URL en Safari → Compartir → **Añadir a pantalla de inicio**,
y en Ajustes de la app poner la misma `APP_TOKEN`.

## Licencia

[PolyForm Noncommercial 1.0.0](LICENSE.md): puedes usar, estudiar, modificar y compartir este código para fines **no
comerciales** (uso personal, estudio, aficiones, o en organizaciones sin ánimo de lucro, educativas o públicas),
manteniendo el aviso de copyright. **No se permite usarlo para ganar dinero** (venderlo, cobrar por él o usarlo en un
producto o servicio comercial). Para un uso comercial, pide permiso al autor.
