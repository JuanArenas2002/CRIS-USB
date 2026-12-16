# Capítulo II. Identificación y parámetros de productos y servicios

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

> Convenciones: **[Comprobado]** / **[Inferido]** / **PENDIENTE DE VALIDACIÓN**. Estados de funcionalidad: Implementado · Parcial · Experimental · Sin uso · Pendiente. Rutas `ruta:línea` relativas a la raíz del repositorio. Los procedimientos paso a paso están en [03_componentes_operativos.md](03_componentes_operativos.md); los endpoints, en [09_catalogo_endpoints.md](09_catalogo_endpoints.md).

## 0. Resumen y criterios

| ID | Producto / servicio | Modalidad de ejecución | Estado |
|---|---|---|---|
| PS-01 | Portal público Unisimón Research (SSG + SPA) | Por petición (HTML estático) + refresco en el navegador | Implementado |
| PS-02 | BFF / API pública `/api` y servidor Node | Por petición, proceso continuo | Implementado |
| PS-03 | Compilación y prerender (`npm run build`) | Por build (manual) | Implementado |
| PS-04 | Administración de contenidos con token | A demanda | Implementado |
| PS-05 | Carga de rankings desde Excel | A demanda | Implementado |
| PS-06 | Carga del ranking de publicaciones Scopus desde Excel | A demanda | Implementado |
| PS-07 | Portal administrativo de configuración de UI | A demanda | Implementado |
| PS-08 | Integración con módulo de noticias e IAM | Por petición | Parcial (backend externo) |
| PS-09 | Mapa de relacionamiento internacional | Por petición | Implementado |
| PS-10 | Integración ORCID | Por petición | Parcial (consumo en la UI por confirmar) |

Criterios de la ficha:

- **Frecuencia recomendada** vs **comprobada**: el repositorio no contiene planificadores (cron, colas, workers). Toda ejecución es a demanda, por petición o por build **[Comprobado]**: la única repetición temporal es la expiración de caché por TTL (`scripts/api/cache.ts:1`). La frecuencia "recomendada" es un criterio del levantamiento, no una regla del código **[Inferido]**.
- **Tiempo de ejecución**: solo se citan tiempos con evidencia (timeouts, TTL, límites configurados). Duraciones medidas: PENDIENTE DE VALIDACIÓN (no se ejecutó ningún build ni prueba de carga).
- Cifras de producción del 16/12/2026: 8 centros, 47 grupos, 61 investigadores publicados, 114 URLs en el sitemap **[Comprobado]** (cambian con Metri-K).

---

## 1. PS-01 Portal público Unisimón Research (SSG + SPA)

| Campo | Contenido |
|---|---|
| Nombre | Portal público Unisimón Research, publicado en `https://metrik.unisimon.edu.co/investigacion/` |
| Propósito | Difundir la producción investigadora de la Universidad Simón Bolívar: investigadores, grupos, centros, proyectos y productos, con buen posicionamiento SEO |
| Funcionalidades principales | Inicio con indicadores y destacados (`src/app/App.tsx:163`); directorio y perfil de investigadores (`:164-165`); grupos y fichas (`:166-167`); centros y fichas (`:168-169`); proyectos y fichas (`:170-171`); productos con filtros y ranking (`:172`); relacionamiento con mapa (`:173`); noticias y privacidad cargadas solo en el navegador (`:174-176`); página 404 con `noindex` (`:186`). Idiomas es (defecto), en y pt (`src/i18n/index.ts:9-16`). SEO: metaetiquetas, canonical, JSON-LD, sitemap, robots, llms.txt (`src/shared/seo.ts:30-62`, `scripts/prerender.mjs:207-230`). Hidratación del HTML y refresco en segundo plano (`src/entry-client.tsx:44-54,78`) |
| Usuarios / actores | Visitantes anónimos (público general, investigadores, evaluadores); rastreadores de buscadores y de IA (robots.txt y llms.txt) |
| Frecuencia de ejecución | **Comprobada:** por petición (cada visita descarga HTML estático y luego refresca datos vía `/api`). **Recomendada:** disponibilidad continua; regenerar el HTML (PS-03) cuando cambien datos maestros relevantes **[Inferido]**, porque el HTML solo se actualiza con un build |
| Dependencias funcionales | PS-02 (API `/api` para el refresco y las vistas no prerenderizadas); PS-03 (genera el HTML); Metri-K; backend de noticias (`/noticias`, `/privacidad`); nginx |
| Entradas | URL solicitada y parámetros (`q`, `cat`, `grupo`, `centro`, `page`, `year`, `pais`: `src/shared/navigation.ts:25` y las páginas); respuestas JSON de `/api` |
| Salidas | HTML, JS, CSS y fuentes estáticos con compresión Brotli/gzip (`scripts/server.ts:145-176`); JSON-LD y metadatos; sitemap.xml (114 URLs en producción) |
| Estado de implementación | **Implementado**. Parciales: relacionamiento se prerenderiza sin datos (`src/entry-server.tsx:98-103`); el HTML prerenderizado ignora la configuración de UI hasta hidratar (`src/presentation/hooks/use-ui-config.ts:14`); los grupos interinstitucionales se listan sin ficha (`src/domain/groups/group.ts:37-41`). Componentes **Sin uso**: `NewsSpotlight.tsx`, `ProjectSpotlight.tsx` y `ComingSoonPage` (ver [10_inventario_modulos.md](10_inventario_modulos.md)) |
| Tiempo de ejecución | PENDIENTE DE VALIDACIÓN (sin mediciones de rendimiento). Evidencia parcial: el refresco se difiere a `requestIdleCallback` con `timeout: 4000` (`src/entry-client.tsx:53`) y las consultas del cliente caducan a los 10 min (`src/app/App.tsx:92-93`) |

