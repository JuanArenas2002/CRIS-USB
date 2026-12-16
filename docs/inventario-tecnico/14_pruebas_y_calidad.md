# Anexo F. Pruebas y calidad

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Resumen: el proyecto tiene 61 archivos de prueba y 496 casos. Tras las correcciones del 16/12/2026 (sin commit ni despliegue todavía) pasan los 496, en 6 ejecuciones consecutivas; la ejecución inicial del mismo día había dado 495 casos, 492 pasaban y 3 fallaban (sección 2). El typecheck (`tsc -b`) y ESLint pasan sin errores. No hay medición de cobertura ni integración continua.

## 1. Marco de pruebas

| Elemento | Valor | Evidencia |
|---|---|---|
| Ejecutor | Vitest 5.0.4 (`npm test` = `vitest run`) | `package.json` (scripts), `package-lock.json` |
| Entorno DOM | jsdom 30.1.2 (global); algunas pruebas fuerzan `node` con `// @vitest-environment node` (p. ej. `scripts/node-imports.test.ts:1`) | `vite.config.ts:60-64` |
| Librerías de UI | `@testing-library/react` 16.3.3, `@testing-library/user-event` 14.6.8, `@testing-library/jest-dom` 7.0.1 | `package-lock.json` |
| Configuración | Bloque `test` de `vite.config.ts:60-64`: `globals: true`, `environment: 'jsdom'`, `setupFiles: ['./src/test-setup.ts']`. No define `pool`, `include`/`exclude` ni `coverage`. | **[Comprobado]** |
| Preparación común | `src/test-setup.ts` (jest-dom, `cleanup`, reinicio de idioma y `localStorage`, polyfills de ProseMirror, `scrollTo`); `src/test-utils.tsx` (render con `AppProviders`/`AppRoutes`, `makeAuthor`, `UiConfigSourceContext`) | hallazgo 03; archivos en `src/` |

**Estabilidad (importante).** Según la nota del equipo y `docs/PORTAL_ADMIN.md` (§12), Vitest solo es estable con `--pool=vmThreads --maxWorkers=2`; sin esas opciones pueden fallar pruebas al azar por carga. `package.json` define `"test": "vitest run"` sin ellas. Es decir, `npm test` a secas puede dar resultados no fiables en equipos con carga: **[Comprobado]** que el script no las incluye; que sin ellas hay fallos intermitentes es **[Inferido]** de la nota del equipo (no se reprodujo aquí).

## 2. Ejecución real del 16/12/2026

### Ejecución inicial 16/12/2026 (histórica: 3 fallos)

Entorno: Windows 11, Node v26.12.1, npm 11.20.0, rama `proyectos` (b913907). Los tres comandos se ejecutaron en este orden, uno tras otro, desde la raíz. Son de solo lectura sobre el código (`git status` antes y después: sin archivos nuevos fuera de `docs/inventario-tecnico/` y del PDF de marca ya presente sin versionar).

| Comando | Resultado real | Duración |
|---|---|---|
| `npx tsc -b` | Sin salida; código de salida 0 (sin errores de tipos) | ≈ 11 s |
| `npx eslint .` | Sin salida; código de salida 0 (0 errores, 0 advertencias) | ≈ 14 s |
| `npx vitest run --pool=vmThreads --maxWorkers=2` | **Test Files: 3 failed, 58 passed (61). Tests: 3 failed, 492 passed (495).** Código de salida 1 | 42,03 s (según Vitest) |

Observación sobre la salida de Vitest: al cargar `vite.config.ts` aparece el aviso "(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`", porque `src/domain/authors/author.ts:1`, `src/domain/authors/author.ts:2`, `src/domain/projects/project.ts:1`, `src/domain/groups/group.ts:1-2` y `src/domain/centers/center.ts:1` importan sin extensión (`../centers/center`, `../ods/ods`, `../authors/author`). No rompe nada hoy; sí es una deuda frente a una futura versión mayor de Vite (véase [08_elementos_tecnicos_complementarios.md](08_elementos_tecnicos_complementarios.md)). Esos imports son `import type` (`src/domain/authors/author.ts:1-2`), por eso no rompen `scripts/node-imports.test.ts` **[Comprobado]**.

### 2.1 Las 3 pruebas que fallaban en la ejecución inicial

