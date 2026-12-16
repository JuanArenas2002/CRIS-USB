# Anexo D. Dependencias y versiones

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Inventario de las dependencias **directas** declaradas en `package.json` (18 de ejecución y 21 de desarrollo, 39 en total), con la versión declarada, la versión resuelta en `package-lock.json`, el propósito dentro del proyecto y el requisito de Node (`engines`) que publica cada paquete. Se complementa con el stack descrito en [04_infraestructura_tecnologica.md](04_infraestructura_tecnologica.md) y con los requisitos de instalación en [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md).

Método [Comprobado]: las versiones resueltas y los `engines` se leyeron de `package-lock.json` (lockfileVersion 3; 395 paquetes instalados más la raíz) con `node -e` de solo lectura; el propósito se verificó con búsqueda (`grep`) de los `import` en `src/`, `scripts/`, `vite.config.ts` y `eslint.config.js`. Los paquetes **transitivos** (unos 356) no se listan.

## 1. Dependencias de ejecución (`dependencies`)

| Paquete | Declarada | Resuelta | Licencia | Propósito en el proyecto (evidencia) | `engines.node` publicado |
|---|---|---|---|---|---|
| `react` | `^19.3.1` | 19.3.1 | MIT | Biblioteca de UI; presente en unos 98 archivos de `src/` | `>=0.10.0` |
| `react-dom` | `^19.3.1` | 19.3.1 | MIT | Hidratación en el navegador (`src/entry-client.tsx`) y `renderToString` en el prerender (`src/entry-server.tsx`) | — |
| `react-router` | `^8.4.0` | 8.4.0 | MIT | Enrutamiento: `src/app/App.tsx`, `src/entry-client.tsx`, `src/entry-server.tsx` (`StaticRouter`) y enlaces en ~67 archivos | `>=22.22.0` |
| `@tanstack/react-query` | `^5.104.2` | 5.104.2 | MIT | Consultas, caché y estado de servidor: `src/app/App.tsx` (`createQueryClient`) y las fábricas `*-queries.ts` en `src/application/` (≈52 archivos) | — |
| `zod` | `^4.6.7` | 4.6.7 | MIT | Contratos de las respuestas de la API en `src/infrastructure/**` (`api-client.ts`, repositorios `http-*-repository.ts`, `ui-config-api.ts`); ≈19 archivos | — |
| `i18next` | `^26.5.2` | 26.5.2 | MIT | Internacionalización (es, en, pt): `src/i18n/index.ts` y textos en ~88 archivos | — |
| `react-i18next` | `^17.1.0` | 17.1.0 | MIT | Enlace de i18next con React (`useTranslation`), `src/i18n/index.ts` y ~83 archivos | — |
| `i18next-browser-languagedetector` | `^8.2.1` | 8.2.1 | MIT | Detección de idioma (localStorage `cris-lang` y navegador), `src/i18n/index.ts` | — |
| `@tiptap/react` | `3.33.1` (exacta) | 3.33.1 | MIT | Editor de texto enriquecido del panel de noticias: `src/presentation/components/admin/RichTextEditor.tsx:2` | — |
| `@tiptap/starter-kit` | `3.33.1` (exacta) | 3.33.1 | MIT | Extensiones base del editor, `RichTextEditor.tsx:3` | — |
| `@tiptap/extension-image` | `3.33.1` (exacta) | 3.33.1 | MIT | Imágenes en el editor, `RichTextEditor.tsx:4` | — |
| `@tiptap/extensions` | `3.33.1` (exacta) | 3.33.1 | MIT | `CharacterCount` y `Placeholder`, `RichTextEditor.tsx:5` | — |
| `@tiptap/pm` | `3.33.1` (exacta) | 3.33.1 | MIT | Sin `import` directo en el código; es la dependencia par (ProseMirror) que exige TipTap [Inferido] | — |
| `d3-geo` | `^3.1.1` | 3.1.1 | ISC | Proyección del mapa de relacionamiento: `src/presentation/components/relations/WorldHeatmap.tsx`, `heat-colors.ts` y `RelationsPage.tsx` | `>=12` |
| `topojson-client` | `^3.1.0` | 3.1.0 | ISC | Convierte TopoJSON a GeoJSON, `WorldHeatmap.tsx:4` | — |
| `world-atlas` | `^2.0.2` | 2.0.2 | ISC | Datos de países (`countries-110m.json`), `WorldHeatmap.tsx:6` | — |
| `country-flag-icons` | `^1.6.20` | 1.6.20 | MIT | Banderas de países, `src/presentation/components/relations/Flag.tsx` | — |
| `@vercel/blob` | `^2.8.2` | 2.8.2 | Apache-2.0 | Almacén alternativo en Vercel Blob (`get`, `list`, `put`, `del`): `scripts/blob-store.ts:12` | `>=20.0.0` |