## 2. PS-02 BFF / API pública `/api` y servidor Node

| Campo | Contenido |
|---|---|
| Nombre | BFF (backend for frontend) y servidor `scripts/server.ts` |
| Propósito | Única puerta de acceso a Metri-K: proyecta a campos públicos los datos maestros, los cachea, sirve los estáticos y expone las rutas administrativas |
| Funcionalidades principales | 26 endpoints públicos GET/HEAD, 3 de sesión admin, 14 definiciones de ruta de administración (30 endpoints método×ruta, con token) y 7 del portal (sesión IAM + CSRF) (`scripts/api/router.ts:76-92`); caché en memoria de 10 min con respaldo de la última copia buena (`scripts/api/cache.ts:1,45-61`); `Cache-Control` en JSON (`scripts/api/http.ts:82-87`); gzip propio si el cuerpo supera 1 KB (`scripts/api/http.ts:90-93`); servidor de estáticos con Brotli/gzip precomprimido (`scripts/server.ts:128-143,145-176`); proxy `/news-api/*` (`scripts/server.ts:76-103`); subruta `CRIS_BASE_PATH` (`scripts/server.ts:179-184`). Conteos (66 endpoints internos método×ruta en 48 definiciones de ruta): **[Comprobado]**, ver [09_catalogo_endpoints.md](09_catalogo_endpoints.md) |
| Usuarios / actores | Navegador del portal; administradores (token); directores de centro (contraseña de centro); editores del portal (sesión IAM); proceso de build (reutiliza las fuentes de datos); nginx como proxy |
| Frecuencia de ejecución | **Comprobada:** por petición, proceso continuo (`npm start`: `package.json:11`). **Recomendada:** servicio permanente supervisado por un gestor de procesos (pm2/systemd, sugeridos en `README.md:59`) **[Inferido]**; el gestor real es PENDIENTE DE VALIDACIÓN |
| Dependencias funcionales | Metri-K (`/back/api`) y colaboración (`/etl`); ORCID; backend de noticias/IAM; almacenes en `data/` o Vercel Blob; `dist/` generado por PS-03 (el servidor no arranca sin `dist/index.html`: `scripts/server.ts:137-138`) |
| Entradas | Peticiones HTTP; variables `CRIS_*`, `HOST`, `PORT` y archivo `.env` (`scripts/server.ts:61-70,202-212`); datos de Metri-K |
| Salidas | JSON (`{detail}` en errores); imágenes WebP; PDF de resoluciones; estáticos |
| Estado de implementación | **Implementado**. Limitaciones: sin log de errores (`scripts/api/router.ts:101-102`), sin limitación de tasa, sin CORS ni cabeceras de seguridad en la API (`scripts/api/http.ts:76-97`); `scripts/public-api.ts` (fachada independiente) no propaga `CRIS_COLLAB_URL`, `CRIS_ORCID_URL` ni `CRIS_NEWS_API_URL` (`scripts/public-api.ts:34-38`) |
| Tiempo de ejecución | Evidencia (límites, no mediciones): timeout de 20 s por llamada a Metri-K (`scripts/groups-source.ts:129-134`), 30 s a colaboración (`scripts/collaboration-source.ts:43-50`), 15 s a ORCID (`scripts/orcid-source.ts:137,156`), 5 s en la verificación de sesión del portal (`scripts/api/portal-auth.ts:15`); TTL de caché 10 min (`scripts/api/cache.ts:1`). Latencia real: PENDIENTE DE VALIDACIÓN |

## 3. PS-03 Compilación y prerender (`npm run build`)