Se repitieron de forma aislada (`npx vitest run --pool=vmThreads --maxWorkers=2 src/i18n/i18n.test.tsx scripts/public-api.test.ts`) y fallan igual: son deterministas, no intermitentes.

| Prueba | Mensaje | Causa |
|---|---|---|
| `scripts/public-api.test.ts` · "centros: listado y detalle sin datos personales ni PDF; el registro N/A no sale" (`:371`) | `expected … not to contain` el correo ficticio del fixture | La prueba exige que la API de centros no incluya correos. El commit b913907 ("Ficha del centro con correo del centro y del director") los expone a propósito (`scripts/centers-source.ts:46,51`). **[Inferido]**: la prueba quedó desactualizada respecto del cambio deliberado. |
| `scripts/public-api.characterization.test.ts` · "contrato HTTP de createPublicApi idéntico al registrado" (`:899`) | 4 diferencias (peticiones 045, 046, 113, 122 de `GET /api/centers` y `/api/centers/1`) | El golden `scripts/__golden__/public-api.golden.json` no incluye los campos nuevos `email` (centro y director). Misma causa que la anterior; se corrige regenerando con `UPDATE_GOLDEN=1` tras confirmar que el cambio es intencional. |
| `src/i18n/i18n.test.tsx` · "selector: español por defecto; cambia todo al momento…" (`:56`) | `Unable to find a label with the text of: Idioma: Español` | El chip de idioma de la cabecera ya no aparece con esa etiqueta en el render de prueba. **[Inferido]**: relacionado con el commit 8522e2a ("Cabecera configurable…", el selector pasó a depender de `show('languageSelector')`, `src/presentation/components/layout/SiteHeader.tsx:115,189`). En la ejecución inicial no se diagnosticó la causa exacta; se confirmó después (véase 2.2): era un error real de código, no de la prueba. |

En la ejecución inicial no se modificó ninguna prueba ni el golden (la tarea era solo de documentación).

### 2.2 Ejecución tras corrección (16/12/2026)

Después de la ejecución inicial, el equipo corrigió cuatro puntos en el árbol de trabajo. **Los cambios están sin commit y sin desplegar** (HEAD sigue siendo b913907).

| Resultado | Valor |
|---|---|
| `npx vitest run --pool=vmThreads --maxWorkers=2` | **Test Files: 61 passed (61). Tests: 496 passed (496).** Repetido en 6 ejecuciones consecutivas, todas verdes |
| `npx tsc -b` y `npx eslint .` | Sin errores |

| # | Corrección | Archivo:línea | Qué se hizo |
|---|---|---|---|
| 1 | **Error real de código** en la cabecera: el selector de idioma no se mostraba nunca | `src/presentation/components/layout/SiteHeader.tsx:115,189` | Usaba `show('languageSelector')`, pero el catálogo (`src/domain/ui-config/options.ts:355-384`) y la configuración publicada (`data/ui-config.json`) usan la clave `'language'` (introducida en 8522e2a). Corregido a `show('language')`. Confirmado en producción el 16/12/2026: la cabecera no tiene selector de idioma; **seguirá así hasta desplegar la corrección**. Es la causa de la prueba de `i18n.test.tsx` que fallaba |
| 2 | Prueba desactualizada (datos de centros) | `scripts/public-api.test.ts` (prueba "centros: listado y detalle…") | Ahora exige que se publiquen el correo del centro y del director (política de b913907) y sigue verificando que no salen cédulas, teléfonos, hashes, PDF ni el registro N/A |
| 3 | Golden desactualizado | `scripts/__golden__/public-api.golden.json` | Regenerado con `UPDATE_GOLDEN=1`; diff semántico revisado: solo campos de correo en 4 entradas (045, 046, 113, 122) |
| 4 | Prueba intermitente de foco | `src/presentation/pages/AdminNewsPage.test.tsx:519` | Comprobaba el foco de forma síncrona aunque `PeoplePicker.tsx:121,168` lo devuelve con `requestAnimationFrame`; ahora usa `await waitFor(...)`. Antes de la corrección aparecía en ~2 de 4 ejecuciones |

Además se añadió una prueba de regresión del selector de idioma en `src/presentation/components/layout/ui-config-header.test.tsx`; por eso el conteo de `src/` pasa de 429 a 430 casos y el total de 495 a 496. Las secciones 3.x describen el inventario por archivo según la ejecución inicial, con los ajustes indicados en cada una.

## 3. Inventario de archivos de prueba