## 2. Dependencias de desarrollo (`devDependencies`)

| Paquete | Declarada | Resuelta | Propósito en el proyecto (evidencia) | `engines.node` publicado |
|---|---|---|---|---|
| `typescript` | `^6.0.3` | 6.0.3 | Verificación de tipos con `tsc -b` (`package.json:12`; `tsconfig.json`) | `>=14.17` |
| `vite` | `^8.3.4` | 8.3.4 | Bundler cliente y SSR, servidor de desarrollo y vista previa (`vite.config.ts`) | `^20.19.0 \|\| >=22.12.0` |
| `@vitejs/plugin-react` | `^6.1.2` | 6.1.2 | Plugin de React para Vite (`vite.config.ts:2, 58`) | `^20.19.0 \|\| >=22.12.0` |
| `tailwindcss` | `^4.3.3` | 4.3.3 | Utilidades CSS (`src/styles/index.css:1`) | — |
| `@tailwindcss/vite` | `^4.3.3` | 4.3.3 | Plugin de Tailwind para Vite (`vite.config.ts:3, 58`) | — |
| `vitest` | `^5.0.4` | 5.0.4 | Ejecutor de pruebas (`npm test`; tipos `vitest/globals` en `tsconfig.json`) | `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` |
| `jsdom` | `^30.1.2` | 30.1.2 | Entorno DOM de las pruebas (`vite.config.ts:62`) | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` |
| `@testing-library/react` | `^16.3.3` | 16.3.3 | Render y consultas de componentes en pruebas (≈26 archivos) | `>=18` |
| `@testing-library/jest-dom` | `^7.0.1` | 7.0.1 | Aserciones de DOM, `src/test-setup.ts:1` | `>=22` |
| `@testing-library/user-event` | `^14.6.8` | 14.6.8 | Simulación de interacción en pruebas (≈15 archivos) | `>=12` |
| `eslint` | `^10.12.0` | 10.12.0 | Linter (`npm run lint`) | `^20.19.0 \|\| ^22.13.0 \|\| >=24` |
| `@eslint/js` | `^10.0.1` | 10.0.1 | Reglas recomendadas, `eslint.config.js` | `^20.19.0 \|\| ^22.13.0 \|\| >=24` |
| `typescript-eslint` | `^8.71.2` | 8.71.2 | Reglas de TypeScript para ESLint, `eslint.config.js` | `^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0` |
| `eslint-plugin-react-hooks` | `^7.1.1` | 7.1.1 | Reglas de hooks, `eslint.config.js` | `>=18` |
| `globals` | `^17.13.0` | 17.13.0 | Globales de entorno para ESLint, `eslint.config.js` | `>=18` |
| `prettier` | `^3.9.10` | 3.9.10 | Formato (`npm run format`, `.prettierrc`) | `>=14` |
| `@types/node` | `^26.6.5` | 26.6.5 | Tipos de Node para `scripts/` (`tsconfig.json`, `types: ["node"]`) | — |
| `@types/react` | `^19.3.0` | 19.3.0 | Tipos de React | — |
| `@types/react-dom` | `^19.3.0` | 19.3.0 | Tipos de React DOM | — |
| `@types/d3-geo` | `^3.1.0` | 3.1.0 | Tipos de `d3-geo`; sin `import` explícito (los consume el compilador) | — |
| `@types/topojson-client` | `^3.1.5` | 3.1.5 | Tipos de `topojson-client`; sin `import` explícito | — |

[Inferido] Los paquetes marcados con «—» no declaran `engines.node` en `package-lock.json`.

**Versiones fijadas vs. con rango:** los cinco paquetes `@tiptap/*` están fijados a una versión exacta; el resto usa rango caret (`^`), de modo que `npm install` podría resolver versiones menores nuevas si se actualiza el lockfile; `npm ci` respeta el lockfile.

## 3. Requisito de Node.js

`package.json` **no define** `engines`, `packageManager` ni hay `.nvmrc`. El requisito se obtiene de las dependencias y del código:

| Origen | Requisito |
|---|---|
| README (`README.md:7, 49`) | Node 24+ |
| Ejecución nativa de `.ts` en `npm start` y `import.meta.main` (`scripts/server.ts:201`) | Soporte en la serie 22: PENDIENTE DE VALIDACIÓN [Inferido] |
| `jsdom` 30.1.2 | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` |
| `react-router` 8.4.0 | `>=22.22.0` |
| `vitest` 5.0.4 | `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` |
| Función de Vercel | `nodejs22.x`, bundle `target: 'node22'` (`scripts/vercel-output.mjs:27, 36`) |

**Requisito [Inferido]:** el mínimo que satisface todos los `engines` es **22.22.2 en la serie 22, 24.15 en la serie 24, o 26+**; «Node 24+» del README no basta para ejecutar las pruebas en 24.0 a 24.14, y el soporte de `server.ts` (`.ts` nativo e `import.meta.main`) en la serie 22 está PENDIENTE DE VALIDACIÓN. **Recomendación única: Node 24 LTS >= 24.15 (o 26+).** Versión usada en el equipo de levantamiento: Node v26.12.1 (local). Versión de Node en producción: PENDIENTE DE VALIDACIÓN (administrador del servidor).

## 4. Herramientas fundamentales

| Herramienta | Versión | Rol | Evidencia / estado |
|---|---|---|---|
| Node.js | Requisito en la sección 3; local 26.12.1; producción PENDIENTE DE VALIDACIÓN | Runtime del servidor, BFF, prerender y herramientas | [Comprobado] |
| npm | 11.20.0 (local); lockfile v3 | Gestor de paquetes y ejecutor de scripts | `package-lock.json`, `README.md:53` |
| git | 2.53.0 (local) | Control de versiones; remoto GitHub `JuanArenas2002/CRIS-USB`; 68 commits entre 2026-10-19 y 2026-12-14 | `git remote -v` [Comprobado] |
| nginx | 1.18.0 (Ubuntu) | Proxy inverso de producción | Cabecera `Server` en `https://metrik.unisimon.edu.co/investigacion/` [Comprobado]; configuración: PENDIENTE DE VALIDACIÓN |
| Vercel y Vercel Blob | Plataforma (sin versión) | Alternativa de pruebas y almacén opcional | `README.md:71-73`; estado real: PENDIENTE DE VALIDACIÓN |
| Metri-K | Versión y motor desconocidos | Sistema fuente de datos (externo) | PENDIENTE DE VALIDACIÓN (sistema externo) |

## 5. Doble lockfile y `pnpm-workspace.yaml`

| Aspecto | Hallazgo |
|---|---|
| `package-lock.json` | lockfileVersion 3; es el que usan los documentos del proyecto (`npm ci`, `README.md:53, 61`) y con el que está instalado `node_modules` (existe `node_modules/.package-lock.json`, sin `.pnpm`) [Comprobado] |
| `pnpm-lock.yaml` | lockfileVersion '9.0', versionado. Comparado en solo lectura con `package-lock.json` para las 39 dependencias directas: **38 versiones coinciden** y **1 difiere**: `@types/d3-geo` resuelve a 3.1.0 en npm y a 3.1.1 en pnpm [Comprobado: `pnpm-lock.yaml:81-83`]. La coincidencia de las dependencias transitivas no se verificó |
| `pnpm-workspace.yaml` | Solo contiene `minimumReleaseAgeExclude` para `react-dom@19.3.1` y `react@19.3.1`; no declara paquetes de workspace |
| Interpretación | Los archivos de pnpm son un residuo de una prueba o instalación con pnpm [Inferido]; ningún documento ni script del proyecto lo usa |
| Riesgo | Dos lockfiles pueden divergir y generar instalaciones distintas según el gestor; se recomienda decidir uno y retirar el otro (decisión del equipo; no se modifica en este levantamiento) |
| Quién generó el lockfile de pnpm y por qué | PENDIENTE DE VALIDACIÓN (equipo de desarrollo) |

Además, el README indica `npm install` en Vercel (`README.md:73`) mientras el resto de la documentación usa `npm ci`; con `npm install` el lockfile podría actualizarse.

## 6. Observaciones

1. Sin dependencias de servidor externas: el BFF solo usa módulos nativos de Node y `@vercel/blob`; no hay framework HTTP, base de datos ni librería de Excel (el lector `.xlsx` es propio: `src/infrastructure/ranking/xlsx.ts`).
2. No se ejecutó `npm audit` ni se verificó la vigencia de licencias o vulnerabilidades (fuera del alcance de solo lectura de este levantamiento): PENDIENTE DE VALIDACIÓN.
3. Dependencias sin `import` directo: `@tiptap/pm`, `@types/d3-geo` y `@types/topojson-client` (tipos o dependencia par); no son código muerto.