| Campo | Contenido |
|---|---|
| Nombre | Proceso de compilación y generación estática |
| Propósito | Producir `dist/` (SPA + HTML por página + sitemap, robots, llms.txt) y, en Vercel, `.vercel/output` |
| Funcionalidades principales | `tsc -b && vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs && node scripts/vercel-output.mjs` (`package.json:8`); lectura de Metri-K sin caché (`scripts/prerender.mjs:38-100`); render de cada ruta pública (`:115-203`); sitemap, robots y llms.txt (`:207-230`); verificación de Google opcional (`:232-243`); salida Vercel solo con `VERCEL` o `--force` (`scripts/vercel-output.mjs:8`) |
| Usuarios / actores | Desarrollador u operador que despliega; Vercel si se usa |
| Frecuencia de ejecución | **Comprobada:** por build, manual (no existe CI ni tarea programada: sin `.github`, sin `vercel.json`). **Recomendada:** tras cambios de código y periódicamente para refrescar el HTML con los datos de Metri-K **[Inferido]**; la periodicidad deseada: PENDIENTE DE VALIDACIÓN |
| Dependencias funcionales | Metri-K disponible (si falla, el build falla: `scripts/prerender.mjs:29`); almacenes de fotos/logos/ranking (`:31-36`); variables `VITE_SITE_URL`, `CRIS_METRIK_URL`, `CRIS_GOOGLE_VERIFICATION`; Node y dependencias |
| Entradas | Código fuente; datos de Metri-K; `data/` (fotos, logos, ranking); variables de entorno |
| Salidas | `dist/`, `dist-ssr/` y, con Vercel, `.vercel/output` (función `nodejs22.x`, `maxDuration: 60`: `scripts/vercel-output.mjs:36-41`) |
| Estado de implementación | **Implementado**. Riesgo: sin `VITE_SITE_URL` el sitemap apunta a `http://localhost:5173` (`scripts/prerender.mjs:23`) |
| Tiempo de ejecución | PENDIENTE DE VALIDACIÓN (no se ejecutó el build). Evidencia: `maxDuration: 60` s para la función de Vercel y un comentario que cifra la primera consulta en frío en "~100 llamadas, en paralelo" a Metri-K (`scripts/vercel-output.mjs:40-41`) |

## 4. PS-04 Administración de contenidos con token

| Campo | Contenido |
|---|---|
| Nombre | Administración de fotos, logos, páginas web, contraseñas de centros, fotos y equipo de proyectos |
| Propósito | Completar con imágenes y datos locales lo que Metri-K aún no almacena ("temporal, hasta que Metri-K los tenga": `README.md:92`) |
| Funcionalidades principales | `/admin/fotos` (foto de investigador), `/admin/centros` (logo, web, contraseña de centro), `/admin/proyectos/fotos` (foto principal, galería de hasta 12 y equipo del proyecto) (`src/app/App.tsx:178-180`); conversión a WebP en el navegador (`src/infrastructure/photos/photo-admin.ts:19-43`); validación y almacenamiento en el BFF (`scripts/api/routes/images.ts:38-54`, `scripts/photo-store.ts:8-17`); contraseñas de centro con scrypt (`scripts/center-password.ts:8-17`) |
| Usuarios / actores | Administrador general (token `CRIS_ADMIN_TOKEN`); directores de centro (contraseña de su centro, solo para fotos y equipo de sus proyectos: `scripts/api/routes/center-access.ts:22-33`) |
| Frecuencia de ejecución | **Comprobada:** a demanda. **Recomendada:** a demanda al cambiar un dato; respaldo periódico de `data/` (no automatizado, ver [16_continuidad_operativa.md](16_continuidad_operativa.md)) **[Inferido]** |
| Dependencias funcionales | Sesión admin (`scripts/api/routes/admin-session.ts`); Metri-K (comprueba que el investigador, centro o proyecto existe y está activo: `scripts/api/routes/images.ts:75-103`); almacenes `data/photos`, `data/logos`, `data/project-photos`, `data/center-sites.json`, `data/center-passwords.json` |
| Entradas | Imagen (se convierte a WebP y se limita a 1 MB: `scripts/photo-store.ts:8`); URL de página web (`http`/`https`); contraseña de centro (mínimo 8 caracteres: `scripts/center-password.ts:5`); datos de la persona del equipo (nombre ≤200, rol ≤80, documento 4–15 dígitos: `scripts/api/routes/projects.ts:25,66-69`) |
| Salidas | Archivos WebP (`photoUrl`/`logoUrl` con `?v=` inmutable: `scripts/api/routes/images.ts:24-36`); JSON de sitios web y hashes de contraseña; escritura del equipo en Metri-K (ver P11 en el Cap. III) |
| Estado de implementación | **Implementado**. Limitaciones: sin limitación de intentos en el inicio de sesión ni en la contraseña de centro; la contraseña de centro viaja en la cabecera `X-Center-Password` en cada petición (`src/infrastructure/photos/photo-admin.ts:52-54`) |
| Tiempo de ejecución | PENDIENTE DE VALIDACIÓN. Evidencia: sesión admin de 8 h (`scripts/api/admin-auth.ts:11`); la escritura en Metri-K tiene timeout de 20 s (`scripts/projects-source.ts:105-113`) |