Conteo real de casos (reporte JSON de Vitest, 16/12/2026), ajustado al estado tras la corrección (sección 2.2): "Falla" = casos fallidos (hoy 0 en todos; en la ejecución inicial fallaban 1 en `public-api.test.ts`, 1 en `public-api.characterization.test.ts` y 1 en `i18n.test.tsx`).

### 3.1 BFF y servidor (`scripts/`): 13 archivos, 66 casos

| Archivo | Casos | Falla | Qué cubre |
|---|---|---|---|
| `scripts/public-api.test.ts` | 20 | 0 | Contrato de la API pública y de administración: filtros, paginación, auth, límites, datos personales ocultos |
| `scripts/public-api.characterization.test.ts` | 2 | 0 | Golden de 323 peticiones (véase 3.4) |
| `scripts/ui-config-api.test.ts` | 8 | 0 | Rutas `/api/portal/*`: permisos, CSRF, versión, borrador, publicación, rollback, auditoría |
| `scripts/server.test.ts` | 5 | 0 | Servidor estático: subruta, 404, cabeceras, compresión |
| `scripts/blob-store.test.ts` | 5 | 0 | Almacén Vercel Blob con cliente simulado (token ficticio) |
| `scripts/groups-source.test.ts` | 5 | 0 | Fuente de grupos: lista blanca y mapeo |
| `scripts/orcid-source.test.ts` | 7 | 0 | Búsqueda y perfil ORCID, 404/409, escape de consulta |
| `scripts/projects-source.test.ts` | 4 | 0 | Fuente de proyectos y equipo |
| `scripts/centers-source.test.ts` | 3 | 0 | Fuente de centros |
| `scripts/investigators-source.test.ts` | 3 | 0 | Fuente de investigadores |
| `scripts/collaboration-source.test.ts` | 2 | 0 | Fuente de colaboración |
| `scripts/group-staffing.test.ts` | 1 | 0 | Conteos por sede |
| `scripts/node-imports.test.ts` | 1 | 0 | La API arranca con Node puro (imports con `.ts`) |

### 3.2 Frontend (`src/`): 48 archivos, 430 casos (429 en la ejecución inicial)

| Área | Archivos (casos) | Qué cubre |
|---|---|---|
| Dominio | `domain/authors/author.test.ts` (16), `domain/groups/group.test.ts` (1), `domain/publications/publication.test.ts` (6), `domain/relations/relations.test.ts` (1), `domain/ui-config/ui-config.test.ts` (28) | Funciones puras, resolución de configuración, historial/auditoría |
| Entrada SSR | `entry-server.test.tsx` (4) | Renderizado a cadena |
| i18n | `i18n/i18n.test.tsx` (10), `i18n/overrides.test.tsx` (2) | Idiomas, claves ausentes, reemplazo de textos |
| Infraestructura | `http-author-repository.test.ts` (4), `news-reading.test.ts` (4), `publication-admin.test.ts` (3), `ranking-admin.test.ts` (1), `ui-config/catalog.test.ts` (75), `ui-config/ui-config-api.test.ts` (5) | Esquemas Zod, medición de lectura, parseo de Excel, catálogo de componentes |
| Componentes | `ConfirmDialog` (1), `RichTextEditor` (4), `usb-index` (2), `category-tone` (1), `NewsSpotlight` (7), `ui-config-header` (3), `NewsMedia` (3), `PrivacyCenter` (7), `Flag` (8), `WorldHeatmap` (2), `icon-names` (1) | Render y reglas de presentación |
| Hooks | `use-ui-config.test.tsx` (3) | Lectura de configuración |
| Páginas | `pages.test.tsx` (42), `AdminNewsPage.test.tsx` (14), `ui-config-groups` (21), `ui-config-projects` (18), `ui-config-authors` (18), `ui-config-centers` (13), `ui-config-news` (12), `ui-config-integration` (10), `products/products.test.tsx` (7), `products/ui-config.test.tsx` (8), `admin-portal/draft-edit` (13), `portal-edit` (10), `portal-shell` (7), `portal` (6), `news-admin/analytics-model` (7), `profile-model` (3), `center-model` (3), `group-model` (5), `project-model` (5), `CategoryPicker` (1), `next-step-model` (4) | Páginas públicas, portal administrativo, panel de noticias, modelos de vista |
| Compartido | `shared/years.test.ts` (1) | Utilidad de años |

