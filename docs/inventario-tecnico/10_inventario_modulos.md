# Anexo B. Inventario de módulos

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Este anexo lista cada módulo del repositorio con su responsabilidad, dependencias, entradas, salidas y estado. Para el diagrama de arquitectura véase [11_arquitectura_general.md](11_arquitectura_general.md); para endpoints, [09_catalogo_endpoints.md](09_catalogo_endpoints.md); para dependencias externas, [12_dependencias.md](12_dependencias.md).

Convenciones: un "módulo" es un archivo de `scripts/` con responsabilidad propia o una subcarpeta funcional de `src/`. Estados: Implementado · Parcial · Experimental · Sin uso (código muerto) · Pendiente. Las etiquetas **[Comprobado]** / **[Inferido]** / PENDIENTE DE VALIDACIÓN siguen la regla del índice. Las rutas son relativas a la raíz del repositorio. Salvo indicación, el estado **[Comprobado]** se basa en lectura del código y en que `tsc`, ESLint y Vitest pasan (véase [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md)); ningún módulo se ejecutó contra Metri-K en este levantamiento.

## 1. BFF y servidor (`scripts/`)

### 1.1 Núcleo de la API (`scripts/api/`)

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-01 Despachador de rutas | `scripts/api/` | Orden de despacho: sesión admin, `/api/portal/*`, rutas admin (token), rutas públicas GET/HEAD; 405/404; excepción → 502 sin log (`router.ts:101-102`) | M-02, M-05, M-06, M-07 | Petición HTTP `/api/*` | Respuesta JSON | Implementado | `scripts/api/router.ts` (105 l.) |
| M-02 Utilidades HTTP | `scripts/api/` | Lectura de cuerpo con límites (JSON 1 KB, ranking 1 MB, publicaciones 16 MB, ui-config 256 KB, fotos 1 MB), cabeceras `Cache-Control`, gzip >1 KB, errores `{detail}` | Node `http`, `zlib` | Petición/cuerpo | Respuesta con cabeceras | Implementado | `scripts/api/http.ts` (114 l.) |
| M-03 Caché y salud de fuentes | `scripts/api/` | Caché en memoria 10 min con respaldo "stale" y contadores de error por fuente (`sourceHealth`) | Ninguna | Clave + función de carga | Dato o error; estado de fuentes | Implementado | `scripts/api/cache.ts` (81 l.) |
| M-04 Contexto de la API | `scripts/api/` | Compone las fuentes, almacenes y cachés (perfiles ORCID tope 500, búsqueda ORCID tope 200, colaboración por año, `groupsOf`/`centersOf` sin tope) | M-03, M-20…M-25, M-26 | Opciones `createPublicApi` | Objeto `ctx` con consultas | Implementado | `scripts/api/context.ts` (265 l.) |
| M-05 Autenticación admin | `scripts/api/` | Token por cabecera `X-Admin-Token` o cookie `cris_admin` firmada HMAC-SHA256 (8 h), comparación en tiempo constante | `node:crypto` | Cabecera/cookie | Autorizado o 401/503 | Implementado | `scripts/api/admin-auth.ts` (39 l.) |
| M-06 Autenticación del portal | `scripts/api/` | Valida cookie IAM contra el backend de noticias (`/api/auth/me` y `/permissions`, 5 s), CSRF doble envío, permisos `portal.*` | Backend de noticias (externo) | Cookie, `X-CSRF-Token` | Usuario y permisos o 401/403/502 | Implementado | `scripts/api/portal-auth.ts` (100 l.) |