## 5. PS-05 Carga de rankings desde Excel

| Campo | Contenido |
|---|---|
| Nombre | Ranking de productividad Unisimón: general, Top 12 y Top 60 |
| Propósito | Definir qué investigadores se publican, su puesto y su índice (0–100); sin ranking general, se publican los seleccionados de Metri-K (comentario en `scripts/api/routes/ranking.ts:72-73`) |
| Funcionalidades principales | Lectura del Excel en el navegador (hoja `Ranking_Completo`) con lector propio sin librería (`src/infrastructure/ranking/ranking-admin.ts:9`, `src/infrastructure/ranking/xlsx.ts:11,64`); cruce por documento con Metri-K y clasificación en publicados / no encontrados / inactivos / inválidos (`scripts/api/routes/ranking.ts:20-37`); visibilidad individual y masiva (`:91-131`); vaciado con DELETE (`:74-78`) |
| Usuarios / actores | Administrador general (token) en `/admin/ranking` (`src/app/App.tsx:181`) |
| Frecuencia de ejecución | **Comprobada:** a demanda. **Recomendada:** cuando se publique un nuevo ranking institucional (periodicidad: PENDIENTE DE VALIDACIÓN) |
| Dependencias funcionales | Directorio de investigadores de Metri-K (documentos); almacenes `data/ranking*.json`; PS-03 para reflejarlo en el HTML estático |
| Entradas | Excel con columnas `cc`, `nombrecompleto`, `puestogeneral`, `puestocentro`, `centrounificado`, `indiceproductividad` (`src/infrastructure/ranking/ranking-admin.ts:38-45`); cuerpo JSON de 1 a 10 000 filas y ≤1 MB (`scripts/api/routes/ranking.ts:8,79-83`) |
| Salidas | `{published, notFound, inactive, invalid}`; `data/ranking.json`, `ranking-top12.json`, `ranking-top60.json`, `ranking-hidden.json`. La cédula **no** se guarda: se traduce a id de investigador (`scripts/api/routes/ranking.ts:14-16,84`) |
| Estado de implementación | **Implementado**. Pruebas: solo capa de datos del cliente y cobertura indirecta del servidor |
| Tiempo de ejecución | PENDIENTE DE VALIDACIÓN. Evidencia de límites: 10 000 filas y 1 MB por carga |

## 6. PS-06 Carga de ranking de publicaciones Scopus desde Excel

| Campo | Contenido |
|---|---|
| Nombre | Ranking de publicaciones (`/productos`) |
| Propósito | Alimentar la vista de productos con publicaciones ordenadas por puesto y puntaje, vinculadas a investigadores por EID |
| Funcionalidades principales | Lectura de la hoja `Ranking` en el navegador (`src/infrastructure/publications/publication-admin.ts:9`); validación de EID, título y puesto y deduplicación conservando el mejor puesto (`scripts/api/routes/publications.ts:22,88`); reporte de publicaciones sin autor publicado (`unlinked`: `:93-97`) |
| Usuarios / actores | Administrador general en `/admin/produccion` (`src/app/App.tsx:182`) |
| Frecuencia de ejecución | **Comprobada:** a demanda. **Recomendada:** al actualizar el ranking Scopus (periodicidad PENDIENTE DE VALIDACIÓN) |
| Dependencias funcionales | Directorio de Metri-K (vínculo EID→autor: `scripts/api/routes/publications.ts:89`); `data/publications.json` |
| Entradas | Columnas obligatorias `eid`, `titulo`, `puntaje` y opcionales (`src/infrastructure/publications/publication-admin.ts:27-45`); hasta 10 000 filas y 16 MB (`scripts/api/http.ts:9`, `scripts/api/routes/publications.ts:82-86`) |
| Salidas | `{published, invalid, unlinked}`; `data/publications.json` (≈4,8 MB observado en el repositorio local) |
| Estado de implementación | **Implementado**. Riesgo: el tope de 16 MB excede el límite de 4,5 MB de Vercel, que el propio código reconoce (`scripts/api/http.ts:8`) |
| Tiempo de ejecución | PENDIENTE DE VALIDACIÓN |

