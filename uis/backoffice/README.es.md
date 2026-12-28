# backoffice

Aplicacion frontend interna para operaciones de TrackFlow.

## Alcance

- Ruta `/` con una vista de entrada basica para uso interno.
- Layout y estilo propios, separados de `uis/website`.
- Integracion de logica TypeScript del Hito 2 importada desde `packages/shared/hito2`.

## Ejecutar en local

```bash
npm install
npm run dev
```

## Comprobaciones de calidad

```bash
npm run lint
npm run build
```

## Detalles de integracion

- La UI importa la logica compartida usando el alias `@hito2/*`.
- El origen de la logica esta en `packages/shared/hito2` (sin copiarla dentro de backoffice).
- El dashboard muestra en pantalla el resultado calculado por esa logica.

> English version: [README.md](./README.md)

## Demo pública y Storybook

La demo es el backoffice real compilado contra una API simulada en el navegador (`src/demo/`). No necesita servidor, claves ni proveedor de IA: los datos son ficticios, las respuestas del chat están preparadas y todo se reinicia al recargar.

| Comando | Resultado |
| --- | --- |
| `npm run dev:demo` | Demo en `http://localhost:3000` |
| `npm run storybook` | Storybook en `http://localhost:6006` |
| `npm run build-storybook && npm run build:kit` | Regenera `docs/ui-kit/trackflow-ui-kit.pdf` y `.png` (requiere `npx playwright install chromium`) |
| `npm run build:portfolio` | `out/`: demo en `/`, Storybook en `/storybook/` y el PDF |
| `npm run check:demo -- <url>` | Prueba de humo de una demo ya servida |

Para publicarla en un hosting estático: carpeta raíz `uis/backoffice`, comando `npm run build:portfolio`, salida `out`. El build lee también `packages/shared` y `docs/ui-kit`, fuera de esa carpeta. Si se sirve bajo una subruta, compila con `DEMO_BASE_PATH=/subruta`.