### 1.2 Rutas (`scripts/api/routes/`)

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-07 Registro de rutas | `scripts/api/routes/` | Agrupa `PUBLIC_ROUTES`, `ADMIN_ROUTES`, `PORTAL_ROUTES` y `SESSION_ROUTE` | M-08…M-19 | — | Tablas de rutas | Implementado | `scripts/api/routes/index.ts` |
| M-08 Sesión admin | `scripts/api/routes/` | GET comprueba, POST inicia (cookie 8 h), DELETE cierra | M-05 | `{token}` ≤1 KB | Cookie / `{ok}` | Implementado | `scripts/api/routes/admin-session.ts` |
| M-09 Acceso por contraseña de centro | `scripts/api/routes/` | Verifica `X-Center-Password` contra el hash del centro | M-30, M-26 | Cabeceras `X-Center-Id`, `X-Center-Password` | Permiso o 403 | Implementado | `scripts/api/routes/center-access.ts` |
| M-10 Rutas de centros | `scripts/api/routes/` | Listado, ficha, resoluciones PDF; admin: acceso, contraseña, web oficial | M-21, M-26, M-09 | Parámetros / JSON ≤1 KB | JSON, PDF | Implementado | `scripts/api/routes/centers.ts` |
| M-11 Rutas de grupos | `scripts/api/routes/` | Listado, ficha, integrantes, staffing, trayectoria | M-20, M-22 | id | JSON | Implementado | `scripts/api/routes/groups.ts` |
| M-12 Rutas de imágenes | `scripts/api/routes/` | Servir y escribir fotos de investigador, logos de centro, fotos de proyecto (WebP ≤1 MB, `?v=` inmutable) | M-28, M-26 | WebP crudo | `image/webp`, `{photoUrl}` | Implementado | `scripts/api/routes/images.ts` |
| M-13 Rutas de investigadores | `scripts/api/routes/` | Listado filtrado/paginado, estadísticas, destacados, perfil | M-22 | q, cat, group, center, tier, page, size | JSON | Implementado | `scripts/api/routes/investigators.ts` |
| M-14 Rutas ORCID | `scripts/api/routes/` | Búsqueda y perfil ORCID | M-25 | q, ORCID | JSON | Implementado | `scripts/api/routes/orcid.ts` |
| M-15 Rutas de proyectos | `scripts/api/routes/` | Listado y ficha; admin: equipo (con cédulas) con lectura/escritura en Metri-K | M-23, M-09 | id, JSON | JSON | Implementado | `scripts/api/routes/projects.ts` |
| M-16 Rutas de publicaciones | `scripts/api/routes/` | Consulta, por año, estadísticas; admin: carga masiva (≤16 MB) | M-22, M-29 | filtros / `{rows}` | JSON | Implementado | `scripts/api/routes/publications.ts` |
| M-17 Rutas de ranking | `scripts/api/routes/` | Carga de ranking general/Top12/Top60, visibilidad | M-22, M-29 | `{rows}` ≤1 MB | `{published,notFound,inactive,invalid}` | Implementado | `scripts/api/routes/ranking.ts` |
| M-18 Rutas de relacionamiento | `scripts/api/routes/` | Mapa por país y publicaciones por país | M-24 | year, ISO3 | JSON | Implementado (`/api/relations/by-year` sin consumidor en la UI) | `scripts/api/routes/relations.ts` |
| M-19 Rutas de configuración de UI y portal | `scripts/api/routes/` | `/api/ui-config` público y `/api/portal/*` (config, borrador, rollback, publicación, auditoría, fuentes) | M-06, M-26 | JSON ≤256 KB | JSON | Implementado | `scripts/api/routes/ui-config.ts` (201 l.) |