## 7. PS-07 Portal administrativo de configuración de UI

| Campo | Contenido |
|---|---|
| Nombre | Portal de configuración de la interfaz (`/admin/portal/*`) |
| Propósito | Permitir ocultar o limitar componentes y sobrescribir textos del portal sin desplegar, con borrador, publicación, historial y auditoría |
| Funcionalidades principales | Ver configuración, guardar borrador, descartar, revertir a una versión, publicar, consultar auditoría y salud de fuentes (`scripts/api/routes/ui-config.ts:84-201`); control optimista de versión, 409 si cambió (`:69`); permisos `portal.view/edit/publish/admin`; lectura pública `GET /api/ui-config` (`:76-82`). Detalle funcional en [../PORTAL_ADMIN.md](../PORTAL_ADMIN.md) |
| Usuarios / actores | Editores y publicadores con permisos `portal.*` otorgados por el backend de noticias/IAM |
| Frecuencia de ejecución | **Comprobada:** a demanda; la configuración publicada se lee en cada visita tras hidratar (`src/entry-client.tsx:68`, `staleTime` 5 min según exploración). **Recomendada:** a demanda |
| Dependencias funcionales | Backend de noticias/IAM (`/api/auth/me` y `/api/auth/me/permissions`: `scripts/api/portal-auth.ts:57-65`); `data/ui-config.json` o Blob `cris/ui-config.json` (`scripts/stores.ts:32,161`) |
| Entradas | Cookie de sesión IAM y cabecera `X-CSRF-Token` en no-GET (`scripts/api/portal-auth.ts:52-55`); cuerpo `{version, draft}` ≤256 KB (`scripts/api/routes/ui-config.ts:25`) |
| Salidas | Documento `{version, draft, published, publishedAt, publishedBy, history, audit}`; la auditoría guarda `{id, name}` del actor |
| Estado de implementación | **Implementado**. Limitación: el prerender no aplica la configuración (`src/presentation/hooks/use-ui-config.ts:14`); `data/ui-config.json` está versionado en git y además se escribe en tiempo de ejecución |
| Tiempo de ejecución | PENDIENTE DE VALIDACIÓN. Evidencia: verificación de sesión con timeout de 5 s y 2 peticiones por llamada, sin caché (`scripts/api/portal-auth.ts:15,41-42`) |

## 8. PS-08 Integración con módulo de noticias e IAM

| Campo | Contenido |
|---|---|
| Nombre | Noticias, privacidad y panel de noticias vía proxy `/news-api` |
| Propósito | Publicar noticias y políticas de privacidad, y proveer identidad y permisos al panel de noticias y al portal de UI |
| Funcionalidades principales | Proxy `/news-api/*` → `{CRIS_NEWS_API_URL}/api/*` reenviando método, cuerpo y cabeceras (`scripts/server.ts:76-103`); vistas `/noticias`, `/noticias/:slug`, `/privacidad` (`src/app/App.tsx:174-176`); panel `/admin/noticias/*` (`:191-200`); medición de lectura con consentimiento (`src/infrastructure/news/news-reading.ts:22`); CSRF por doble envío (`src/infrastructure/news/news-http.ts:11-24,64`) |
| Usuarios / actores | Visitantes (lectura); redactores, revisores y administradores del panel (permisos `news.*` definidos en el backend externo) |
| Frecuencia de ejecución | **Comprobada:** por petición. **Recomendada:** servicio permanente del backend |
| Dependencias funcionales | Backend FastAPI "modulo_noticias", **externo a este repositorio** (despliegue, BD y versión: PENDIENTE DE VALIDACIÓN); en producción `/investigacion/news-api/` responde 404 con `{"detail":"Not Found"}`, lo que indica proxy activo **[Comprobado]** |
| Entradas | Peticiones del navegador con cookie HttpOnly y CSRF |
| Salidas | JSON del backend retransmitido sin transformación |
| Estado de implementación | **Parcial** respecto a este repositorio: el proxy y la interfaz están implementados aquí; la lógica del backend no. Riesgos del proxy: sin timeout, reenvía todas las cabeceras y acumula `X-Forwarded-For` (`scripts/server.ts:76-103`) |
| Tiempo de ejecución | PENDIENTE DE VALIDACIÓN (el proxy no define timeout) |

## 9. PS-09 Mapa de relacionamiento internacional

