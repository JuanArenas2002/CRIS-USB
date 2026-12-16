# Capítulo III. Componentes operativos

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

> Convenciones: **[Comprobado]** / **[Inferido]** / **PENDIENTE DE VALIDACIÓN**. Rutas `ruta:línea` relativas a la raíz del repositorio. Los pasos describen solo lo implementado en el código; no se añaden pasos recomendados. Cada proceso corresponde a un producto del [Capítulo II](02_productos_y_servicios.md) (PS-xx). Catálogo de endpoints: [09_catalogo_endpoints.md](09_catalogo_endpoints.md).

## Índice de procesos

| Proceso | Descripción | Producto | Diagrama |
|---|---|---|---|
| P1 | Servir la página pública prerenderizada y refrescarla en el navegador | PS-01, PS-02 | Texto |
| P2 | Consulta a la API pública `/api` con caché y Metri-K | PS-02 | [Secuencia](#p2-consulta-a-la-api-publica-api-con-cache-y-metri-k) |
| P3 | Compilación y prerender | PS-03 | [Flujo](#p3-compilacion-y-prerender-npm-run-build) |
| P4 | Subida de foto de investigador, logo de centro y foto de proyecto | PS-04 | Texto |
| P5 | Carga de ranking desde Excel | PS-05 | [Flujo](#p5-carga-de-ranking-desde-excel) |
| P6 | Carga de publicaciones Scopus desde Excel | PS-06 | Texto (comparte el flujo de P5) |
| P7 | Edición y publicación de la configuración de UI | PS-07 | [Secuencia](#p7-edicion-y-publicacion-de-la-configuracion-de-ui) |
| P8 | Noticias vía proxy `/news-api` | PS-08 | Texto |
| P9 | Mapa de relacionamiento | PS-09 | Texto |
| P10 | Consulta ORCID | PS-10 | Texto |
| P11 | Gestión del equipo de proyecto (escritura en Metri-K) | PS-04 | [Secuencia](#p11-gestion-del-equipo-de-proyecto-escritura-en-metri-k) |

Los diagramas viven también en [diagrams/](diagrams/) como archivos `.mmd`.

---

## P1. Servir la página pública prerenderizada y refrescarla en el navegador

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| `dist/` (HTML prerenderizado, assets, sitemap, robots, llms.txt, 404.html) | PS-03 (build) |
| Petición HTTP del visitante | Navegador o rastreador, a través de nginx |
| Variables `CRIS_STATIC_DIR` (def. `dist`) y `CRIS_BASE_PATH` | Operador (`.env` o entorno) (`scripts/server.ts:215`) |
| Datos JSON para el refresco | P2 |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** El navegador pide `https://metrik.unisimon.edu.co/investigacion/...`; nginx reenvía al proceso Node **[Inferido]** (la configuración de nginx es PENDIENTE DE VALIDACIÓN; se observa `Server: nginx/1.18.0`).
2. **Paso 2.** `createSiteServer` recibe la petición; si la URL empieza por `CRIS_BASE_PATH` lo elimina; también acepta URLs sin el prefijo (`scripts/server.ts:178-184`).
3. **Paso 3.** Si la ruta empieza por `/api/` delega en el BFF (P2) y si empieza por `/news-api/` en el proxy (P8) (`scripts/server.ts:186-187`).
4. **Paso 4.** Si el método no es GET ni HEAD responde 405 (`scripts/server.ts:188-191`).
5. **Paso 5.** `resolveStatic` busca el archivo con la semántica de `try_files` (archivo, `index.html` de carpeta, `.html`), sin salir de la carpeta (`scripts/server.ts:106-123`).
6. **Paso 6.** Si existe, `sendFile` responde con `nosniff`, `Referrer-Policy` y `X-Frame-Options`; assets con hash: `public, max-age=31536000, immutable`; el resto `no-cache` (`scripts/server.ts:145-154`).
7. **Paso 7.** Para html, js, css, json, xml, txt y svg entrega Brotli o gzip precomprimidos en memoria (invalidados por `mtime`); al arrancar, `createSiteServer` precomprime en segundo plano (`scripts/server.ts:139-143,155-169`).
8. **Paso 8.** Si no existe archivo y la ruta es `/admin` o `/noticias`, devuelve `index.html` con 200: la app resuelve la vista en el navegador (`scripts/server.ts:194-195`); en otro caso devuelve `404.html` (o `index.html`) con 404 (`scripts/server.ts:196-198`).
9. **Paso 9.** El navegador recibe el HTML; `entry-client.tsx` hidrata solo si la URL coincide con la ruta prerenderizada y no hay parámetros de búsqueda (`src/entry-client.tsx:44-47`).
10. **Paso 10.** Con el navegador libre (`requestIdleCallback`, `timeout: 4000`; si no existe, `setTimeout` de 2 s) invalida todas las consultas para refrescar los datos vía `/api` (`src/entry-client.tsx:52-54`).
11. **Paso 11.** `hydrateRoot` solo se usa si el idioma es español; con otro idioma se vuelve a pintar con `createRoot` (`src/entry-client.tsx:78-82`).
12. **Paso 12. Cierre.** El portal queda interactivo; tras hidratar lee la configuración publicada de UI con `GET /api/ui-config` (`src/entry-client.tsx:68`, `src/infrastructure/ui-config/ui-config-api.ts:27-28`).

**C. Productos / entregables:** HTML, JS, CSS, fuentes e imágenes estáticos; página 404; sitemap, robots.txt y llms.txt.

**D. Dependencias e interacciones:** P3 (genera `dist/`), P2 (datos), P7 (configuración publicada), nginx (proxy, TLS), `data/` (no interviene en la entrega de estáticos).

---

## P2. Consulta a la API pública `/api` con caché y Metri-K

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Petición `GET/HEAD /api/...` con parámetros (`q`, `cat`, `group`, `center`, `tier`, `page`, `size`, `year`...) | Navegador (TanStack Query) o build |
| Datos maestros: `GET /group`, `/center`, `/investigator`, `/investigator/seleccionados`, `/proyectos/seleccionados` y detalles | Metri-K, `CRIS_METRIK_URL` (`scripts/api/context.ts:28`) |
| Imágenes, rankings, publicaciones, configuración | Almacenes `data/` o Blob (sin caché: `scripts/api/context.ts:114-125,173-214`) |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** `server.ts` identifica `pathname` con `/api/` y llama al manejador del BFF (`scripts/server.ts:186`).
2. **Paso 2.** `createApiHandler` construye `send` (gzip opcional) y llama a `dispatch` dentro de un `try` (`scripts/api/router.ts:94-103`).
3. **Paso 3.** `dispatch` evalúa en orden: sesión admin (`:80-81`), `/api/portal/*` (`:83`), rutas admin si el método es PUT/PATCH/DELETE (o GET con ruta admin) y `authorizeAdmin` (`:85-89`), y por último las rutas públicas (`:91`).
4. **Paso 4.** `dispatchPublic` rechaza métodos distintos de GET/HEAD con 405 y busca la ruta; sin coincidencia, 404 (`scripts/api/router.ts:62-66`).
5. **Paso 5.** El manejador de la ruta lee su fuente de datos del contexto, por ejemplo `ctx.metrikGroups()` (`scripts/api/context.ts:85-87`).
6. **Paso 6.** `cached()` devuelve la copia en memoria si tiene menos de 10 min (`scripts/api/cache.ts:49`).
7. **Paso 7.** Si caducó, ejecuta la carga: `getData` hace `fetch` a Metri-K con `AbortSignal.timeout(20_000)`, exige `res.ok` y `data` como arreglo, sin reintentos (`scripts/groups-source.ts:129-138`).
8. **Paso 8.** Si la carga tiene éxito, guarda la copia y registra la salud de la fuente; si falla y hay copia previa, sirve esa copia (stale, sin edad máxima); si falla y no hay copia, lanza el error (`scripts/api/cache.ts:50-58`).
9. **Paso 9.** Una excepción no controlada llega a `createApiHandler` y responde 502 `{detail: "Servicio de datos no disponible"}` **sin registrar** el error (`scripts/api/router.ts:99-102`).
10. **Paso 10.** El BFF proyecta a campos públicos (listas blancas) y responde JSON con `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60`; las respuestas privadas llevan `no-store` (`scripts/api/http.ts:82-87`).
11. **Paso 11. Cierre.** Si el cliente acepta gzip y el cuerpo supera 1 KB, comprime con gzip (`scripts/api/http.ts:90-93`).

Diagrama de secuencia (código también en [diagrams/secuencia_p2_api_publica.mmd](diagrams/secuencia_p2_api_publica.mmd)):

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant X as nginx
  participant S as server.ts
  participant R as router.ts
  participant C as cache.ts
  participant M as Metri-K
  N->>X: GET /investigacion/api/groups
  X->>S: proxy a Node
  S->>S: quita el prefijo CRIS_BASE_PATH
  S->>R: pathname empieza por /api/
  R->>R: sesion admin, portal, admin, publicas
  R->>C: metrikGroups
  alt copia vigente menor a 10 min
    C-->>R: datos en memoria
  else caducada o ausente
    C->>M: GET /group con timeout 20 s
    alt Metri-K responde
      M-->>C: JSON con data
      C-->>R: datos nuevos
    else falla y hay copia previa
      C-->>R: ultima copia buena
    else falla y no hay copia
      C-->>R: excepcion
      R-->>N: 502 Servicio de datos no disponible
    end
  end
  R-->>S: JSON con Cache-Control s-maxage 30
  S-->>X: respuesta con gzip si supera 1 KB
  X-->>N: 200 JSON
```

**C. Productos / entregables:** respuestas JSON (investigadores, grupos, centros, proyectos, publicaciones, relaciones, ORCID, `ui-config`), imágenes WebP y PDF de resoluciones.

**D. Dependencias e interacciones:** Metri-K (único origen de datos maestros), almacenes locales, P1 (cliente), P3 (el build reutiliza las mismas fuentes sin caché), P8/P7 (rutas `/api/portal/*`). Capas y caché: [11_arquitectura_general.md](11_arquitectura_general.md).

---

## P3. Compilación y prerender (`npm run build`)

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Código fuente, `index.html` (plantilla con `<!--app-head-->` y `<!--app-html-->`: `index.html:17,20`) | Repositorio |
| Variables `CRIS_*`, `VITE_*`, `BLOB_*` (`scripts/prerender.mjs:21`) | Operador / Vercel |
| Datos de Metri-K | Metri-K (sin caché y sin `try`: `scripts/prerender.mjs:38-100`) |
| Fotos, logos, ranking, publicaciones | `data/` o Blob (`scripts/prerender.mjs:31-36`) |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** Se ejecuta `npm run build`: `tsc -b && vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs && node scripts/vercel-output.mjs` (`package.json:8`).
2. **Paso 2.** `tsc -b` verifica tipos; `vite build` genera la SPA en `dist/`; el segundo `vite build --ssr` genera `dist-ssr/entry-server.js`.
3. **Paso 3.** `prerender.mjs` carga el entorno (prefijos `CRIS_`, `VITE_`, `BLOB_`) y fija `siteUrl` (`VITE_SITE_URL` o `http://localhost:5173`) (`scripts/prerender.mjs:21-23`).
4. **Paso 4.** Importa `dist-ssr/entry-server.js` y lee la plantilla `dist/index.html` (`:26-27`).
5. **Paso 5.** Crea los almacenes con las mismas opciones del BFF (disco o Blob) (`:31-36`).
6. **Paso 6.** Lee Metri-K: grupos (`:38`), centros (`:41`), directorio de investigadores (`:48`), perfiles (`:53`), miembros por grupo activo (`:75`) y proyectos (`:100`). Si algo falla, el build falla (`:29`).
7. **Paso 7.** Renderiza `/` (con estadísticas y destacados) y `/investigadores` (`:115-134`), una ficha por investigador publicado indexable, `/grupos` y fichas de grupos activos e institucionales, `/centros` y fichas de centros activos, `/proyectos` y fichas, `/productos`, `/relacionamiento` (sin datos) y `/404` (`:135-203`). Cada página se escribe con `writePage` (`:103-110`).
8. **Paso 8.** Escribe `sitemap.xml`, `robots.txt` (Allow `/`, Disallow `/api/` y `/admin/`) y `llms.txt` (`:207-230`).
9. **Paso 9.** Si `CRIS_GOOGLE_VERIFICATION` está definida, valida el patrón `^google[0-9a-f]{8,}\.html$` y escribe el archivo; si es inválido, lanza error (`:232-243`).
10. **Paso 10.** Imprime el resumen del prerender (conteos y URL del sitemap) (`:245-247`).
11. **Paso 11.** `vercel-output.mjs` termina sin acción salvo `VERCEL` o `--force` (`scripts/vercel-output.mjs:8`). En ese caso copia `dist` a `.vercel/output/static`, empaqueta `scripts/vercel-api.ts` como función `nodejs22.x` con `maxDuration: 60` y escribe `config.json` con las rutas `/news-api/*`, `/api/*`, filesystem, `/admin|/noticias` → `index.html` y 404 (`:14-65`).
12. **Paso 12. Cierre.** `dist/` (y `.vercel/output` si aplica) queda listo para publicarse; la publicación en el servidor (copiar `dist/`, reiniciar el proceso) no está automatizada: ver [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md).

Diagrama de flujo (código también en [diagrams/flujo_p3_build_prerender.mmd](diagrams/flujo_p3_build_prerender.mmd)):

```mermaid
flowchart TD
  A["Inicio: npm run build"] --> B["tsc -b: verificacion de tipos"]
  B --> C["vite build: SPA en dist"]
  C --> D["vite build --ssr: dist-ssr/entry-server.js"]
  D --> E["prerender.mjs: lee .env y crea almacenes"]
  E --> F["Lee Metri-K sin cache: grupos, centros, directorio, perfiles, proyectos"]
  F --> G{"Metri-K responde"}
  G -- "No" --> X["El build falla: no se publica un sitio vacio"]
  G -- "Si" --> H["Renderiza HTML por ruta con entry-server"]
  H --> I["Escribe sitemap.xml, robots.txt y llms.txt"]
  I --> J{"CRIS_GOOGLE_VERIFICATION definida"}
  J -- "Si" --> K["Escribe archivo google....html"]
  J -- "No" --> L["Omite verificacion"]
  K --> M["vercel-output.mjs"]
  L --> M
  M --> N{"VERCEL o --force"}
  N -- "Si" --> O["Genera .vercel/output: estaticos, funcion api y config.json"]
  N -- "No" --> P["Termina sin accion"]
  O --> Q["Cierre: dist listo"]
  P --> Q
```

**C. Productos / entregables:** `dist/` (HTML por página, assets, `sitemap.xml`, `robots.txt`, `llms.txt`, `404.html`, archivo de verificación opcional), `dist-ssr/`, `.vercel/output` (solo Vercel).

**D. Dependencias e interacciones:** Metri-K disponible; almacenes de fotos/logos/ranking; P1 (consume `dist/`); sin CI: se ejecuta manualmente. Riesgo: sin `VITE_SITE_URL` el sitemap y las canonical apuntan a localhost (`scripts/prerender.mjs:23`). El sitemap incluye `/productos` solo si hay publicaciones (`scripts/prerender.mjs:209`).

---

## P4. Subida de foto de investigador, logo de centro y foto de proyecto

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Archivo de imagen (cualquier formato que el navegador decodifique) | Administrador o director de centro |
| Token de administración (`CRIS_ADMIN_TOKEN`) | Operador / administrador; se intercambia por cookie `cris_admin` (`scripts/api/routes/admin-session.ts:33-39`) |
| Contraseña de centro (solo foto de proyecto) | Administrador general la asigna; el director la usa (`scripts/api/routes/center-access.ts:22-33`) |
| Existencia y estado del investigador, centro o proyecto | Metri-K (`scripts/api/routes/images.ts:75-103`) |

**B. Procedimiento paso a paso (foto de investigador; entre corchetes, las diferencias para logo y foto de proyecto)**

1. **Paso 1. Inicio.** El administrador abre `/admin/fotos` [`/admin/centros`; `/admin/proyectos/fotos`] (`src/app/App.tsx:178-180`).
2. **Paso 2.** `useAdminToken` solicita el token una vez y hace `POST /api/admin/session`; el servidor responde con la cookie `cris_admin` (HttpOnly, SameSite=Strict, 8 h) (`src/infrastructure/http/admin-session.ts:27-39`, `scripts/api/admin-auth.ts:11,28-31`). El token no se guarda en `localStorage` ni `sessionStorage`.
3. **Paso 3.** [Foto de proyecto: el director elige su centro y escribe la contraseña; `checkCenterAccess` llama a `GET /api/centers/{id}/access` con `X-Center-Password` (`src/presentation/pages/AdminProjectPhotosPage.tsx:139`, `scripts/api/routes/centers.ts:45-53`).]
4. **Paso 4.** El administrador elige la imagen; el navegador la recorta a cuadrado y la convierte a WebP con `canvas` [logo y foto de proyecto: `toLogoWebp`, hasta 1280 px de lado en proyectos] (`src/presentation/pages/AdminPhotosPage.tsx:130`, `src/infrastructure/photos/photo-admin.ts:19-43,91`).
5. **Paso 5.** `uploadPhoto` envía `PUT /api/investigators/{id}/photo` con cuerpo `image/webp` crudo [`/api/centers/{id}/logo`; `/api/projects/{id}/photos/{slot}` con `X-Center-Id` y `X-Center-Password` codificada con `encodeURIComponent`] (`src/infrastructure/photos/photo-admin.ts:52-54,60-84`).
6. **Paso 6.** El router detecta método de escritura y exige `authorizeAdmin`: 503 sin token configurado, 401 con credenciales inválidas (`scripts/api/router.ts:37,85-89,49-58`).
7. **Paso 7.** [Solo foto de proyecto: `projectAccess` verifica centro activo, contraseña (scrypt) y que el proyecto pertenezca a ese centro; si no, 403] (`scripts/api/routes/images.ts:68`, `scripts/api/routes/center-access.ts:22-33`).
8. **Paso 8.** `write` comprueba que el recurso exista en Metri-K (investigador publicado, centro activo, proyecto con slot ≤12) o responde 404 (`scripts/api/routes/images.ts:38-40,75-103`, `scripts/photo-store.ts:27`).
9. **Paso 9.** `readBody` limita el cuerpo a 1 MB (413 si lo supera) (`scripts/api/routes/images.ts:43-44`, `scripts/photo-store.ts:8`).
10. **Paso 10.** `store.save` valida la firma RIFF/WEBP y el tamaño: error de validación → 400, otro error → 500 (`scripts/photo-store.ts:8-17`, `scripts/api/routes/images.ts:45-50`). Guarda en `data/photos/{id}.webp` [`data/logos/`; `data/project-photos/{proyecto×100+slot}.webp`] o en Blob (`cris/photos/…`) con escritura atómica en disco (`scripts/photo-store.ts:89-95`).
11. **Paso 11.** Responde 200 con la URL versionada (`photoUrl`/`logoUrl` con `?v=`) (`scripts/api/routes/images.ts:51-53`).
12. **Paso 12. Cierre.** La interfaz muestra "Foto guardada" e invalida las consultas `authors` para ver la nueva imagen (`src/presentation/pages/AdminPhotosPage.tsx:30,185`). La imagen se sirve con caché inmutable de un año cuando la URL lleva `?v=` (`scripts/api/routes/images.ts:24-36`). El HTML estático solo la incorporará en el siguiente P3.

El borrado usa `DELETE` sobre la misma ruta (`scripts/api/routes/images.ts:40-43`). La subida de la **página web** y la **contraseña** de un centro son `PUT /api/centers/{id}/website` y `/password` (`scripts/api/routes/centers.ts:55-97`).

**C. Productos / entregables:** archivo WebP por recurso, `photoUrl`/`logoUrl` versionadas, `data/center-sites.json` y `data/center-passwords.json` (solo hash `sal:scrypt`: `scripts/center-password.ts:8-17`).

**D. Dependencias e interacciones:** P1 (se muestra en el portal), P3 (se incorpora al HTML), Metri-K (existencia), almacenes `data/` o Blob. Sin respaldo automatizado de `data/`.

---

## P5. Carga de ranking desde Excel

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Archivo Excel con la hoja `Ranking_Completo` y columnas `cc`, `nombrecompleto`, `puestogeneral`, `puestocentro`, `centrounificado`, `indiceproductividad` (`src/infrastructure/ranking/ranking-admin.ts:9,38-45`) | Administrador (el origen institucional del Excel es PENDIENTE DE VALIDACIÓN) |
| Token de administración | Administrador |
| Directorio de investigadores con documento (`documentNumber`, `documentNumber2`) | Metri-K (`scripts/investigators-source.ts:192-198`) |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** El administrador abre `/admin/ranking`, se autentica (P4, pasos 1-2) y elige el apartado: general, Top 12 o Top 60 (`src/app/App.tsx:181`, `src/presentation/pages/AdminRankingPage.tsx:165`).
2. **Paso 2.** Selecciona el archivo; el navegador lo lee con el lector propio (ZIP + `DecompressionStream('deflate-raw')` + XML), sin librería. Si no existe la hoja `Ranking_Completo`, lee la primera (`src/presentation/pages/AdminRankingPage.tsx:63`, `src/infrastructure/ranking/xlsx.ts:11,62-64`).
3. **Paso 3.** `rankingRows` valida las columnas obligatorias y construye `{cc, name, rank, centerRank, center, index}` (`src/infrastructure/ranking/ranking-admin.ts:38-53`).
4. **Paso 4.** `uploadRanking` envía `PUT /api/ranking` [`/api/ranking/top12`, `/api/ranking/top60`] con `{rows}` en JSON (`src/infrastructure/ranking/ranking-admin.ts:85-104`).
5. **Paso 5.** El router exige `authorizeAdmin` (`scripts/api/router.ts:85-89`).
6. **Paso 6.** `readBody` limita a 1 MB (413) y se exige entre 1 y 10 000 filas (400) (`scripts/api/routes/ranking.ts:8,79-83`).
7. **Paso 7.** `classifyRankingRows` normaliza la cédula, la cruza con el directorio de Metri-K y clasifica cada fila: inválida, no encontrada, inactiva o publicada; si un investigador se repite, conserva el mejor puesto (`scripts/api/routes/ranking.ts:20-37`).
8. **Paso 8.** Guarda el resultado **por id de investigador, sin cédula**, con `replace` en `data/ranking.json` (o `ranking-top12.json` / `ranking-top60.json`) o Blob; error de escritura → 500 (`scripts/api/routes/ranking.ts:84-85`).
9. **Paso 9.** Responde 200 `{published, notFound, inactive, invalid}` (`scripts/api/routes/ranking.ts:86`).
10. **Paso 10.** Opcional: ocultar o mostrar filas con `PUT /api/ranking/visibility` o `/api/ranking/{id}` (`scripts/api/routes/ranking.ts:91-131`); vaciar con `DELETE` (`:74-78`).
11. **Paso 11. Cierre.** La interfaz muestra el resumen con los nombres no encontrados, inactivos e inválidos. El directorio público usa el ranking en la siguiente lectura (sin caché: `scripts/api/context.ts:177-180`) y el HTML estático en el siguiente P3.

Diagrama de flujo (código también en [diagrams/flujo_p5_ranking_excel.mmd](diagrams/flujo_p5_ranking_excel.mmd)):

```mermaid
flowchart TD
  A["Inicio: admin abre /admin/ranking e ingresa token"] --> B["Selecciona Excel y apartado: general, top12 o top60"]
  B --> C["Navegador lee hoja Ranking_Completo con xlsx.ts"]
  C --> D{"Columnas obligatorias presentes"}
  D -- "No" --> E["Error en pantalla: no se envia nada"]
  D -- "Si" --> F["PUT /api/ranking con rows en JSON"]
  F --> G{"authorizeAdmin"}
  G -- "503 sin token configurado o 401 invalido" --> H["Rechazo"]
  G -- "Valido" --> I{"Cuerpo de 1 a 10000 filas y hasta 1 MB"}
  I -- "No" --> J["413 o 400"]
  I -- "Si" --> K["Directorio de Metri-K: documento a id de investigador"]
  K --> L["Clasifica filas: invalidas, no encontradas, inactivas, publicadas"]
  L --> M["Guarda por id sin cedula en data/ranking*.json o Blob"]
  M --> N["200 con published, notFound, inactive, invalid"]
  N --> O["Cierre: la interfaz muestra el resumen"]
```

**C. Productos / entregables:** `data/ranking.json`, `data/ranking-top12.json`, `data/ranking-top60.json`, `data/ranking-hidden.json`; resumen de la carga. La cédula llega al BFF pero no se persiste (solo vive en memoria 10 min en el mapa cédula→id: `scripts/api/context.ts:133-141`).

**D. Dependencias e interacciones:** Metri-K (directorio), P1 (muestra el ranking en investigadores y perfiles), P3 (HTML estático lo lee de los almacenes: `scripts/prerender.mjs:49-52`).

---

## P6. Carga de publicaciones Scopus desde Excel

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Excel con hoja `Ranking`: obligatorias `eid`, `titulo`, `puntaje`; opcionales `doi`, `abstract`, `ano`, `tipodocumental`, `revista`, `issn`, `idioma`, `cuartil`, `citas`, `openaccess`, `coautoriainternacional`, `paisesdeafiliacion`, `granarea1..5`, etc. (`src/infrastructure/publications/publication-admin.ts:9,27-45`) | Administrador (origen institucional del Excel: PENDIENTE DE VALIDACIÓN) |
| Token de administración | Administrador |
| Directorio de Metri-K (para vincular por EID) | Metri-K (`scripts/api/context.ts:208-213`) |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** El administrador abre `/admin/produccion` y se autentica (`src/app/App.tsx:182`).
2. **Paso 2.** Selecciona el Excel; el navegador lo lee (hoja `Ranking`) con el lector propio (`src/presentation/pages/AdminPublicationsPage.tsx:48`, `src/infrastructure/ranking/xlsx.ts:64`).
3. **Paso 3.** `publicationRows` localiza la fila de cabecera por la columna `eid`, descarta filas sin EID y arma `StoredPublication` (`src/infrastructure/publications/publication-admin.ts:55-85`).
4. **Paso 4.** `uploadPublications` envía `PUT /api/publications` con `{rows}` (`src/infrastructure/publications/publication-admin.ts:117-127`, `src/presentation/pages/AdminPublicationsPage.tsx:151`).
5. **Paso 5.** El router exige `authorizeAdmin` (`scripts/api/router.ts:85-89`).
6. **Paso 6.** `readBody` limita a 16 MB (413) y se exigen entre 1 y 10 000 filas (400) (`scripts/api/routes/publications.ts:82-86`).
7. **Paso 7.** `dedupePublicationRows` valida EID, título y puesto; un EID repetido conserva el mejor puesto; puntaje fuera de 0–100 pasa a 0 (`scripts/api/routes/publications.ts:22,88`).
8. **Paso 8.** Guarda por puesto con `replace` en `data/publications.json` (o Blob `cris/publications.json`); error → 500 (`scripts/api/routes/publications.ts:90-92`).
9. **Paso 9.** Calcula `unlinked` (publicaciones sin autor publicado vinculado por EID) y responde `{published, invalid, unlinked}` (`scripts/api/routes/publications.ts:93-100`).
10. **Paso 10. Cierre.** La vista `/productos` lee del almacén en cada petición (sin caché: `scripts/api/context.ts:201-214`); el HTML estático lo refleja en el siguiente P3. `DELETE /api/publications` vacía el almacén (`:77-80`).

**C. Productos / entregables:** `data/publications.json` (≈4,8 MB en el repositorio local); resumen de la carga.

**D. Dependencias e interacciones:** Metri-K (vínculo EID→autor), P1 (`/productos`), P3. El tope de 16 MB supera el límite de 4,5 MB de Vercel (`scripts/api/http.ts:8`). El diagrama de flujo de P5 es válido salvo en la hoja, el límite de tamaño y la clasificación.

---

## P7. Edición y publicación de la configuración de UI

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Sesión (cookie HttpOnly) y `X-CSRF-Token` | Backend de noticias/IAM, tras el inicio de sesión del editor (`src/infrastructure/news/news-http.ts:11-24,59`) |
| Permisos `portal.view`, `portal.edit`, `portal.publish`, `portal.admin` | Backend IAM (`scripts/api/portal-auth.ts:8,93-96`) |
| Cambios de configuración `{version, draft}` ≤256 KB | Editor del portal (`scripts/api/routes/ui-config.ts:25`) |
| Documento vigente | `data/ui-config.json` o Blob `cris/ui-config.json` (`scripts/stores.ts:32,161`) |

**B. Procedimiento paso a paso (guardar borrador y publicar)**

1. **Paso 1. Inicio.** El editor entra a `/admin/portal/*` (`src/app/App.tsx:189`), inicia sesión en el backend de noticias y el cliente carga la configuración con `GET /api/portal/config` (permiso `portal.view`) (`scripts/api/routes/ui-config.ts:84-91`).
2. **Paso 2.** Guarda cambios: `portalApi.saveDraft` envía `PUT /api/portal/config/draft` con `{version, draft}`, `credentials: 'same-origin'` y `X-CSRF-Token` (`src/infrastructure/ui-config/ui-config-api.ts:93-108,152-154`).
3. **Paso 3.** El router desvía `/api/portal/*` antes del control de token y con su propio manejo de métodos (405 / 404) (`scripts/api/router.ts:68-74,83`).
4. **Paso 4.** `requirePortal`: sin cookie, 401 (`scripts/api/portal-auth.ts:47-51`); en no-GET, el CSRF de doble envío debe coincidir con la cookie `__Host-csrf` o `csrf_token`, si no, 403 (`:52-55`).
5. **Paso 5.** Consulta al backend IAM `GET /api/auth/me` y `GET /api/auth/me/permissions` con la cookie y timeout de 5 s, sin caché (2 peticiones por llamada) (`scripts/api/portal-auth.ts:57-65`); backend caído o respuesta inválida → 502 (`:66-91`); 401 del backend → 401 (`:70-73`).
6. **Paso 6.** Filtra los permisos que empiezan por `portal.`; si falta `portal.edit` → 403 (`scripts/api/portal-auth.ts:93-96`).
7. **Paso 7.** `putDraft` lee `{version, draft}` con límite de 256 KB (400 si falta o es inválido) y llama a `mutate` (`scripts/api/routes/ui-config.ts:94-112`).
8. **Paso 8.** `mutate` lee el documento; si `doc.version` difiere de la versión enviada responde 409 "La configuración cambió mientras editabas" (`scripts/api/routes/ui-config.ts:28-30,62-70`).
9. **Paso 9.** Valida el borrador (400 con `errors[]` si no es válido: `scripts/api/routes/ui-config.ts:108`), aplica el cambio, añade la entrada de auditoría `{at, actor{id,name}, action, target, before, after}` y escribe con `ctx.uiConfig.write` (500 si falla) (`:71-73`, `src/domain/ui-config/ui-config.ts:41-44,210-222`).
10. **Paso 10.** Para **publicar**: `PUT /api/portal/config/published` con `{version}` exige `portal.publish`; si el borrador no difiere de lo publicado responde 400 "No hay cambios para publicar" y, si hay diferencias, `publishDraft` promueve el borrador a publicado y añade al historial (≤20 versiones) (`scripts/api/routes/ui-config.ts:146-162`). Revertir (`rollback`) y descartar el borrador exigen `portal.admin` (`:114-144`).
11. **Paso 11. Cierre.** El servidor responde 200 con la vista del documento; el cliente actualiza su caché de consultas e invalida la auditoría (`src/presentation/pages/admin-portal/portal-queries.ts:279-285`). Los visitantes reciben la configuración publicada con `GET /api/ui-config` (`scripts/api/routes/ui-config.ts:76-82`) al hidratar; el HTML prerenderizado no la aplica (`src/presentation/hooks/use-ui-config.ts:14`).

Diagrama de secuencia (código también en [diagrams/secuencia_p7_portal_ui.mmd](diagrams/secuencia_p7_portal_ui.mmd)):

```mermaid
sequenceDiagram
  autonumber
  participant P as Portal admin en el navegador
  participant S as server.ts y router.ts
  participant Q as requirePortal
  participant I as Backend de noticias IAM
  participant T as Almacen ui-config
  P->>S: PUT /api/portal/config/draft con cookie y X-CSRF-Token
  S->>Q: requirePortal con permiso portal.edit
  alt sin cookie
    Q-->>P: 401 Inicia sesion en el panel
  else metodo no GET y CSRF no coincide
    Q-->>P: 403 Token CSRF invalido
  else cookie presente
    Q->>I: GET /api/auth/me con timeout 5 s
    Q->>I: GET /api/auth/me/permissions con timeout 5 s
    alt backend caido o respuesta invalida
      Q-->>P: 502 No se pudo verificar la sesion
    else sin portal.edit
      Q-->>P: 403 No tienes permiso
    else permiso concedido
      Q-->>S: usuario con id, nombre y permisos
      S->>T: read del documento
      T-->>S: documento con version actual
      alt version distinta a la enviada
        S-->>P: 409 La configuracion cambio mientras editabas
      else version igual
        S->>T: write del nuevo documento con auditoria
        T-->>S: guardado
        S-->>P: 200 documento actualizado
      end
    end
  end
```

**C. Productos / entregables:** documento `{version, draft, published, publishedAt, publishedBy, history[≤20], audit[≤1000]}`; configuración publicada visible para los visitantes. La auditoría contiene nombres de personas (no se reproducen aquí).

**D. Dependencias e interacciones:** backend de noticias/IAM (externo; si cae, el portal responde 502 pero el sitio público no se ve afectado), almacén `ui-config`, P1 (consume la configuración publicada), P8 (misma sesión IAM). Limitación: un comentario del código admite que dos escrituras muy próximas pueden pisarse a pesar del control de versión (`scripts/api/routes/ui-config.ts:59`). Guía funcional extensa: [../PORTAL_ADMIN.md](../PORTAL_ADMIN.md).

---

## P8. Noticias vía proxy `/news-api`

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Peticiones `/news-api/*` (lectura pública `news?public&…`, privacidad, panel `/admin/noticias/*`) | Navegador (`src/infrastructure/news/news-http.ts:10,49-78`) |
| Backend FastAPI destino `CRIS_NEWS_API_URL` (def. `http://localhost:8005`) | Equipo del módulo de noticias (externo; despliegue PENDIENTE DE VALIDACIÓN) (`scripts/server.ts:77`) |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** El navegador llama a `${BASE}/news-api/...` con `credentials: 'include'` y, en escrituras, `X-CSRF-Token` (`src/infrastructure/news/news-http.ts:49-66`).
2. **Paso 2.** nginx reenvía a Node **[Inferido]**; `createSiteServer` quita el prefijo base y detecta `/news-api/` (`scripts/server.ts:179-187`).
3. **Paso 3.** `proxyNews` construye la URL destino reemplazando `/news-api` por `/api` sobre `CRIS_NEWS_API_URL` (`scripts/server.ts:76-80`).
4. **Paso 4.** Reenvía método, cuerpo y **todas** las cabeceras (incluidos `Cookie` y CSRF), cambia `host` y añade la IP del cliente a `X-Forwarded-For` (`scripts/server.ts:81-91`).
5. **Paso 5.** Retransmite estado, cabeceras y cuerpo de la respuesta con `pipe` (`scripts/server.ts:93-96`).
6. **Paso 6.** Si la conexión falla, responde 502 `{detail: "El servidor de noticias no responde."}` (`scripts/server.ts:98-101`). No hay timeout.
7. **Paso 7. Cierre.** El navegador recibe la respuesta; la medición de lectura solo se envía (`sendBeacon` a `/news-api/news/lecturas`) si hay consentimiento de analítica (`src/infrastructure/news/news-reading.ts:22`).

**C. Productos / entregables:** respuestas del backend (noticias, políticas, usuarios, roles, permisos, auditoría) sin transformación.

**D. Dependencias e interacciones:** backend externo (disponibilidad y BD PENDIENTE DE VALIDACIÓN); P7 (comparte la sesión IAM); en Vercel, la ruta se resuelve en `config.json` apuntando al backend fijado en el build (`scripts/vercel-output.mjs:52-59`); en desarrollo, el proxy de Vite (`vite.config.ts:46-53`). Se verificó en producción que `/investigacion/news-api/` responde 404 FastAPI.

---

## P9. Mapa de relacionamiento

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| `year` opcional y código ISO-3 de país | Visitante (`src/presentation/pages/RelationsPage.tsx`) |
| Datos de colaboración | API ETL de Metri-K, `CRIS_COLLAB_URL` (def. `https://metrik.unisimon.edu.co/etl`, `scripts/api/context.ts:30`) |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** El visitante abre `/relacionamiento` (HTML prerenderizado **sin datos**: `scripts/prerender.mjs:198-199`); el navegador pide `GET /api/relations/countries?year=...`.
2. **Paso 2.** `withYear` valida el año: entre 2015 y el año actual o ausente; si no, 400 "Año inválido" (`scripts/api/routes/relations.ts:13-30`, `src/domain/relations/relations.ts:80`).
3. **Paso 3.** `ctx.collaboration(year)` usa una caché por año de 10 min (sin tope) (`scripts/api/context.ts:90-111`).
4. **Paso 4.** Si caducó, `fetchCollaborationMap` llama a `{base}/api/collaboration/institution/affiliations/publications?...` con timeout de 30 s, sin reintentos (`scripts/collaboration-source.ts:43-50,96`).
5. **Paso 5.** Responde 200 con el mapa por país; el mapa se dibuja con d3-geo y world-atlas.
6. **Paso 6.** Al elegir un país, `GET /api/relations/countries/{ISO3}/publications?year=...` obtiene las publicaciones (`scripts/api/routes/relations.ts:36-42`, `scripts/collaboration-source.ts:85`); 404 si no hay publicaciones.
7. **Paso 7. Cierre.** Si el ETL falla, la excepción llega al router y responde 502 (`scripts/api/router.ts:101-102`).

**C. Productos / entregables:** mapa de calor por país y listados de publicaciones.

**D. Dependencias e interacciones:** ETL de Metri-K (externo); P2 (misma infraestructura de caché). `/api/relations/by-year` existe pero no tiene consumidor en la interfaz (**Sin uso**).

---

## P10. Consulta ORCID

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Término de búsqueda (≥3 letras) o iD ORCID | Cliente (`src/infrastructure/orcid/orcid-client.ts:50-53`) |
| Registros públicos | API pública de ORCID, `CRIS_ORCID_URL` (def. `https://pub.orcid.org/v3.0`: `scripts/orcid-source.ts:15`) |

**B. Procedimiento paso a paso**

1. **Paso 1. Inicio.** El cliente llama a `/api/orcid/search?q=...` o `/api/orcid/{orcid}` (`src/infrastructure/orcid/orcid-client.ts:50-53`).
2. **Paso 2.** Búsqueda: recorta y trunca el término a 80 caracteres; con menos de 3 letras responde `[]` sin llamar a ORCID (`scripts/api/routes/orcid.ts:6-12`).
3. **Paso 3.** Perfil: `normalizeOrcid` valida formato y dígito de control; inválido → 400 "ORCID no válido" (`scripts/api/routes/orcid.ts:15-20`).
4. **Paso 4.** Consulta la caché en memoria (10 min; perfiles con tope 500 y búsquedas con tope 200) (`scripts/api/context.ts:73-83`).
5. **Paso 5.** Si no hay copia, llama a `GET {base}/{orcid}/record` o `GET {base}/expanded-search/?q=...&rows=8` con timeout de 15 s; 404 y 409 (registro desactivado) → `null` (`scripts/orcid-source.ts:131-139,148-171`).
6. **Paso 6.** Proyecta una lista blanca (nombre, instituciones, empleos y educación); perfil inexistente → 404 "No existe un registro ORCID público con ese iD" (`scripts/api/routes/orcid.ts:21-24`).
7. **Paso 7. Cierre.** Errores de red o servidor de ORCID → excepción → 502 (`scripts/api/router.ts:101-102`).

**C. Productos / entregables:** `[{orcid, name, institutions}]` o perfil público.

**D. Dependencias e interacciones:** ORCID (externo); P2. Los iD ORCID de los investigadores provienen de Metri-K y se muestran en perfiles y fichas.

---

## P11. Gestión del equipo de proyecto (escritura en Metri-K)

Es el único proceso del repositorio que **escribe en Metri-K**. Metri-K no autentica estas rutas; el BFF decide quién puede llamarlas (`scripts/projects-source.ts:95-96`).

**A. Entradas / insumos / fuentes**

| Insumo | Proveedor |
|---|---|
| Cookie `cris_admin` o `X-Admin-Token` | Administrador (P4, pasos 1-2) |
| Contraseña del centro y `X-Center-Id` | Director del centro (`src/infrastructure/photos/photo-admin.ts:52-54`) |
| Persona del equipo: `nombreCompleto` (≤200), `rol` (≤80), `cedula` opcional (4–15 dígitos) | Director del centro (`scripts/api/routes/projects.ts:25,66-69`) |
| Equipo vigente (con documentos) | Metri-K `GET /proyectos/seleccionados` en vivo, sin caché (`scripts/projects-source.ts:99-102`) |

**B. Procedimiento paso a paso (agregar o actualizar persona; entre corchetes, listar y quitar)**

1. **Paso 1. Inicio.** El director abre `/admin/proyectos/fotos`, se autentica y valida la contraseña de su centro con `GET /api/centers/{id}/access` (`src/presentation/pages/AdminProjectPhotosPage.tsx:139`, `scripts/api/routes/centers.ts:45-53`).
2. **Paso 2.** [Listar] `GET /api/projects/{id}/personal`: `authorizeAdmin` → `projectAccess` → `fetchStaff` (lectura en vivo); la respuesta es `no-store` y contiene documentos de identidad (`scripts/api/routes/projects.ts:44-52`, `scripts/projects-source.ts:99-102`).
3. **Paso 3.** [Agregar] `addStaff` envía `PATCH /api/projects/{id}/personal` con cabeceras `X-Center-Id` y `X-Center-Password` (`src/infrastructure/photos/photo-admin.ts:139-162`).
4. **Paso 4.** `authorizeAdmin` valida cookie o token (503/401 en caso contrario) (`scripts/api/router.ts:49-58,85-89`).
5. **Paso 5.** `projectAccess` verifica el centro activo y la contraseña con scrypt y que el proyecto pertenezca al centro; si no, 403 (`scripts/api/routes/center-access.ts:9-33`).
6. **Paso 6.** Valida el cuerpo (≤1 KB): nombre obligatorio ≤200, rol ≤80, cédula solo dígitos de 4 a 15; si no, 400 (`scripts/api/routes/projects.ts:55-73`).
7. **Paso 7.** `saveStaff` hace `PATCH {metrik}/proyectos/seleccionados/{id}/personal` con `nombreCompleto`, `rol` y `cedula` si existe; timeout de 20 s; si Metri-K no responde 2xx se lanza `Metri-K respondió {estado}` (`scripts/projects-source.ts:104-123`). [Quitar] `DELETE .../personal/{cedula}` tras validar la cédula (`scripts/api/routes/projects.ts:84-101`, `scripts/projects-source.ts:126-130`).
8. **Paso 8.** Un error de escritura se traduce en 502 (`orBadGateway`) y no se cambia nada localmente (`scripts/api/routes/projects.ts:61-79`).
9. **Paso 9.** `staffAfterWrite` invalida la caché de proyectos (`ctx.metrikProjects.reset()`) para que la página pública muestre el cambio de inmediato (`scripts/api/routes/projects.ts:36-40`).
10. **Paso 10. Cierre.** Responde 200 con el equipo vigente leído en vivo (`no-store`) (`scripts/api/routes/projects.ts:40`). No se guarda bitácora local de quién cambió qué (**[Comprobado]** por ausencia de código de auditoría en este flujo).

Diagrama de secuencia (código también en [diagrams/secuencia_p11_equipo_proyecto.mmd](diagrams/secuencia_p11_equipo_proyecto.mmd)):

```mermaid
sequenceDiagram
  autonumber
  participant A as Admin proyectos en el navegador
  participant R as router.ts
  participant K as projectAccess
  participant B as Metri-K
  A->>R: PATCH /api/projects/id/personal con cookie, X-Center-Id y X-Center-Password
  R->>R: authorizeAdmin valida cookie o X-Admin-Token
  R->>K: projectAccess
  K->>K: centro activo y verifyPassword con scrypt
  alt contrasena incorrecta o proyecto de otro centro
    K-->>A: 403
  else acceso concedido
    K-->>R: true
    R->>R: valida nombre, rol y documento
    alt datos invalidos
      R-->>A: 400
    else datos validos
      R->>B: PATCH /proyectos/seleccionados/id/personal con timeout 20 s
      alt Metri-K responde error o no responde
        B-->>R: error
        R-->>A: 502
      else escritura correcta
        B-->>R: 2xx
        R->>R: metrikProjects.reset invalida la cache
        R->>B: GET /proyectos/seleccionados lectura en vivo
        B-->>R: equipo vigente
        R-->>A: 200 lista del equipo no-store
      end
    end
  end
```

**C. Productos / entregables:** equipo del proyecto actualizado **en Metri-K** (no en `data/`) y reflejado en la ficha pública (nombres y roles; sin documentos).

**D. Dependencias e interacciones:** Metri-K (escritura sin autenticación en origen: la seguridad descansa en el BFF), P4 (sesión y contraseña de centro), P1 (ficha de proyecto). Consideraciones de datos personales (documentos de identidad): [02_productos_y_servicios.md](02_productos_y_servicios.md#119-consideraciones-de-seguridad-y-normativas) y [15_matriz_riesgos.md](15_matriz_riesgos.md).

---

## Resumen de procesos sin automatización

Ninguno de los once procesos se ejecuta por planificador. P1, P2, P8, P9 y P10 se activan por petición; P3 por una ejecución manual de `npm run build`; P4–P7 y P11 por acción de un administrador, editor o director de centro. No existen tareas programadas, colas ni sincronización periódica con Metri-K **[Comprobado]**: la actualización de datos depende de la expiración de la caché (10 min) y de la repetición manual del build. Ver [16_continuidad_operativa.md](16_continuidad_operativa.md).