### 1.3 Fuentes de datos, almacenes y utilidades

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-20 Fuente de grupos | `scripts/` | Lee Metri-K (`/group`, `/lineGroup`, `/group/categories`, `/ods/group`), lista blanca de campos | Metri-K | URL base | Grupos públicos | Implementado | `scripts/groups-source.ts` (205 l.) |
| M-21 Fuente de centros | `scripts/` | Lee `/center`, líneas, ODS, resoluciones PDF; expone correo del centro y del director (intencional, b913907) | Metri-K | URL base | Centros públicos | Implementado | `scripts/centers-source.ts` (136 l.) |
| M-22 Fuente de investigadores | `scripts/` | Directorio, seleccionados, integrantes; cruza cédula→id con ranking y EID con publicaciones; filtra datos personales | Metri-K | URL base | Autores públicos | Implementado | `scripts/investigators-source.ts` (311 l.) |
| M-23 Fuente de proyectos | `scripts/` | Lee `/proyectos/seleccionados`; PATCH/DELETE de personal en Metri-K | Metri-K | URL base | Proyectos | Implementado | `scripts/projects-source.ts` (138 l.) |
| M-24 Fuente de colaboración | `scripts/` | Lee la API ETL de colaboración (timeout 30 s) | Metri-K ETL | URL ETL, año/país | Mapa y publicaciones por país | Implementado | `scripts/collaboration-source.ts` (124 l.) |
| M-25 Fuente ORCID | `scripts/` | Búsqueda y registro público de ORCID (timeout 15 s) | pub.orcid.org | q / ORCID | Perfil | Implementado | `scripts/orcid-source.ts` (171 l.) |
| M-26 Fábrica de almacenes | `scripts/` | Elige disco, Vercel Blob o "sin configurar" y crea todos los almacenes | M-27, M-28, M-29 | Opciones y variables `CRIS_*`/`BLOB_*` | `stores` | Implementado | `scripts/stores.ts` (209 l.) |
| M-27 Almacén Vercel Blob | `scripts/` | Lectura/escritura/listado en Blob con caché de versiones 30 s | `@vercel/blob` | Clave, contenido | Documentos/mapas | Implementado | `scripts/blob-store.ts` (159 l.) |
| M-28 Almacén de fotos WebP | `scripts/` | Valida RIFF/WEBP, guarda en disco con escritura atómica | `node:fs` | Buffer WebP | Archivo, versión | Implementado | `scripts/photo-store.ts` (100 l.) |
| M-29 Almacenes JSON (ODS-store) | `scripts/` | Mapas y documentos JSON (ranking, ocultos, sitios, publicaciones, ui-config) con normalización | `node:fs` | Objetos | JSON en disco | Implementado (el nombre alude a un uso antiguo; `data/ods.json` quedó huérfano) | `scripts/ods-store.ts` (150 l.) |
| M-30 Hash de contraseña de centro | `scripts/` | scrypt con sal de 16 bytes, comparación en tiempo constante, mínimo 8 caracteres | `node:crypto` | Contraseña | `sal:hash` | Implementado | `scripts/center-password.ts` (21 l.) |

### 1.4 Entradas de ejecución y build

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-31 Servidor de producción | `scripts/` | Sirve `dist/`, delega `/api/*`, proxy `/news-api/*`, precompresión Brotli/gzip, subruta | M-32, `dist/` | `.env`, variables, peticiones | Estáticos y API | Implementado (en producción [Inferido], véase 13) | `scripts/server.ts` (227 l.) |
| M-32 Fachada de la API | `scripts/` | `createPublicApi` y ejecución independiente (127.0.0.1:8787); la modalidad independiente NO pasa `collabUrl`, `orcidUrl` ni `newsApiUrl` | M-04, M-01 | Opciones | Handler HTTP | Parcial (modo standalone sin esas tres variables) | `scripts/public-api.ts` (41 l.) |
| M-33 Función Vercel | `scripts/` | Adaptador `(req,res)` de la API con token OIDC para Blob | M-32 | Variables de Vercel | Handler | Implementado (no verificado en Vercel real) | `scripts/vercel-api.ts` (23 l.) |
| M-34 Prerender SSG | `scripts/` | Genera HTML por ruta, `sitemap.xml`, `robots.txt`, `llms.txt`, verificación de Google; consulta Metri-K sin caché | `dist-ssr`, Metri-K, M-26 | Entorno `CRIS_*`/`VITE_*` | `dist/**/index.html` | Implementado | `scripts/prerender.mjs` (247 l.) |
| M-35 Salida Vercel | `scripts/` | Empaqueta `.vercel/output` (solo con `VERCEL` o `--force`) | `esbuild` vía Vite SSR | `dist/` | `.vercel/output` | Implementado (no verificado en Vercel real) | `scripts/vercel-output.mjs` (70 l.) |
| M-36 Descarga de iconos | `scripts/` | Descarga la fuente Material Symbols a `public/fonts/` | Google Fonts | URL en `index.html` | `.woff2` | Implementado | `scripts/fetch-icons.mjs` (19 l.) |
| M-37 Configuración de Vite | raíz | Plugins React/Tailwind, API embebida en desarrollo, proxy `/news-api`, subruta, bloque `test` | Vite, M-32 | `.env` | Bundles | Implementado | `vite.config.ts` |