| Campo | Contenido |
|---|---|
| Nombre | Relacionamiento (`/relacionamiento`) |
| Propósito | Mostrar la colaboración científica por país y año, y las publicaciones asociadas |
| Funcionalidades principales | `GET /api/relations/countries?year`, `/api/relations/countries/{ISO3}/publications` y `/api/relations/by-year` (`scripts/api/routes/relations.ts:5-42`); validación del año (`:13-21`); mapa con d3-geo y world-atlas en el navegador |
| Usuarios / actores | Visitantes anónimos |
| Frecuencia de ejecución | **Comprobada:** por petición; datos en caché 10 min por año (`scripts/api/context.ts:90-111`). El prerender no incluye datos (`scripts/prerender.mjs:198-199`) |
| Dependencias funcionales | API de colaboración / ETL de Metri-K (`scripts/collaboration-source.ts:54-72`) |
| Entradas | `year` (entre `FIRST_RELATIONS_YEAR`=2015 y el año actual: `src/domain/relations/relations.ts:80`), código ISO-3 de país |
| Salidas | Mapa por país `{iso2, iso3, country, publications, citations, …}` y listas de publicaciones |
| Estado de implementación | **Implementado**; `/api/relations/by-year` no tiene consumidor en la interfaz (**Sin uso**: `useInstitutionByYear` en `src/presentation/hooks/use-relations.ts:22` sin llamadas, según exploración) |
| Tiempo de ejecución | Timeout de 30 s por llamada al ETL (`scripts/collaboration-source.ts:43-50`); TTL 10 min; latencia real PENDIENTE DE VALIDACIÓN |

## 10. PS-10 Integración ORCID

| Campo | Contenido |
|---|---|
| Nombre | Búsqueda y perfiles públicos de ORCID |
| Propósito | Consultar registros públicos de ORCID a través del BFF (el navegador no llama a ORCID directamente: `src/infrastructure/orcid/orcid-client.ts:6`) |
| Funcionalidades principales | `GET /api/orcid/search?q=` (mínimo 3 letras, trunca a 80: `scripts/api/routes/orcid.ts:6-12`); `GET /api/orcid/{orcid}` con validación del dígito de control (`:15-25`) |
| Usuarios / actores | Visitantes. **[Inferido]** el uso concreto en pantallas públicas es limitado: las referencias del cliente están en `src/infrastructure/orcid/orcid-client.ts` y en el catálogo de configuración; confirmar el consumo real en las vistas es PENDIENTE DE VALIDACIÓN |
| Frecuencia de ejecución | **Comprobada:** por petición; caché 10 min (perfil con tope de 500 y búsqueda con tope de 200: `scripts/api/context.ts:73-83`) |
| Dependencias funcionales | API pública de ORCID (`https://pub.orcid.org/v3.0`, `scripts/orcid-source.ts:15`) |
| Entradas | Término de búsqueda o identificador ORCID |
| Salidas | `[{orcid, name, institutions}]` o perfil público (nombre, empleos, educación); códigos 400/404/502 |
| Estado de implementación | **Parcial** (cliente y BFF implementados; consumo en la UI por confirmar) |
| Tiempo de ejecución | Timeout de 15 s por llamada (`scripts/orcid-source.ts:137,156`); TTL 10 min |

---

## 11. Riesgos, controles y consideraciones especiales

El detalle, con probabilidad, impacto y mitigación, está en [15_matriz_riesgos.md](15_matriz_riesgos.md); la continuidad, en [16_continuidad_operativa.md](16_continuidad_operativa.md).

### 11.1. Dependencias críticas

| Dependencia | Productos afectados | Evidencia |
|---|---|---|
| Metri-K (`/back/api`): única fuente de datos maestros | PS-01 a PS-06 y PS-09 (parcialmente) | `scripts/api/context.ts:28`; sin reintentos (`scripts/groups-source.ts:129-138`) **[Comprobado]** |
| Directorio `data/` (no versionado salvo `ui-config.json`) | PS-04, PS-05, PS-06, PS-07 | `scripts/stores.ts:24-32`; `.gitignore:6` (`data/*`) **[Comprobado]**; política de respaldo: PENDIENTE DE VALIDACIÓN |
| Proceso Node y nginx | PS-01, PS-02 | `scripts/server.ts`; nginx observado en producción |
| Backend de noticias/IAM | PS-07, PS-08 | `scripts/api/portal-auth.ts:57-65` |
| `dist/` generado por el build | PS-01 | El servidor falla al arrancar sin `dist/index.html` (`scripts/server.ts:137-138`) |

### 11.2. Puntos únicos de falla

