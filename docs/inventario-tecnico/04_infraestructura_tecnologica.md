# Capítulo IV. Recursos, herramientas e infraestructura

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Este capítulo describe el stack tecnológico real del proyecto «Unisimón Research — Portal de investigación» (paquete `cris-unisimon` v0.1.0, `package.json:2-4`), la estructura de directorios, los servidores y ambientes, y el resumen de interfaces e integraciones. Documentos relacionados: [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md), [09_catalogo_endpoints.md](09_catalogo_endpoints.md), [11_arquitectura_general.md](11_arquitectura_general.md), [12_dependencias.md](12_dependencias.md), [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md).

Etiquetas: **[Comprobado]** (visto en código, configuración o en producción), **[Inferido]** (deducción técnica razonada), **PENDIENTE DE VALIDACIÓN** (no verificable desde el repositorio).

## A. Stack tecnológico

### A.1 Lenguajes, frameworks y librerías

Versiones **declaradas** en `package.json` y **resueltas** en `package-lock.json` (lockfileVersion 3, 395 paquetes instalados además de la raíz). El detalle completo, con propósito de cada paquete, está en [12_dependencias.md](12_dependencias.md).

| Capa | Tecnología | Versión declarada → resuelta | Evidencia |
|---|---|---|---|
| Lenguaje | TypeScript (con `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) | `^6.0.3` → 6.0.3 | `package.json:56`, `tsconfig.json:8-16` |
| Lenguaje | JavaScript ESM (`"type": "module"`) para `prerender.mjs`, `vercel-output.mjs`, `fetch-icons.mjs` | — | `package.json:5` |
| Lenguaje | HTML/CSS (plantilla Vite `index.html`, Tailwind en `src/styles/index.css`) | — | `index.html`, `src/styles/index.css:1` |
| UI | React y React DOM | `^19.3.1` → 19.3.1 | `package.json:30-31` |
| Enrutamiento | react-router | `^8.4.0` → 8.4.0 | `package.json:33` |
| Datos en cliente | @tanstack/react-query | `^5.104.2` → 5.104.2 | `package.json:19` |
| Validación | zod (contratos de la API en `src/infrastructure`) | `^4.6.7` → 4.6.7 | `package.json:36` |
| i18n | i18next, react-i18next, i18next-browser-languagedetector | 26.5.2 · 17.1.0 · 8.2.1 | `package.json:28-32` |
| Editor | TipTap (5 paquetes, editor de noticias) | 3.33.1 | `package.json:20-24` |
| Mapas | d3-geo, topojson-client, world-atlas, country-flag-icons | 3.1.1 · 3.1.0 · 2.0.2 · 1.6.20 | `package.json:26-27, 34-35` |
| Almacenamiento | @vercel/blob (solo si hay `BLOB_*`) | `^2.8.2` → 2.8.2 | `package.json:25`, `scripts/blob-store.ts:12` |
| Estilos | Tailwind CSS 4 con plugin `@tailwindcss/vite` | 4.3.3 | `vite.config.ts:3, 58`, `src/styles/index.css:1` |
| Servidor/BFF | Node.js con módulos nativos (`node:http`, `node:https`, `node:zlib`, `node:crypto`), **sin framework HTTP** | ver A.3 | `scripts/server.ts:7-12` |

[Comprobado] No hay motor de base de datos, ORM ni cliente SQL en `package.json`; los datos maestros vienen de la API de Metri-K y la persistencia propia son archivos JSON/WebP o Vercel Blob (ver [05_bases_de_datos.md](05_bases_de_datos.md)).

### A.2 Gestor de paquetes

| Aspecto | Hallazgo | Estado |
|---|---|---|
| Gestor realmente usado | **npm**: `package-lock.json` (v3) es el lockfile de referencia; `node_modules` fue instalado con npm (existe `node_modules/.package-lock.json`, sin carpeta `.pnpm`); README y `package.json` documentan `npm ci`, `npm run …` (`README.md:53, 61`) | [Comprobado] |
| `pnpm-lock.yaml` (lockfileVersion '9.0') y `pnpm-workspace.yaml` | Presentes y versionados; el workspace solo declara `minimumReleaseAgeExclude` para `react@19.3.1` y `react-dom@19.3.1`. Ninguna documentación menciona pnpm. Se interpreta como residual de una prueba con pnpm | [Inferido] |
| Campo `engines` / `packageManager` | **No existen** en `package.json`; tampoco `.nvmrc` ni `.node-version` | [Comprobado] |
| Quién usó pnpm y por qué | PENDIENTE DE VALIDACIÓN (equipo de desarrollo) | PENDIENTE |

### A.3 Runtime Node.js y requisito real de versión

El proyecto **no declara** `engines`. El requisito real se deduce así:

| Fuente | Requisito | Evidencia |
|---|---|---|
| README | «Node 24+ (ejecuta los `.ts` de `scripts/` de forma nativa)» | `README.md:7, 49` |
| Ejecución nativa de `.ts` | `npm start` ejecuta `node scripts/server.ts` sin transpilar | `package.json:11`; `scripts/server.ts:7` |
| `import.meta.main` | Se usa para decidir si `server.ts` arranca; soporte en la serie 22: PENDIENTE DE VALIDACIÓN | `scripts/server.ts:201` [Inferido: versión mínima] |
| jsdom 30.1.2 (pruebas) | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | `package-lock.json`, entrada `node_modules/jsdom` |
| vitest 5.0.4 | `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` | `package-lock.json` |
| react-router 8.4.0 | `>=22.22.0` | `package-lock.json` |
| vite 8.3.4 y @vitejs/plugin-react 6.1.2 | `^20.19.0 \|\| >=22.12.0` | `package-lock.json` |
| @vercel/blob 2.8.2 | `>=20.0.0` | `package-lock.json` |
| Función de Vercel | runtime `nodejs22.x`, bundle con `target: 'node22'` | `scripts/vercel-output.mjs:27, 36` |

**Conclusión [Inferido]:** el mínimo que satisface todos los `engines` de las dependencias es **22.22.2 en la serie 22, 24.15 en la serie 24, o 26+**. El README dice «24+», que es insuficiente para las pruebas (jsdom) en 24.0 a 24.14. Además, `scripts/server.ts` usa ejecución nativa de `.ts` e `import.meta.main`; su soporte en la serie 22 está **PENDIENTE DE VALIDACIÓN** [Inferido]. **Recomendación única: Node 24 LTS >= 24.15 (o 26+).** Hay una **discrepancia documental**: README y servidor propio piden Node 24, pero la función de Vercel se empaqueta para Node 22 (`scripts/vercel-output.mjs:36`; el README indica «Node 24» para Vercel, `README.md:73`).

Versión usada en el equipo de levantamiento (local, no es producción): Node v26.12.1, npm 11.20.0, git 2.53.0 (comandos `node -v`, `npm -v`, `git --version`, 16/12/2026). **Versión de Node en el servidor de producción: PENDIENTE DE VALIDACIÓN** (administrador del servidor).

### A.4 Herramientas de build, calidad y desarrollo

| Herramienta | Versión resuelta | Uso | Evidencia |
|---|---|---|---|
| Vite | 8.3.4 | Bundler y servidor de desarrollo/vista previa; el BFF se monta como middleware | `package.json:7-10`, `vite.config.ts:24-36` |
| `tsc -b` (TypeScript) | 6.0.3 | Verificación de tipos (`noEmit`) como primer paso del build | `package.json:8, 12`, `tsconfig.json:14` |
| Vite SSR (`vite build --ssr src/entry-server.tsx --outDir dist-ssr`) | 8.3.4 | Genera el módulo que renderiza React en Node | `package.json:8` |
| `scripts/prerender.mjs` | — | Generación estática (SSG): páginas, `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt` | `scripts/prerender.mjs:29-247` |
| `scripts/vercel-output.mjs` | — | Solo con `VERCEL=1` o `--force`: arma `.vercel/output` (Build Output API v3) | `scripts/vercel-output.mjs:1-8` |
| ESLint (flat config) + typescript-eslint + eslint-plugin-react-hooks | 10.12.0 · 8.71.2 · 7.1.1 | Linter (`npm run lint`); ignora `dist`, `dist-ssr` y `plantilla.html` | `package.json:13`, `eslint.config.js` |
| Prettier | 3.9.10 | Formato (`singleQuote`, `printWidth 110`) | `.prettierrc`, `package.json:14` |
| Vitest + jsdom + Testing Library | 5.0.4 · 30.1.2 · react 16.3.3, jest-dom 7.0.1, user-event 14.6.8 | Pruebas (`npm test` = `vitest run`); configuración en `vite.config.ts:60-64` | `package.json:16` |
| `scripts/fetch-icons.mjs` (`npm run icons`) | — | Descarga la fuente Material Symbols (subconjunto) a `public/fonts` | `scripts/fetch-icons.mjs:4-18` |
| git | 2.53.0 (local) | Control de versiones; remoto `origin` https://github.com/JuanArenas2002/CRIS-USB.git; ramas `main`, `proyectos`, `feat/i18n`, `feat/productos`; sin etiquetas | `git remote -v`, `git branch -a` [Comprobado] |
| CI/CD | **No existe** (sin `.github/`, sin pipeline versionado) | — | [Comprobado] por ausencia en `git ls-files` |

Cadena completa de `npm run build` (`package.json:8`): `tsc -b && vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs && node scripts/vercel-output.mjs`. Consecuencia [Comprobado]: el build **requiere que Metri-K responda** y falla si no lo hace (`scripts/prerender.mjs:29`, `README.md:41`). Nota: `npm test` ejecuta `vitest run` sin opciones de pool; según la memoria del equipo, solo es estable con `--pool=vmThreads --maxWorkers=2` (ver [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md)).

### A.5 Ejecutables de producción y variables de configuración

El proceso de producción es `npm start` = `node scripts/server.ts` (`package.json:11`). Variables más relevantes (los valores **no** se documentan; la lista completa está en [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md)): `HOST` (por defecto 0.0.0.0) y `PORT` (8080) en `scripts/server.ts:204-205`; `CRIS_BASE_PATH`, `CRIS_STATIC_DIR` (`dist`), `CRIS_METRIK_URL`, `CRIS_COLLAB_URL`, `CRIS_ORCID_URL`, `CRIS_NEWS_API_URL`, `CRIS_ADMIN_TOKEN` (`scripts/server.ts:206-215`); rutas de almacenes `CRIS_*_DIR/_FILE` (`scripts/stores.ts:197-205`); `BLOB_*` y `CRIS_BLOB_ACCESS` (`scripts/stores.ts:206-208`); `VITE_SITE_URL` y `VITE_API_BASE_URL` (se fijan al compilar). `.env` está en `.gitignore`; no se abrió.

## B. Árbol de directorios relevante

Se omiten `node_modules/`, `dist/`, `dist-ssr/` y `.git/` (los dos primeros son salidas/instalaciones y figuran en `.gitignore`).

```text
CRIS-UNISIMON/
├── index.html                  Plantilla de entrada de Vite (marcadores <!--app-head--> y <!--app-html-->)
├── package.json / package-lock.json   Dependencias y scripts (npm es el gestor real)
├── pnpm-lock.yaml, pnpm-workspace.yaml  Residuales (ver A.2)
├── vite.config.ts              Vite + React + Tailwind; monta el BFF como middleware; proxy /news-api; bloque de pruebas
├── tsconfig.json               TypeScript estricto; alias @/* → src/*
├── eslint.config.js, .prettierrc, .prettierignore   Lint y formato
├── .env.example                Plantilla de variables (el .env real no se versiona)
├── README.md, ARCHITECTURE.md, FINAL_AUDIT_REPORT.md   Documentación existente (FINAL_AUDIT_REPORT está desactualizado)
├── plantilla*.html, plantillainicio/plantillagrupo/plantillacentro/plantillainv/platillaproyecto/proyectogeneral.html
│                               Maquetas legacy versionadas; ningún código las importa
├── docs/
│   ├── PORTAL_ADMIN.md         Documentación del portal administrativo de configuración de UI
│   └── inventario-tecnico/     Este inventario (capítulos 00 a 16 y diagrams/)
├── public/                     Estáticos copiados tal cual al build
│   ├── assets/                 brand/marcadores (SVG), home (hero y territorio), ids (logos ORCID, Scopus, CvLAC, Scholar), ods (17 SVG), logos
│   ├── fonts/                  3 woff2 locales (Red Hat Display y Material Symbols)
│   └── favicon.svg, favicon.png, apple-touch-icon.png
├── data/                       Almacenes en disco (por defecto); solo ui-config.json se versiona
│   └── ui-config.json          Configuración publicada del portal (se escribe también en tiempo de ejecución)
├── src/                        Aplicación React (ver tabla B.1)
├── scripts/                    Servidor Node, BFF, fuentes de datos, prerender y utilidades (ver tabla B.2)
└── .claude/                    Configuración del asistente de IA (no forma parte del producto)
```

### B.1 `src/` (aplicación)

| Ruta | Responsabilidad | Archivos significativos |
|---|---|---|
| `src/app/` | Composición: rutas, `QueryClient`, proveedores | `App.tsx` (rutas y `AppProviders`) |
| `src/entry-client.tsx` | Arranque en el navegador: hidrata el HTML prerenderizado y refresca datos | `entry-client.tsx` |
| `src/entry-server.tsx` | Renderiza rutas en Node para el prerender | `entry-server.tsx` |
| `src/domain/` | Entidades, reglas y funciones puras compartidas por navegador, BFF y prerender; puertos (interfaces de repositorio) | `authors/author.ts`, `authors/author-repository.ts`, `groups/group.ts`, `centers/center.ts`, `projects/project.ts`, `publications/publication.ts`, `relations/relations.ts`, `ods/ods.ts`, `orcid/orcid.ts`, `ui-config/{ui-config,catalog,options}.ts` |
| `src/application/` | Casos de uso como `queryOptions` de TanStack Query y reglas de publicación (`toPublic*`) | `authors/`, `centers/`, `groups/`, `projects/`, `publications/`, `relations/` (`*-queries.ts`) |
| `src/infrastructure/` | Adaptadores: cliente HTTP (`api-client.ts`, tiempo máximo 15 s, errores tipados), repositorios HTTP con validación Zod, noticias/IAM, ORCID, fotos, privacidad/consentimiento, ranking (lector propio de Excel `xlsx.ts`), configuración de UI | `http/api-client.ts`, `http/admin-session.ts`, `authors/`, `centers/`, `groups/`, `projects/`, `publications/`, `relations/`, `news/` (6 archivos), `orcid/`, `photos/`, `privacy/`, `ranking/`, `ui-config/` |
| `src/presentation/` | `pages/` (23 páginas más subcarpetas por página), `components/` (admin, authors, centers, charts, feedback, groups, home, layout, news, privacy, publications, relations, ui), `hooks/` (consultas y estado de vista) | `pages/*Page.tsx`, `pages/admin-portal/`, `pages/news-admin/`, `pages/admin-shell/AdminApp.tsx`, `components/ui/Configurable.tsx` |
| `src/shared/` | SEO, navegación, base path, contacto, utilidades de años | `base.ts`, `seo.ts`, `navigation.ts`, `contact.ts`, `years.ts` |
| `src/i18n/` | Internacionalización (es por defecto, en, pt) | `index.ts`, `locales/{es,en,pt}.ts` |
| `src/styles/` | Estilos globales (Tailwind) | `index.css` |
| `src/test-setup.ts`, `src/test-utils.tsx` | Soporte de pruebas (jest-dom, polyfills, render con proveedores) | — |

### B.2 `scripts/` (servidor, BFF y build)

| Ruta | Responsabilidad |
|---|---|
| `scripts/server.ts` (227 líneas) | Servidor de producción propio: estáticos con Brotli/gzip precomprimido, proxy `/news-api`, delegación de `/api/*` |
| `scripts/public-api.ts` (41 líneas) | Fachada `createPublicApi(opciones)` usada por servidor, Vite, Vercel y modo API independiente (`node scripts/public-api.ts`) |
| `scripts/vercel-api.ts` | Entrada de la función de Vercel (con token OIDC de Blob) |
| `scripts/api/router.ts`, `routes/*.ts` | Router por tabla de rutas y 12 módulos de rutas (`admin-session`, `center-access`, `centers`, `groups`, `images`, `investigators`, `orcid`, `projects`, `publications`, `ranking`, `relations`, `ui-config`) más `index.ts` |
| `scripts/api/context.ts`, `cache.ts`, `http.ts` | Contexto con accesores y caché de 10 min; caché con respaldo y salud de fuentes; utilidades HTTP (límites, paginación, errores, gzip) |
| `scripts/api/admin-auth.ts`, `portal-auth.ts` | Token de administración y cookie firmada; autorización del portal contra el IAM de noticias |
| `scripts/groups-source.ts`, `centers-source.ts`, `investigators-source.ts`, `projects-source.ts` | Lectura de Metri-K con **lista blanca** de campos públicos |
| `scripts/collaboration-source.ts`, `orcid-source.ts` | Lectura de la API de colaboración (ETL) y de ORCID |
| `scripts/stores.ts`, `photo-store.ts`, `ods-store.ts`, `blob-store.ts`, `center-password.ts` | Almacenes intercambiables (disco o Vercel Blob), normalizadores y hash scrypt de contraseñas de centro |
| `scripts/prerender.mjs` (247 líneas) | Generación estática del sitio |
| `scripts/vercel-output.mjs` (70 líneas) | Salida para Vercel (Build Output API v3) |
| `scripts/fetch-icons.mjs` | Descarga de la fuente de íconos |
| `scripts/__golden__/` | `public-api.golden.json` (131 KB; 323 peticiones) para la prueba de caracterización |
| `scripts/*.test.ts` | 13 archivos de prueba del BFF |

## C. Servidores y ambientes

### C.1 Tabla de ambientes

| Ambiente | Nombre del Servidor / Host | Ruta de Acceso / IP |
|---|---|---|
| Desarrollo | Equipo del desarrollador, `npm run dev` (Vite con el BFF como middleware) | `http://localhost:5173` (`README.md:31`) |
| Vista previa | Equipo del desarrollador, `npm run preview` (sirve `dist/` con la API) | `http://localhost:4173` (`README.md:34`) |
| Producción | `metrik.unisimon.edu.co`, detrás de `nginx/1.18.0 (Ubuntu)` [Comprobado en cabeceras, 16/12/2026]. Nombre del host interno: PENDIENTE DE VALIDACIÓN | `https://metrik.unisimon.edu.co/investigacion/` [Comprobado: 200]. IP y ruta en disco del servidor: PENDIENTE DE VALIDACIÓN |
| Pruebas en Vercel | Documentado como «B. Vercel (pruebas)» (`README.md:71-73`); el ejemplo de URL de prueba aparece en `.env.example:14`. Si está activo hoy: PENDIENTE DE VALIDACIÓN | URL real: PENDIENTE DE VALIDACIÓN |
| API independiente (modalidad C del README) | `node scripts/public-api.ts` detrás de nginx que sirve `dist/` | `127.0.0.1:8787` por defecto (`scripts/public-api.ts:31`; `README.md:75-90`). Uso real: PENDIENTE DE VALIDACIÓN |

Notas:
- Servidor propio por defecto: `0.0.0.0:8080` (`scripts/server.ts:204-205`); con nginx delante, el README recomienda `HOST=127.0.0.1` (`README.md:62`).
- El portal de producción vive bajo la subruta `/investigacion` mediante `CRIS_BASE_PATH` (`scripts/server.ts:135, 179-184`; `vite.config.ts:43`). **[Inferido]** a partir de las cabeceras: nginx hace proxy a un proceso Node (`npm start`) con `CRIS_BASE_PATH=/investigacion` (modalidad A del README), porque las cabeceras del HTML coinciden con `sendFile` (`scripts/server.ts:149-154`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Cache-Control: no-cache`) y con la precompresión Brotli; las respuestas de la API llevan `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60` (`scripts/api/http.ts:82-87`).
- Backend de noticias: `http://localhost:8005` por defecto (`scripts/api/context.ts:32`); en producción `/investigacion/news-api/` responde 404 `{"detail":"Not Found"}` (formato FastAPI), por lo que el proxy está activo [Comprobado]. Dónde corre ese backend: PENDIENTE DE VALIDACIÓN.

### C.2 Contenedores, máquinas virtuales y nube

| Elemento | Resultado | Evidencia |
|---|---|---|
| Docker / docker-compose | **No existe** Dockerfile ni compose en el repositorio | `git ls-files` [Comprobado] |
| `vercel.json` | **No existe**; la configuración de rutas de Vercel se genera en el build (`.vercel/output/config.json`) | `scripts/vercel-output.mjs:52-65` [Comprobado] |
| Máquina virtual / servidor físico de producción | Sistema operativo Ubuntu inferido de la cabecera `Server`; resto (virtualización, recursos, ubicación): PENDIENTE DE VALIDACIÓN | cabecera `nginx/1.18.0 (Ubuntu)` |
| Nube | Vercel (alternativa de pruebas) y Vercel Blob (almacén opcional). En producción comprobada no hay evidencia de nube propia | `README.md:71-73`, `scripts/stores.ts:126-186` |
| Vercel Blob | Si hay `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID` se usa Blob; si el entorno es Vercel sin Blob, las lecturas quedan vacías y las escrituras fallan | `scripts/stores.ts:126-186` |

### C.3 Servidores web y procesos de ejecución

| Componente | Función | Evidencia |
|---|---|---|
| nginx 1.18.0 (Ubuntu) | Proxy inverso y terminación HTTPS en producción; configuración real (`server`, `proxy_pass`, certificados, límites): PENDIENTE DE VALIDACIÓN | cabecera `Server` [Comprobado]; ejemplo en `README.md:64-69` |
| Proceso Node `scripts/server.ts` | Un solo proceso sirve el sitio prerenderizado, `/api`, `/news-api` y las rutas `/admin` y `/noticias`; sin clúster; caché en memoria por proceso | `scripts/server.ts:178-198`, `scripts/api/cache.ts:44` |
| Gestor de procesos (pm2, systemd u otro) | El README sugiere `npx pm2 start npm --name cris -- start` o systemd (`README.md:59`); **cuál se usa en producción: PENDIENTE DE VALIDACIÓN** | — |
| Servidor de Vite (`npm run dev`) | Desarrollo con recarga; monta el BFF y el proxy de noticias | `vite.config.ts:24-36, 46-53` |
| Tarea de reconstrucción periódica | El README recomienda reconstruir (p. ej. cada noche) para refrescar HTML y sitemap; si existe un cron o tarea programada: PENDIENTE DE VALIDACIÓN | `README.md:45` |

Escalabilidad [Comprobado]: la caché de datos y las métricas de fuentes viven en la memoria de cada proceso; el servidor no escala horizontalmente sin perder coherencia de caché (`scripts/api/cache.ts:14, 44`).

## D. Interfaces e integraciones (resumen)

El detalle de accesos, credenciales (solo mecanismo) y flujos está en [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md); el catálogo de endpoints en [09_catalogo_endpoints.md](09_catalogo_endpoints.md).

| Interfaz / integración | Dirección | Protocolo y autenticación | Evidencia |
|---|---|---|---|
| Metri-K (`CRIS_METRIK_URL`, `https://metrik.unisimon.edu.co/back/api`) | Salida (BFF y build) | HTTPS, JSON, sin credenciales visibles en el código; 14 GET y 2 escrituras (PATCH y DELETE del equipo de proyectos); tiempo máximo 20 s, sin reintentos | `scripts/groups-source.ts:129-138`, `scripts/projects-source.ts:104-130` |
| API de colaboración ETL (`CRIS_COLLAB_URL`, `…/etl`) | Salida | HTTPS GET, 30 s | `scripts/collaboration-source.ts:43-50` |
| ORCID público (`CRIS_ORCID_URL`) | Salida | HTTPS GET, 15 s | `scripts/orcid-source.ts:135-156` |
| Backend de noticias e IAM (`CRIS_NEWS_API_URL`) | Salida y proxy | Cookie de sesión del navegador reenviada; CSRF por doble envío en escrituras | `scripts/api/portal-auth.ts:43-100`, `scripts/server.ts:76-103` |
| Vercel Blob | Salida (opcional) | SDK `@vercel/blob`; token o OIDC | `scripts/blob-store.ts:12-88` |
| API pública `/api/*` (BFF) | Entrada (navegadores y robots) | HTTP/JSON; pública (lectura), token de administración (escritura), IAM (portal) | 66 endpoints en [09_catalogo_endpoints.md](09_catalogo_endpoints.md) |
| Archivos para buscadores | Salida pública | `robots.txt`, `sitemap.xml`, `llms.txt`, verificación de Google Search Console por archivo | `scripts/prerender.mjs:206-243` |
| Carga de Excel (ranking y publicaciones) | Entrada manual del administrador | El navegador interpreta el `.xlsx` y envía JSON al BFF; la cédula solo sirve para cruzar y no se guarda | `src/infrastructure/ranking/ranking-admin.ts`, `scripts/api/routes/ranking.ts:16-36` |

### D.1 Recursos requeridos para su ejecución

| Recurso | Requisito | Evidencia / estado |
|---|---|---|
| Runtime | Node.js 24.15+ o 26+ (ver A.3); npm | A.3 |
| Salida a Internet / red interna | Acceso HTTPS a Metri-K (`metrik.unisimon.edu.co`), a la API de colaboración y a `pub.orcid.org`; acceso al backend de noticias | `scripts/api/context.ts:28-32` |
| Para compilar | Metri-K disponible durante `npm run build`; `VITE_SITE_URL` definida (si no, el sitemap apunta a `localhost:5173`); `CRIS_BASE_PATH` fijada al compilar | `scripts/prerender.mjs:21-23`, `README.md:16-18` |
| Disco | Carpeta `dist/` (salida del build) y carpeta `data/` persistente y respaldada (fotos, logos, ranking, publicaciones ≈ 4,8 MB, contraseñas de centros). Tamaño total y política de respaldo: PENDIENTE DE VALIDACIÓN | `README.md:60`; `data/` no está en git salvo `ui-config.json` (`.gitignore`) |
| Memoria / CPU | No documentados; la caché de 10 min guarda en memoria las filas de Metri-K por grupo. Dimensionamiento real: PENDIENTE DE VALIDACIÓN | `scripts/api/context.ts:133-141` |
| Secretos | `CRIS_ADMIN_TOKEN` (obligatorio para administrar; sin él las rutas de admin responden 503) y, si se usa Vercel Blob, `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID`. Solo se documenta la ubicación (variables de entorno / `.env`), nunca el valor | `scripts/api/router.ts:50-53`, `.env.example` |
| Puertos | 8080 (servidor propio), 5173 (desarrollo), 4173 (vista previa), 8787 (API independiente), 8005 (backend de noticias por defecto) | secciones C.1 |
| Navegadores | HTML hidratable; la traducción automática de líneas solo funciona con la API Translator del navegador | `src/presentation/hooks/use-auto-translate.ts:4-9` (Translator API de Chrome/Edge 138+, comentario del archivo) |

### D.2 Herramientas, aplicaciones y sistemas utilizados

| Categoría | Herramienta / sistema | Uso |
|---|---|---|
| Sistema fuente de datos | **Metri-K** (sistema institucional externo) | Investigadores, grupos, centros, proyectos, líneas, ODS, resoluciones |
| Sistemas auxiliares | API de colaboración (ETL de Metri-K), ORCID, backend de noticias/IAM (FastAPI `modulo_noticias`) | Relacionamiento, perfiles ORCID, noticias, privacidad y permisos |
| Plataforma de nube | Vercel y Vercel Blob (alternativa de pruebas y almacén opcional) | Despliegue y almacenamiento |
| Repositorio | GitHub, repositorio `JuanArenas2002/CRIS-USB` (remoto `origin`) | Control de versiones y colaboración |
| Servidor | nginx 1.18.0 sobre Ubuntu, Node.js | Entrega en producción |
| Desarrollo | VS Code o IDE equivalente: PENDIENTE DE VALIDACIÓN; Vite, TypeScript, ESLint, Prettier, Vitest | Desarrollo y calidad |
| Herramientas de diseño | `Brandbook Unisimón Research.pdf` (en la raíz, sin versionar) y maquetas HTML legacy `plantilla*.html` | Identidad visual y origen de la migración (`README.md:3`) |
| Asistente de IA | Carpeta `.claude/` (agentes y skills de Claude Code) | Apoyo al desarrollo; no forma parte del producto |
| Herramientas de seguimiento (tickets, wiki, monitoreo, respaldos) | PENDIENTE DE VALIDACIÓN | — |

## E. Observaciones de este capítulo

1. No hay Dockerfile, CI ni `vercel.json`: el despliegue es manual (`git pull && npm ci && npm run build` y reinicio del proceso, `README.md:61`).
2. No hay logging de peticiones ni de errores (solo el aviso de arranque, `scripts/server.ts:219-224`); los errores 502 no se registran (`scripts/api/router.ts:101-102`).
3. Documentación existente con discrepancias: «Node 24+» frente a `nodejs22.x` de la función de Vercel; variables omitidas en la tabla del README (`CRIS_ORCID_URL`, `CRIS_COLLAB_URL`, `CRIS_NEWS_API_URL`, `CRIS_UI_CONFIG_FILE`, `CRIS_LOGOS_DIR`); `.env.example` no incluye `CRIS_PUBLICATIONS_FILE`.