## 2. Frontend (`src/`)

### 2.1 Dominio, aplicación e infraestructura

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-38 Dominio: investigadores | `src/domain/authors/` | Entidad `Author`, perfil, puerto `AuthorRepository`, categorías | M-39, M-46 | — | Tipos y funciones puras | Implementado | `author.ts`, `author-repository.ts` |
| M-39 Dominio: centros | `src/domain/centers/` | Entidad `Center`/`CenterDetail`, puerto | M-45 | — | Tipos | Implementado | `center.ts` |
| M-40 Dominio: grupos | `src/domain/groups/` | `Group`, `GroupDetail`, categorías, tipo institucional/interinstitucional | M-38, M-45 | — | Tipos | Implementado (interinstitucionales sin ficha) | `group.ts` |
| M-41 Dominio: ODS | `src/domain/ods/` | Catálogo de 17 ODS | Ninguna | id 1–17 | Nombre/color | Implementado | `ods.ts` |
| M-42 Dominio: ORCID | `src/domain/orcid/` | Tipos de perfil ORCID | Ninguna | — | Tipos | Implementado | `orcid.ts` |
| M-43 Dominio: proyectos | `src/domain/projects/` | `Project`, equipo, galería; vínculo con centros/grupos por NOMBRE | M-45 | — | Tipos | Implementado | `project.ts` |
| M-44 Dominio: publicaciones | `src/domain/publications/` | `StoredPublication`, estadísticas, años | Ninguna | — | Tipos | Implementado | `publication.ts` |
| M-45 Dominio: relacionamiento | `src/domain/relations/` | Colaboración por país | Ninguna | — | Tipos | Implementado | `relations.ts` |
| M-46 Dominio: configuración de UI | `src/domain/ui-config/` | Catálogo de 71 componentes, opciones configurables, documento (borrador/publicado/historial/auditoría), `resolveComponent` | Ninguna | JSON | Configuración resuelta | Implementado | `catalog.ts`, `options.ts`, `ui-config.ts` |
| M-47 Aplicación: investigadores | `src/application/authors/` | Fábrica `queryOptions` TanStack; regla de perfil público | M-38, M-53 | Repositorio inyectado | Consultas | Implementado | `author-queries.ts` |
| M-48 Aplicación: centros | `src/application/centers/` | Consultas y regla de centro público | M-39 | Repositorio | Consultas | Implementado | `center-queries.ts` |
| M-49 Aplicación: grupos | `src/application/groups/` | Consultas de grupos, miembros, staffing, trayectoria | M-40 | Repositorio | Consultas | Implementado | `group-queries.ts` |
| M-50 Aplicación: proyectos | `src/application/projects/` | Consultas de proyectos | M-43 | Repositorio | Consultas | Implementado | `project-queries.ts` |
| M-51 Aplicación: publicaciones | `src/application/publications/` | Consultas de publicaciones y estadísticas | M-44 | Repositorio | Consultas | Implementado | `publication-queries.ts` |
| M-52 Aplicación: relacionamiento | `src/application/relations/` | Consultas por país/año | M-45 | Repositorio | Consultas | Implementado | `relation-queries.ts` |
| M-53 Infra: repositorio de investigadores | `src/infrastructure/authors/` | Adaptador HTTP con validación Zod | M-65 | `ApiGet` | `Author` | Implementado | `http-author-repository.ts` |
| M-54 Infra: repositorio de centros | `src/infrastructure/centers/` | Adaptador HTTP con Zod | M-65 | `ApiGet` | `Center` | Implementado | `http-center-repository.ts` |
| M-55 Infra: repositorio de grupos | `src/infrastructure/groups/` | Adaptador HTTP con Zod | M-65 | `ApiGet` | `Group` | Implementado | `http-group-repository.ts` |
| M-56 Infra: repositorio de proyectos | `src/infrastructure/projects/` | Adaptador HTTP con Zod | M-65 | `ApiGet` | `Project` | Implementado | `http-project-repository.ts` |
| M-57 Infra: publicaciones y carga Excel | `src/infrastructure/publications/` | Repositorio HTTP; lectura del Excel de publicaciones (hoja `Ranking`) y envío al BFF | M-60 | Archivo XLSX | `{rows}` | Implementado | `http-publication-repository.ts`, `publication-admin.ts` |
| M-58 Infra: relacionamiento | `src/infrastructure/relations/` | Adaptador HTTP con Zod | M-65 | `ApiGet` | Colaboración | Implementado | `http-relations-repository.ts` |
| M-59 Infra: ORCID | `src/infrastructure/orcid/` | Cliente ORCID vía BFF | M-65 | ORCID/consulta | Perfil | Implementado | `orcid-client.ts` |
| M-60 Infra: ranking y lector XLSX | `src/infrastructure/ranking/` | Lector propio de XLSX (ZIP + `DecompressionStream`) y carga de ranking (hoja `Ranking_Completo`) | Navegador | Archivo XLSX | `{rows}` | Implementado (sin fórmulas ni fechas) | `ranking-admin.ts`, `xlsx.ts` |
| M-61 Infra: fotos y proyectos (admin) | `src/infrastructure/photos/` | Conversión a WebP cuadrado, subida de fotos, logos, equipo de proyecto | M-65 | Imagen | PUT/DELETE | Implementado | `photo-admin.ts` |
| M-62 Infra: noticias e IAM | `src/infrastructure/news/` | Cliente del backend de noticias: cookies, CSRF, noticias, IAM, analítica, `sendBeacon` de lecturas | Backend de noticias (externo) | Formularios | JSON | Implementado | `news-http.ts`, `news-api.ts`, `news-auth.ts`, `iam-admin-api.ts`, `analytics-api.ts`, `news-reading.ts` |
| M-63 Infra: privacidad y consentimiento | `src/infrastructure/privacy/` | Políticas, categorías de cookies, consentimiento (`useSyncExternalStore`) | Backend de noticias | — | Estado de consentimiento | Implementado | `consent.ts`, `privacy-api.ts` |
| M-64 Infra: configuración de UI | `src/infrastructure/ui-config/` | Cliente del portal, esquemas de endpoints, árbol de esquema | M-65 | JSON | Documento | Implementado | `ui-config-api.ts`, `endpoint-schemas.ts`, `schema-tree.ts` |
| M-65 Infra: cliente HTTP y sesión admin | `src/infrastructure/http/` | `createApiClient` (timeout 15 s), `ApiError`, sesión admin por cookie | `fetch` | Rutas | JSON validado | Implementado | `api-client.ts`, `admin-session.ts` |