- **Metri-K**: si cae, el build falla y la API responde 502 cuando no hay copia en caché (`scripts/api/router.ts:101-102`); mientras el proceso siga vivo se sirve la última copia buena (`scripts/api/cache.ts:49-58`) **[Comprobado]**.
- **Un solo proceso Node con caché en memoria**: no escala horizontalmente ni comparte caché (comentario `ponytail` en `scripts/api/cache.ts:44-47`) **[Comprobado]**. Que producción tenga una sola instancia: PENDIENTE DE VALIDACIÓN.
- **Directorio `data/` en un solo servidor** sin respaldo automatizado **[Inferido]**: no existe script de respaldo en el repositorio.
- **Token administrativo único** (`CRIS_ADMIN_TOKEN`), que además es el secreto de firma de la cookie de sesión (`scripts/api/admin-auth.ts:12-25`).

### 11.3. Riesgos de disponibilidad

- Excepción no controlada en un handler: 502 genérico sin registro (`scripts/api/router.ts:101-102`).
- Proxy de noticias sin timeout: una conexión colgada ocupa recursos (`scripts/server.ts:76-103`).
- Sin limitación de tasa ni de concurrencia; la caché no deduplica cargas simultáneas ni aplica backoff (`scripts/api/cache.ts:46-59`).
- Cachés por clave sin tope en `groupsOf`, `centersOf`, `groupMembers` y colaboración por año (`scripts/api/context.ts:91-111,151-165`).
- La primera consulta en frío trae todos los grupos (~100 llamadas) (`scripts/vercel-output.mjs:40`).

### 11.4. Pérdida o inconsistencia de datos

- Si un almacén JSON está ilegible, la lectura devuelve vacío y el siguiente guardado sobrescribe (`scripts/ods-store.ts:124-130`, `scripts/stores.ts:44-49`, `scripts/blob-store.ts:100-106,121-123`) **[Comprobado]**: riesgo de pérdida silenciosa.
- Escritura atómica en disco (`.tmp` + `renameSync`, sin `fsync`: `scripts/stores.ts:51-56`); sin bloqueo entre procesos; en Blob, `put` directo sin comparación de versión (`scripts/blob-store.ts:78-84`).
- Configuración del portal: control optimista de versión (409), pero un comentario del código admite posible pisado (`scripts/api/routes/ui-config.ts:59,69`).
- HTML estático desfasado respecto a Metri-K entre builds; el refresco en el navegador lo corrige solo en parte.
- Proyectos vinculados a centros y grupos por **nombre** (`src/domain/projects/project.ts:30-33,69`): un cambio de nombre en Metri-K rompe el vínculo.
- Escritura del equipo de proyecto directamente en Metri-K, sin transacción ni bitácora local (ver P11 en [03_componentes_operativos.md](03_componentes_operativos.md)).

### 11.5. Dependencias externas

Metri-K (`/back/api`), ETL de colaboración (`/etl`), ORCID, backend de noticias/IAM, Vercel y Vercel Blob (opcionales) y Google Fonts solo al ejecutar `npm run icons` (`scripts/fetch-icons.mjs:4-6`). Detalle en [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md) y [12_dependencias.md](12_dependencias.md).

### 11.6. Limitaciones técnicas

- Sin base de datos propia, sin colas ni planificador.
- Excel solo en el navegador y con lector propio: no soporta fórmulas sin valor ni fechas (`src/infrastructure/ranking/xlsx.ts`).
- Límites de cuerpo: JSON 1 KB, ranking 1 MB, publicaciones 16 MB, UI 256 KB, fotos 1 MB (`scripts/api/http.ts:4-9`, `scripts/photo-store.ts:8`, `scripts/api/routes/ui-config.ts:25`); con cuerpo excedido, `readField` responde 400 en lugar de 413 (`scripts/api/http.ts:27-40`).
- Requisito de Node subespecificado (README "24+"; los `engines` de las dependencias exigen 22.22.2 en la serie 22, 24.15 en la serie 24 o 26+; recomendado Node 24 LTS >= 24.15 o 26+; función Vercel `nodejs22.x`). Ver [12_dependencias.md](12_dependencias.md).
- Directorio completo de investigadores traído al cliente (`src/application/authors/author-queries.ts:37-44`) y N+1 en la ficha de grupo (`src/presentation/pages/group/use-group-production.ts`).

### 11.7. Mecanismos de recuperación

- Caché con respaldo de la última copia buena de Metri-K (`scripts/api/cache.ts:49-58`); `reset()` tras escribir en Metri-K (`:61`, `scripts/api/routes/projects.ts:38-39`).
- Historial de configuración y reversión a una versión anterior (`scripts/api/routes/ui-config.ts:126-144`).
- Reintentos del cliente: hasta 2 en errores de red o 5xx (`src/app/App.tsx:94-97`).
- Restauración desde respaldo de `data/` y reconstrucción del build: no hay procedimiento automatizado; ver [16_continuidad_operativa.md](16_continuidad_operativa.md). Respaldos reales: PENDIENTE DE VALIDACIÓN.