Los totales por área suman 66 + 430 = 496 casos (coinciden con lo reportado por Vitest tras la corrección; en la ejecución inicial eran 66 + 429 = 495, antes de la prueba de regresión nueva).

### 3.3 Tipo de pruebas

| Tipo | Dónde | Observación |
|---|---|---|
| Unitarias | Dominio, modelos de vista, utilidades, fuentes (`*-source.test.ts`) | Funciones puras y adaptadores con `fetch` simulado |
| Integración | `scripts/public-api.test.ts`, `scripts/server.test.ts`, `scripts/ui-config-api.test.ts`, `scripts/node-imports.test.ts` | Levantan la API o el servidor en memoria y hacen peticiones HTTP reales a un puerto efímero de 127.0.0.1 (`public-api.test.ts:191-192`, `server.test.ts:26`); no tocan Metri-K real (fixtures) |
| Funcionales de UI | `pages.test.tsx`, `ui-config-*.test.tsx`, `AdminNewsPage.test.tsx`, `admin-portal/*.test.tsx` | Render completo con Testing Library y `userEvent` |
| Caracterización (golden) | `scripts/public-api.characterization.test.ts` | Congela el contrato HTTP |
| Rendimiento, carga, seguridad, accesibilidad automatizada, extremo a extremo | No existen | **[Comprobado]** (no hay Playwright/Cypress ni otras herramientas en `package.json`) |

### 3.4 Pruebas de caracterización (golden)

- Archivo: `scripts/__golden__/public-api.golden.json` (131 KB) comparado en `scripts/public-api.characterization.test.ts:16,890` **[Comprobado]**.
- Contenido según el hallazgo del levantamiento: 323 peticiones en 8 escenarios (`main` 258, `gzip` 7, `noToken` 9, `down` 28, `badStore` 9, `badHidden` 4, `next` 5, `noNext` 3). Se verificó que coincide con el cierre de "más de 300 peticiones" de `ARCHITECTURE.md:119`.
- Regeneración: `UPDATE_GOLDEN=1 npx vitest run --pool=vmThreads --maxWorkers=2 scripts/public-api.characterization.test.ts` (variable usada en `scripts/public-api.characterization.test.ts:5,17`). **No se ejecutó** en este levantamiento porque reescribe el archivo.
- Estado actual: pasa tras regenerar el golden (solo cambian los campos de correo del centro y del director en 4 entradas; sección 2.2). En la ejecución inicial 1 de sus 2 casos fallaba por esa causa (sección 2.1).

## 4. Cobertura

**No configurada** **[Comprobado]**: `vite.config.ts:60-64` no tiene bloque `coverage` y `package.json` no incluye `@vitest/coverage-*`. No hay cifra de cobertura. La lista de la sección 6 es una estimación cualitativa a partir de los nombres de los archivos de prueba.

## 5. Validaciones automatizadas de calidad

| Control | Herramienta | Configuración | Resultado 16/12/2026 |
|---|---|---|---|
| Tipos | `tsc -b` (TypeScript 6.0.3) | `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noEmit`; incluye `src`, `scripts/*.ts`, `vite.config.ts` | Pasa |
| Lint | ESLint 10.12.0 con `@eslint/js`, `typescript-eslint`, `react-hooks` | `eslint.config.js` (ignora `dist`, `dist-ssr`, `plantilla.html`) | Pasa, 0 problemas |
| Formato | Prettier 3.9.10 (`singleQuote`, `printWidth: 110`) | `npm run format` escribe archivos; no se ejecutó. No hay verificación `--check` en ningún script | No evaluado |
| Supresiones de lint | `eslint-disable` en `src/presentation/hooks/use-author-search.ts:45`, `use-auto-translate.ts:106`, `use-publications.ts:62` (hallazgo 02) | — | Presentes (3) |
| Integración continua | **No existe**: no hay `.github/`, ni `vercel.json`, ni `Dockerfile` | — | Los controles solo corren si alguien los ejecuta a mano |
| Hooks de git (pre-commit) | No se detectan | — | PENDIENTE DE VALIDACIÓN (no se inspeccionó `.git/hooks`) |

## 6. Pruebas existentes frente a recomendadas

### 6.1 Módulos sin pruebas propias (lista concreta)