### 2.2 Páginas públicas

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-66 Página de inicio | `src/presentation/pages/` | Portada con indicadores, destacados, recientes, módulos | M-47…M-52, M-92 | `?q`, `?cat` (redirige) | HTML prerenderizado | Implementado | `HomePage.tsx` |
| M-67 Directorio y perfil de investigador | `src/presentation/pages/`, `author/` | Listado filtrable (carga todos) y perfil con producción | M-47 | filtros, slug | HTML | Implementado | `DirectoryPage.tsx`, `AuthorPage.tsx`, `author/` |
| M-68 Grupos y ficha de grupo | `src/presentation/pages/`, `group/` | Listado, trayectoria y ficha (N+1 de producción por integrante) | M-49 | filtros, slug | HTML | Implementado | `GroupsPage.tsx`, `GroupPage.tsx`, `group/` |
| M-69 Centros y ficha de centro | `src/presentation/pages/`, `center/` | Listado, ficha, resoluciones PDF | M-48 | filtros, slug | HTML | Implementado | `CentersPage.tsx`, `CenterPage.tsx`, `center/` |
| M-70 Proyectos y ficha | `src/presentation/pages/`, `project/` | Listado y ficha | M-50 | slug | HTML | Implementado | `ProjectsPage.tsx`, `ProjectPage.tsx`, `project/` |
| M-71 Productos | `src/presentation/pages/`, `products/` | Ranking de publicaciones Scopus con filtros y gráfico | M-51 | filtros | HTML | Implementado | `ProductsPage.tsx`, `products/` |
| M-72 Relacionamiento | `src/presentation/pages/` | Mapa de calor por país (d3-geo) | M-52 | year, pais | HTML (prerender sin datos) | Implementado | `RelationsPage.tsx` |
| M-73 Noticias (público) | `src/presentation/pages/` | Listado y artículo de noticias, solo SPA (lazy) | M-62 | category, slug | Vista | Implementado | `NewsHomePage.tsx`, `NewsPage.tsx` |
| M-74 Privacidad | `src/presentation/pages/` | Centro de privacidad y cookies | M-63 | — | Vista | Implementado | `PrivacyPage.tsx` |
| M-75 Página 404 | `src/presentation/pages/` | `noindex`; se prerenderiza a `404.html` | — | — | HTML | Implementado | `NotFoundPage.tsx` |
| M-76 Página "En construcción" | `src/presentation/pages/` | Plantilla para ítems de navegación `ready:false`; hoy ninguna ruta la usa | `shared/navigation.ts` | — | Vista | Sin uso | `ComingSoonPage.tsx` |