### 11.8. Validaciones y controles existentes (solo los implementados)

| Control | Evidencia |
|---|---|
| Comparación en tiempo constante del token (SHA-256 + `timingSafeEqual`) y cookie HttpOnly, SameSite=Strict, 8 h | `scripts/api/admin-auth.ts:5-6,11-39` |
| Administración deshabilitada sin token (503) y 401 con credenciales inválidas | `scripts/api/router.ts:49-58` |
| Contraseña de centro con scrypt, sal aleatoria y comparación en tiempo constante | `scripts/center-password.ts:8-17` |
| Verificación de sesión y permisos `portal.*` contra el IAM y CSRF de doble envío en no-GET | `scripts/api/portal-auth.ts:17,28-34,48-96` |
| Validación de imágenes (RIFF/WEBP, ≤1 MB) | `scripts/photo-store.ts:8-17` |
| Lista blanca de campos públicos en las fuentes de Metri-K (sin cédula, correo ni teléfono de investigadores) | `scripts/investigators-source.ts:59-79`, `scripts/groups-source.ts:41-85` |
| Validación de entradas (tamaños, expresiones regulares de rutas, año, ORCID) | `scripts/api/http.ts:30-73`, `scripts/api/routes/relations.ts:13-21`, `scripts/api/routes/orcid.ts:18-19` |
| Bloqueo de salida de la carpeta de estáticos (`..`) | `scripts/server.ts:106-123` |
| Cabeceras `nosniff`, `Referrer-Policy` y `X-Frame-Options` en estáticos | `scripts/server.ts:149-151` |
| `robots.txt` bloquea `/api/` y `/admin/`; vistas admin con `noindex` | `scripts/prerender.mjs:213-216`, `src/presentation/pages/admin-shell/AdminApp.tsx:70` |
| Cuerpos con tope y respuestas privadas `no-store` | `scripts/api/http.ts:4-12,82-87` |
| Pruebas automatizadas (496 casos ejecutados el 16/12/2026, todos pasan tras la corrección del mismo día (pendiente de commit y despliegue); incluida una prueba de caracterización con 323 peticiones) | [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md) |

No existen (y por tanto no se declaran como controles): limitación de tasa, CSP, HSTS, CORS explícito, registro de errores, monitoreo ni alertas.

### 11.9. Consideraciones de seguridad y normativas

- **Datos personales (consideración, sin afirmar cumplimiento):** el portal trata datos de personas (nombres, categorías, formación, identificadores académicos ORCID/Scopus/CvLAC/Scholar) y, en la zona administrativa, documentos de identidad del equipo de proyectos y de los rankings. La Ley 1581 de 2012 de Colombia (protección de datos personales) es la norma de referencia que debe valorarse; el cumplimiento, la base legal, las autorizaciones y el responsable del tratamiento: PENDIENTE DE VALIDACIÓN (corresponde a la institución y no se evalúa aquí).
- **Exposición intencional:** la API pública de centros expone el correo del centro y los datos del director (decisión declarada en el commit `b913907`; `scripts/centers-source.ts:46,51`) **[Comprobado]**.
- **Exposición en origen:** según `ARCHITECTURE.md:64`, Metri-K expone sin autenticación cédulas, correos, teléfonos y otros datos sensibles; el BFF los filtra para la API pública, pero el origen sigue accesible: PENDIENTE DE VALIDACIÓN con el equipo de Metri-K.
- **Datos personales en memoria:** filas crudas de Metri-K por grupo y el mapa cédula→id viven 10 min en la memoria del proceso (`scripts/api/context.ts:133-141`).
- **Documentos del equipo de proyecto:** solo los devuelve la ruta admin, con `no-store`, token y contraseña de centro (`scripts/api/routes/projects.ts:44-52`).
- **Secretos:** no se encontró ningún valor de credencial en archivos versionados **[Comprobado]** en la exploración. `data/center-passwords.json` contiene hashes y no se versiona (`.gitignore:6`); `.env` no se abrió. `data/ui-config.json` sí está versionado y su auditoría contiene nombres de personas: este documento no los reproduce.
- **Maquetas legacy** (`plantilla*.html`) contienen correos institucionales o personales (por ejemplo `plantillainv.html:414`, `plantilla.html:2478`): se recomienda revisar su retirada.
- **Transporte:** la contraseña de centro y el token dependen de HTTPS en el proxy; el servidor Node no fija HSTS. **[Inferido]** la terminación TLS está en nginx (no verificada).

Remisión a la matriz: [15_matriz_riesgos.md](15_matriz_riesgos.md).