| Módulo | Ubicación | Cobertura indirecta |
|---|---|---|
| Despachador y utilidades HTTP | `scripts/api/router.ts`, `scripts/api/http.ts` | Indirecta vía `public-api.test.ts` y el golden |
| Autenticación admin | `scripts/api/admin-auth.ts` | Indirecta vía `public-api.test.ts` (sin prueba directa de expiración de cookie ni de límites) |
| Hash de contraseña de centro | `scripts/center-password.ts` | Indirecta |
| Almacenes de datos | `scripts/stores.ts`, `scripts/ods-store.ts`, `scripts/photo-store.ts` | Solo se prueba `blob-store.ts`; el comportamiento ante JSON dañado (riesgo de pérdida de datos, véase 15) no tiene prueba |
| Caché | `scripts/api/cache.ts` | Indirecta |
| Prerender y salida Vercel | `scripts/prerender.mjs`, `scripts/vercel-output.mjs`, `scripts/vercel-api.ts`, `scripts/fetch-icons.mjs` | Ninguna: solo se verifican al ejecutar `npm run build` |
| Capa de aplicación | `src/application/*` (6 módulos) | Indirecta vía `pages.test.tsx` |
| Cliente HTTP y sesión | `src/infrastructure/http/api-client.ts`, `src/infrastructure/http/admin-session.ts` | Indirecta |
| Noticias (HTTP) | `src/infrastructure/news/news-http.ts` | Indirecta (solo `news-reading.ts` tiene prueba) |
| Fotos y proyectos (admin) | `src/infrastructure/photos/photo-admin.ts` | Ninguna |
| SEO y navegación | `src/shared/seo.ts`, `src/shared/navigation.ts` | Indirecta |
| Páginas admin | `AdminPhotosPage`, `AdminCentersPage`, `AdminProjectPhotosPage`, `AdminRankingPage` (capa visual), `AdminPublicationsPage` | Ninguna directa |

### 6.2 Pruebas recomendadas

1. Hacer commit y desplegar las correcciones del 16/12/2026 (sección 2.2); sin despliegue, producción sigue sin selector de idioma. Confirmar con la institución la política de publicar los correos del centro y del director (R-10).
2. Pruebas directas de `stores.ts`/`ods-store.ts`: lectura de JSON inválido, escritura atómica, que un fallo de lectura no provoque reescritura desde vacío.
3. Pruebas de `admin-auth.ts` y `center-password.ts` (cookie caducada, token cambiado, contraseña corta).
4. Prueba de humo del build con Metri-K simulado (`prerender.mjs`), que además detectaría que un fallo deja `dist/` incompleto (véase 15, R-02).
5. Fijar `--pool=vmThreads --maxWorkers=2` en la configuración (script `npm test` o `pool` y `maxWorkers` en `vite.config.ts`) para que el comando documentado sea estable. **Sigue pendiente** (requiere cambio de código: fuera de este levantamiento).
6. Cobertura (`@vitest/coverage-v8`) y CI (lint + tipos + pruebas) en el repositorio remoto.
7. Pruebas extremo a extremo (rutas públicas y flujo de carga de Excel con archivos ficticios).
8. Tipar las claves de configuración de UI (véase R-36 en [15_matriz_riesgos.md](15_matriz_riesgos.md)) para que TypeScript detecte divergencias como la de `'languageSelector'` frente a `'language'`.

## 7. Procedimiento de ejecución

```bash
# Linux/macOS (bash), desde la raíz del repositorio, tras `npm ci`
npx tsc -b                                        # tipos (alias: npm run typecheck)
npx eslint .                                      # lint (alias: npm run lint)
npx vitest run --pool=vmThreads --maxWorkers=2    # pruebas estables
npx vitest run --pool=vmThreads --maxWorkers=2 scripts/public-api.test.ts   # un archivo
```

```powershell
# Windows (PowerShell)
npx tsc -b; npx eslint .; npx vitest run --pool=vmThreads --maxWorkers=2
```

- No hace falta red hacia Metri-K: las pruebas usan datos simulados (**[Inferido]** de los nombres `fixtures` y la presencia del golden; no se verificó con la red cortada).
- `npx vitest run` sin las opciones de pool puede dar fallos aleatorios (sección 1). Con los flags, 6 ejecuciones consecutivas tras la corrección dieron 496/496.
- Reglas del equipo: no debilitar pruebas para que pasen; regenerar el golden solo con `UPDATE_GOLDEN=1` y revisando el diff.