### 2.3 Páginas de administración

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-77 Admin de fotos de investigadores | `src/presentation/pages/` | Subir/quitar fotos (token) | M-61 | Imagen | PUT/DELETE | Implementado | `AdminPhotosPage.tsx` |
| M-78 Admin de centros | `src/presentation/pages/` | Logo, página oficial y contraseña de centro | M-61 | Imagen, URL, contraseña | PUT/DELETE | Implementado | `AdminCentersPage.tsx` |
| M-79 Admin de proyectos | `src/presentation/pages/` | Fotos y equipo (token + contraseña de centro) | M-61 | Imágenes, equipo | PUT/PATCH/DELETE | Implementado | `AdminProjectPhotosPage.tsx` (628 l.) |
| M-80 Admin de ranking | `src/presentation/pages/` | Carga de ranking general/Top12/Top60 y visibilidad | M-60 | XLSX | `{published,…}` | Implementado | `AdminRankingPage.tsx` |
| M-81 Admin de producción | `src/presentation/pages/` | Carga de publicaciones Scopus | M-57 | XLSX | `{published,…}` | Implementado | `AdminPublicationsPage.tsx` |
| M-82 Portal administrativo de UI | `src/presentation/pages/`, `admin-portal/` | Resumen, fuentes, estructuras, componentes, contenido, publicación, auditoría | M-64, M-46 | Edición | Borrador/publicación | Implementado | `AdminPortalPage.tsx`, `admin-portal/` |
| M-83 Admin de noticias e IAM | `src/presentation/pages/`, `news-admin/` | Redacción, publicación, usuarios, roles, permisos, analítica (el backend es externo) | M-62 | Formularios | Llamadas a `/news-api` | Implementado (panel no revisado en detalle) | `AdminNewsPage.tsx`, `news-admin/` |
| M-84 Carcasa de administración | `src/presentation/pages/admin-shell/` | Estructura común y `noindex` de las vistas admin | M-65 | — | Layout | Implementado | `AdminApp.tsx` |

### 2.4 Componentes, hooks, transversales

| Componente | Ubicación | Responsabilidad | Dependencias | Entradas | Salidas | Estado | Archivos principales |
|---|---|---|---|---|---|---|---|
| M-85 Componentes: admin | `src/presentation/components/admin/` | Token, diálogos, editor rico (Tiptap), contraseña | `@tiptap/*` | props | UI | Implementado | `AdminToken.tsx`, `RichTextEditor.tsx`, `ConfirmDialog.tsx` |
| M-86 Componentes: investigadores | `src/presentation/components/authors/` | Tarjetas, tabla, filtros, índice USB | M-38 | props | UI | Implementado | `AuthorCard.tsx`, `AuthorTable.tsx`, `usb-index.ts` |
| M-87 Componentes: centros | `src/presentation/components/centers/` | Tarjeta de centro | M-39 | props | UI | Implementado | `CenterCard.tsx` |
| M-88 Componentes: gráficos | `src/presentation/components/charts/` | Gráfico de tendencia | — | serie | SVG | Implementado | `TrendChart.tsx` |
| M-89 Componentes: retroalimentación | `src/presentation/components/feedback/` | `ErrorState`, `EmptyState` | — | `ApiError` | UI | Implementado | `Feedback.tsx` |
| M-90 Componentes: grupos | `src/presentation/components/groups/` | Tarjetas, línea de categorías, talento por grupo, ODS | M-40 | props | UI | Implementado | `GroupCard.tsx`, `CategoryTimeline.tsx`, `TalentByGroup.tsx` |
| M-91 Componentes: inicio | `src/presentation/components/home/` | Hero, indicadores, destacados; `NewsSpotlight` y `ProjectSpotlight` no se montan | M-46 | props | UI | Parcial (2 de 9 archivos sin uso, `catalog.ts:1779`) | `HomeHero.tsx`, `ResearchIndicators.tsx`, `NewsSpotlight.tsx`, `ProjectSpotlight.tsx` |
| M-92 Componentes: layout | `src/presentation/components/layout/` | Cabecera configurable, pie, selector de idioma, contacto | M-46, M-99 | config | UI | Implementado | `RootLayout.tsx`, `SiteHeader.tsx`, `SiteFooter.tsx` |
| M-93 Componentes: noticias | `src/presentation/components/news/` | Cabecera, medios, compartir | M-62 | props | UI | Implementado | `NewsHeader.tsx`, `NewsMedia.tsx`, `NewsShare.tsx` |
| M-94 Componentes: privacidad | `src/presentation/components/privacy/` | Centro de privacidad | M-63 | props | UI | Implementado | `PrivacyCenter.tsx` |
| M-95 Componentes: publicaciones | `src/presentation/components/publications/` | Gráfico por año | M-44 | serie | UI | Implementado | `PublicationsByYear.tsx` |
| M-96 Componentes: relacionamiento | `src/presentation/components/relations/` | Mapa de calor y banderas | d3-geo, world-atlas | datos | SVG | Implementado | `WorldHeatmap.tsx`, `Flag.tsx` |
| M-97 Componentes: UI genérica | `src/presentation/components/ui/` | `Configurable`, iconos, paginación, carrusel, traducción automática | M-46 | props | UI | Implementado | `Configurable.tsx`, `Icon.tsx`, `AutoTranslate.tsx` |
| M-98 Hooks | `src/presentation/hooks/` | Hooks por dominio, configuración de UI, SEO, sesión de noticias; `use-auto-translate` depende de la Translator API del navegador; `useFeaturedAuthors` y `useInstitutionByYear` sin llamadas | Capa de aplicación | — | Estado | Implementado (con 2 hooks sin uso y 1 Experimental) | `use-authors.ts`, `use-ui-config.ts`, `use-document-metadata.ts`, `use-auto-translate.ts` |
| M-99 Internacionalización | `src/i18n/` | i18next es/en/pt, detección por `localStorage` y navegador, reemplazo de textos desde configuración | `i18next` | Idioma | Textos | Implementado | `index.ts`, `locales/` |
| M-100 Compartido | `src/shared/` | Subruta, SEO (`headTags`), navegación, contacto, años | — | — | Utilidades | Implementado | `base.ts`, `seo.ts`, `navigation.ts`, `contact.ts`, `years.ts` |
| M-101 Aplicación (composición) | `src/app/` | Rutas, proveedores, `QueryClient` (staleTime 10 min) | react-router | URL | Árbol React | Implementado | `App.tsx` |
| M-102 Entrada de cliente | `src/` | Hidratación solo si la URL coincide con el prerender y el idioma es español; invalidación en idle | M-101 | HTML estático | SPA | Implementado | `entry-client.tsx` |
| M-103 Entrada de servidor (SSR) | `src/` | Renderizado a cadena para el prerender; no aplica la configuración de UI | M-101 | URL, datos | HTML | Implementado | `entry-server.tsx` |
| M-104 Estilos | `src/styles/` | Tailwind v4 y tokens de marca | Tailwind | — | CSS | Implementado | `index.css` |
| M-105 Utilidades de prueba | `src/` | Configuración global y render con proveedores | Vitest, Testing Library | — | Entorno de prueba | Implementado | `test-setup.ts`, `test-utils.tsx` |

## 3. Elementos no ejecutables del repositorio (referencia)

| Elemento | Ubicación | Estado | Nota |
|---|---|---|---|
| Maquetas HTML heredadas | raíz: `plantilla.html`, `plantillainicio.html`, `plantillagrupo.html`, `plantillacentro.html`, `plantillainv.html`, `platillaproyecto.html`, `proyectogeneral.html` | Sin uso (código muerto) | No las importa ningún código; solo `eslint.config.js:7`, `.prettierignore` y `README.md:3` las mencionan. |
| Golden de caracterización | `scripts/__golden__/public-api.golden.json` | Implementado | Fixture de pruebas (323 peticiones). |
| Dato huérfano | `data/ods.json` | Sin uso | Sin referencias en el código (hallazgo 01 §3; PENDIENTE DE VALIDACIÓN si se debe borrar). |
| `pnpm-lock.yaml`, `pnpm-workspace.yaml` | raíz | Sin uso [Inferido] | `node_modules` se instaló con npm y la documentación usa npm. |

## 4. Totales

- **Módulos inventariados: 105** (M-01 … M-105): 37 en el BFF, el servidor y el build (M-01 … M-37) y 68 en el frontend (M-38 … M-105).
- **Servicios / procesos en ejecución: 2** propios (servidor Node `scripts/server.ts` y, opcionalmente, la API independiente `scripts/public-api.ts`) más la función de Vercel (`scripts/vercel-api.ts`) si se usa esa modalidad. Servicios externos de los que depende: Metri-K (API de datos y ETL de colaboración), backend de noticias/IAM (FastAPI, fuera del repositorio), ORCID público y Vercel Blob (opcional).
- Por estado: Implementado 102 · Parcial 2 (M-32, M-91) · Sin uso 1 (M-76; más 4 elementos no ejecutables de la sección 3) · Experimental 0 como módulo completo (`use-auto-translate`, dentro de M-98, es experimental porque depende de la Translator API del navegador) · Pendiente 0. Los módulos con matices (M-18, M-98) se cuentan como Implementado.
- Número de pruebas por módulo: véase [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md).
