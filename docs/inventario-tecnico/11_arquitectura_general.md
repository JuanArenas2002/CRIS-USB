# Anexo C. Arquitectura general

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Este anexo presenta la arquitectura real de Unisimón Research con cuatro diagramas Mermaid (arquitectura, componentes, despliegue e integraciones), los flujos de información y las decisiones de arquitectura observadas. Los mismos diagramas están como archivos independientes en [diagrams/](diagrams/): `arquitectura_general.mmd`, `componentes.mmd`, `despliegue.mmd`, `integraciones.mmd`. Para detalle de capas y páginas, véase [ARCHITECTURE.md](../../ARCHITECTURE.md); para endpoints, [09_catalogo_endpoints.md](09_catalogo_endpoints.md); para módulos, [10_inventario_modulos.md](10_inventario_modulos.md); para stack e infraestructura, [04_infraestructura_tecnologica.md](04_infraestructura_tecnologica.md).

Etiquetas: **[Comprobado]** (código o producción), **[Inferido]** (deducción razonada), **PENDIENTE DE VALIDACIÓN**.

## 1. Descripción general

Unisimón Research es una aplicación web de una sola base de código con tres piezas [Comprobado]:

1. **Cliente (SPA con SSG):** React 19 con enrutamiento por rutas; las páginas públicas se **prerenderizan** en el build y el navegador las hidrata y refresca (`src/app/App.tsx`, `src/entry-client.tsx`, `src/entry-server.tsx`, `scripts/prerender.mjs`).
2. **BFF (Backend For Frontend) y servidor:** un solo proceso Node (`scripts/server.ts`) sirve los estáticos y delega `/api/*` a un router propio sin framework HTTP (`scripts/api/router.ts`). Es la **única puerta** a Metri-K desde el navegador.
3. **Almacenes propios:** archivos JSON/WebP en `data/` o Vercel Blob para fotos, logos, ranking, publicaciones, contraseñas de centros y configuración de UI (`scripts/stores.ts`).

Los datos maestros vienen de **Metri-K** (sistema institucional externo). El proyecto no tiene base de datos propia.

## 2. Diagrama de arquitectura general

Representa la implementación en producción comprobada (navegador, nginx, `server.ts`, router, caché, almacenes, fuentes externas y build). Elementos con líneas punteadas son opcionales o alternativos.

```mermaid
flowchart LR
  VIS["Navegador del visitante"]
  ADM["Navegador de administración"]
  subgraph SRVPROD["Servidor de producción metrik.unisimon.edu.co"]
    NGX["nginx 1.18.0 Ubuntu: proxy inverso"]
    subgraph NODEPROC["Proceso Node: npm start, scripts/server.ts"]
      SRV["server.ts: estáticos, /admin, /noticias, 404"]
      RTR["Router BFF: scripts/api/router.ts"]
      CCH["Caché en memoria 10 min y salud de fuentes"]
      PRX["Proxy /news-api hacia el backend de noticias"]
    end
    DIST[("dist/: HTML prerenderizado y assets")]
    DATA[("data/: JSON y WebP en disco")]
  end
  BLOB[("Vercel Blob cris/*: alternativa a data/")]
  MK["Metri-K: metrik.unisimon.edu.co/back/api"]
  ETL["API de colaboración: metrik.unisimon.edu.co/etl"]
  ORC["ORCID: pub.orcid.org/v3.0"]
  NEWS["Backend de noticias e IAM: FastAPI modulo_noticias"]
  BLD["Build: tsc, vite, SSR, prerender.mjs"]

  VIS -->|"HTTPS"| NGX
  ADM -->|"HTTPS"| NGX
  NGX -->|"proxy a PORT, CRIS_BASE_PATH=/investigacion"| SRV
  SRV -->|"/api/*"| RTR
  SRV -->|"/news-api/*"| PRX
  SRV -->|"lee"| DIST
  RTR --> CCH
  RTR -->|"almacenes por defecto"| DATA
  RTR -.->|"si hay BLOB_*"| BLOB
  CCH -->|"GET, y PATCH/DELETE de personal"| MK
  CCH -->|"GET"| ETL
  CCH -->|"GET"| ORC
  RTR -->|"requirePortal: auth/me"| NEWS
  PRX -->|"/api/*"| NEWS
  BLD -->|"GET sin caché"| MK
  BLD -->|"lee almacenes"| DATA
  BLD -->|"escribe"| DIST
```

Lectura: nginx recibe el tráfico HTTPS y lo reenvía al proceso Node; `server.ts` quita el prefijo `/investigacion`, atiende `/api/*` con el router, `/news-api/*` con el proxy y el resto con los archivos de `dist/` (`scripts/server.ts:178-198`). El router consulta Metri-K, la API de colaboración y ORCID a través de una caché en memoria de 10 minutos con respaldo «stale» (`scripts/api/cache.ts:46-59`). El build usa las mismas fuentes **sin caché** y escribe `dist/` (`scripts/prerender.mjs`).

## 3. Diagrama de componentes

Capas de `src/` (las dependencias apuntan hacia el dominio) y módulos de `scripts/api`.

```mermaid
flowchart TB
  subgraph SRC["src/: aplicación React 19"]
    ENT["entry-client.tsx y entry-server.tsx"]
    APP["app/App.tsx: rutas, QueryClient, proveedores"]
    PRE["presentation: pages, components, hooks"]
    APL["application: queries TanStack Query"]
    DOM["domain: entidades, funciones puras, puertos"]
    INF["infrastructure: api-client, repositorios http con Zod, noticias, ORCID, fotos, ranking"]
    SHA["shared: base, seo, navigation, contact, years"]
    I18["i18n: es, en, pt"]
  end
  subgraph SCR["scripts/: servidor Node y BFF"]
    SRV["server.ts: estáticos y proxy de noticias"]
    PAPI["public-api.ts: createPublicApi"]
    subgraph API["scripts/api"]
      RTR["router.ts"]
      RTS["routes/*.ts: 12 módulos de rutas más index.ts"]
      CTX["context.ts: accesores con caché"]
      CAC["cache.ts"]
      HTP["http.ts"]
      AAU["admin-auth.ts"]
      PAU["portal-auth.ts"]
    end
    SRCS["*-source.ts: grupos, centros, investigadores, proyectos, colaboración, ORCID"]
    STO["stores.ts, photo-store.ts, ods-store.ts, blob-store.ts, center-password.ts"]
    PRR["prerender.mjs y vercel-output.mjs"]
    VAPI["vercel-api.ts"]
  end
  ENT --> APP --> PRE
  PRE --> APL
  PRE --> SHA
  PRE --> I18
  APL --> DOM
  INF -->|"implementa puertos"| DOM
  APP -->|"inyecta repositorios"| INF
  PRE --> INF
  INF -->|"HTTP /api y /news-api"| SRV
  SRV --> PAPI --> RTR
  VAPI --> PAPI
  RTR --> RTS
  RTS --> CTX
  RTS --> HTP
  RTR --> AAU
  RTS --> PAU
  CTX --> CAC
  CTX --> SRCS
  CTX --> STO
  SRCS -.->|"reutiliza funciones puras"| DOM
  RTS -.->|"reutiliza funciones puras"| DOM
  PRR --> SRCS
  PRR --> STO
  PRR -->|"renderiza con dist-ssr"| ENT
```

Reglas observadas [Comprobado]:
- `domain` no importa React ni infraestructura; sus funciones puras (`queryAuthors`, `authorStats`, `summarizeGroup`…) las reutilizan por igual el navegador, el BFF y el prerender (`ARCHITECTURE.md`; importaciones `../../../src/domain/...` en `scripts/api/routes/*.ts`).
- `application` solo contiene fábricas `queryOptions` de TanStack Query y reglas de publicación (`toPublicProfile`, `toPublicCenterDetail`, `toPublicGroupDetail`); depende de los **puertos** de `domain` (por ejemplo `AuthorRepository`, `src/domain/authors/author-repository.ts`).
- `infrastructure` implementa esos puertos con repositorios HTTP validados con Zod; `src/entry-client.tsx:33-39` los compone y `App.tsx` los inyecta por contexto.
- `presentation` no hace `fetch` directo (las consultas van en hooks).
- En el servidor, `routes/*.ts` solo describen rutas; el acceso a datos y caché está en `context.ts` y las fuentes `*-source.ts`.

## 4. Diagrama de despliegue

Distingue lo comprobado en producción de la alternativa documentada en el README.

```mermaid
flowchart TB
  subgraph CLI["Clientes"]
    VIS["Navegador del visitante"]
    ADM["Navegador de administración"]
  end
  subgraph PRODC["Producción COMPROBADA en cabeceras: metrik.unisimon.edu.co/investigacion"]
    NGX["nginx 1.18.0 Ubuntu: host interno e IP PENDIENTE DE VALIDACIÓN"]
    NODE["Proceso Node npm start: puerto, gestor de procesos y versión PENDIENTE DE VALIDACIÓN"]
    DSK[("Disco del servidor: dist/ y data/, ruta PENDIENTE DE VALIDACIÓN")]
  end
  subgraph EXTS["Servicios externos"]
    MKB["Metri-K back/api"]
    ETLS["Colaboración etl"]
    ORCS["ORCID pública"]
    NWS["Backend de noticias FastAPI: ubicación PENDIENTE DE VALIDACIÓN"]
  end
  subgraph VERC["Alternativa documentada en README: pruebas en Vercel, estado PENDIENTE DE VALIDACIÓN"]
    VST["Estáticos: .vercel/output/static"]
    VFN["Función Node 22: api.func con el BFF"]
    VBL[("Vercel Blob: fotos, logos, ranking, ui-config")]
  end
  VIS -->|"HTTPS"| NGX
  ADM -->|"HTTPS"| NGX
  NGX -->|"proxy"| NODE
  NODE --> DSK
  NODE --> MKB
  NODE --> ETLS
  NODE --> ORCS
  NODE -->|"/news-api y requirePortal"| NWS
  VIS -.->|"HTTPS"| VST
  VST -.->|"/api/*"| VFN
  VFN -.-> VBL
  VFN -.-> MKB
  VST -.->|"/news-api/*: redirección al backend"| NWS
```

| Nodo | Estado | Evidencia |
|---|---|---|
| nginx 1.18.0 (Ubuntu) en `metrik.unisimon.edu.co` | [Comprobado] por cabecera `Server` | respuestas HTTP del 16/12/2026 |
| Proceso Node `npm start` con `CRIS_BASE_PATH=/investigacion` | [Inferido] (cabeceras coinciden con `scripts/server.ts:149-154` y `scripts/api/http.ts:82-87`) | `README.md` modalidad A |
| Host interno, IP, ruta en disco, puerto, gestor de procesos, versión de Node | PENDIENTE DE VALIDACIÓN (administrador del servidor) | — |
| Backend de noticias (FastAPI) | Activo [Comprobado: `/investigacion/news-api/` → 404 `{"detail":"Not Found"}`]; ubicación PENDIENTE DE VALIDACIÓN | — |
| Vercel (estáticos + función Node 22 + Blob) | Documentado (`README.md:71-73`, `scripts/vercel-output.mjs:36-65`); si está activo: PENDIENTE DE VALIDACIÓN | — |

## 5. Diagrama de integraciones

```mermaid
flowchart LR
  BFF["BFF de Unisimón Research: scripts/api"]
  PRER["prerender.mjs: build"]
  UI["Navegador: SPA"]
  subgraph MKS["Metri-K: back/api, sistema externo"]
    MG["Lectura: group, lineGroup, ods, investigator, center, lineCenter, resolutionCenter, proyectos/seleccionados"]
    MW["Escritura: PATCH y DELETE de personal de proyectos"]
  end
  COL["Colaboración etl: 3 GET de institution/affiliations y publications"]
  ORC["ORCID: record y expanded-search"]
  IAM["Backend de noticias: auth/me y auth/me/permissions"]
  NAPI["Backend de noticias: noticias, privacidad, usuarios, roles, analítica"]
  BLB["Vercel Blob: get, list, put, del"]
  DSK[("Disco data/")]
  UI -->|"/api/*"| BFF
  UI -->|"/news-api/* por proxy"| NAPI
  BFF --> MG
  BFF --> MW
  BFF --> COL
  BFF --> ORC
  BFF -->|"Cookie del navegador"| IAM
  BFF --> DSK
  BFF -.-> BLB
  PRER --> MG
  PRER --> DSK
  PRER -.-> BLB
```

El catálogo de cada llamada externa, con archivo y línea, está en la sección 9 de [09_catalogo_endpoints.md](09_catalogo_endpoints.md) (28 endpoints externos). El detalle de accesos y credenciales (solo mecanismo) está en [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md).

## 6. Flujos de información

### 6.1 Compilación y generación estática (build)

1. `npm run build` compila tipos (`tsc -b`), empaqueta el cliente, empaqueta el módulo SSR y ejecuta `scripts/prerender.mjs` (`package.json:8`).
2. `prerender.mjs` lee Metri-K **sin caché y sin tratamiento de error** (grupos, centros, directorio, perfiles, integrantes por grupo activo, proyectos) y los almacenes (fotos, logos, ranking) con la misma configuración que el BFF (`scripts/prerender.mjs:29-100`).
3. Renderiza con `dist-ssr/entry-server.js` las rutas `/`, `/investigadores`, fichas de investigadores indexables, `/grupos` y fichas activas, `/centros` y fichas activas, `/proyectos` y fichas, `/productos`, `/relacionamiento` (sin datos) y `/404` (`scripts/prerender.mjs:103-203`).
4. Escribe `sitemap.xml`, `robots.txt` (Disallow `/api/` y `/admin/`), `llms.txt` y, si se configuró, el archivo de verificación de Google (`scripts/prerender.mjs:206-243`).
5. Con `VERCEL=1` genera además `.vercel/output` (`scripts/vercel-output.mjs`).
6. Si Metri-K falla, el build falla; si `VITE_SITE_URL` no se define, el sitemap apunta a `localhost:5173` (`README.md:41`, `scripts/prerender.mjs:23`).

### 6.2 Visita pública (lectura)

1. El navegador pide una página; nginx la reenvía y `server.ts` entrega el HTML prerenderizado (Brotli precomprimido, `Cache-Control: no-cache`).
2. `entry-client.tsx` hidrata **solo si** la URL coincide con la página prerenderizada y no hay querystring, y el idioma es español; después, en un momento ocioso del navegador, invalida todas las consultas para refrescar los datos desde `/api` (`src/entry-client.tsx:43-54, 78`).
3. Cada consulta pasa por el cliente HTTP (tiempo máximo 15 s, validación Zod) y llega al router; el router lee la caché de 10 minutos o consulta Metri-K y proyecta a campos públicos (secciones 6.7 y 7.2).
4. Tras hidratar, el navegador pide `/api/ui-config`; el HTML prerenderizado **no** aplica esa configuración, por lo que un bloque ocultado desde el portal puede verse hasta la hidratación (`src/presentation/hooks/use-ui-config.ts:10-14`) [Comprobado en el levantamiento del frontend].

### 6.3 Administración con token (fotos, logos, ranking, publicaciones, proyectos)

1. El administrador abre una vista oculta (`/admin/fotos`, `/admin/centros`, `/admin/proyectos/fotos`, `/admin/ranking`, `/admin/produccion`); `server.ts` entrega `index.html` y la SPA resuelve la ruta (`scripts/server.ts:194-195`).
2. Introduce el token; el navegador hace `POST /api/admin/session`. Si es válido, el servidor devuelve una cookie `cris_admin` HttpOnly, SameSite=Strict de 8 h firmada con HMAC; el navegador **no** guarda el token (`scripts/api/routes/admin-session.ts:33-39`, `scripts/api/admin-auth.ts:10-32`).
3. Las escrituras (`PUT`/`PATCH`/`DELETE`) llevan esa cookie; el router exige credenciales válidas (503 sin token configurado, 401 si no son válidas) y ejecuta el handler (`scripts/api/router.ts:85-90`).
4. Las vistas de proyectos añaden la contraseña del centro en la cabecera `X-Center-Password`, verificada con scrypt contra `center-passwords.json` (`scripts/api/routes/center-access.ts`).
5. Fotos y logos se guardan como WebP (≤ 1 MB) en disco o Blob y se sirven con `?v=` inmutable.

### 6.4 Carga de Excel (ranking Unisimón y publicaciones Scopus)

1. El navegador interpreta el `.xlsx` con un lector propio (ZIP + `DecompressionStream`), sin librería de terceros (`src/infrastructure/ranking/xlsx.ts`).
2. Envía JSON `{rows}` al BFF (`PUT /api/ranking*` o `PUT /api/publications`).
3. El BFF cruza la cédula con el directorio de Metri-K (o el EID con la producción) y guarda **por id**, sin la cédula; responde `{published, notFound, inactive, invalid}` (`scripts/api/routes/ranking.ts:16-36, 67-88`; `scripts/api/routes/publications.ts:74-101`).

### 6.5 Portal administrativo de configuración de UI

1. El usuario inicia sesión en el backend de noticias (IAM); el navegador conserva su cookie.
2. Cada llamada a `/api/portal/*` reenvía la cookie al backend (`/api/auth/me` y `/permissions`), exige CSRF en escrituras y valida el permiso `portal.*` (`scripts/api/portal-auth.ts:43-100`).
3. El flujo es borrador → publicar con control optimista de versión; se guarda un único documento (`data/ui-config.json` o `cris/ui-config.json`) con historial y auditoría (`scripts/api/routes/ui-config.ts:61-74`). La lectura pública `/api/ui-config` devuelve solo lo publicado.

### 6.6 Noticias y privacidad

El navegador llama a `/news-api/*`; `server.ts` (o el proxy de Vite, o la regla de Vercel) lo reenvía a `{CRIS_NEWS_API_URL}/api/*` con la cookie y el CSRF, y añade `X-Forwarded-For` (`scripts/server.ts:76-103`). Las rutas `/noticias` y `/privacidad` no se prerenderizan.

### 6.7 Relacionamiento y ORCID

`/api/relations/*` consulta la API de colaboración (ETL) con caché por año; `/api/orcid/*` consulta ORCID con caché por término y por persona (topes de 200 y 500). Ambas tratan los fallos como 502 (`scripts/api/context.ts:73-113`).

## 7. Decisiones de arquitectura observadas

Se documentan como **observadas** (deducidas del código y de los comentarios), no como decisiones formalmente registradas; un registro formal de decisiones (ADR) solo existe para el portal administrativo en [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md). Quién las tomó y cuándo: PENDIENTE DE VALIDACIÓN.

| # | Decisión observada | Motivo según el código | Evidencia |
|---|---|---|---|
| D-01 | **SSG + refresco en segundo plano**: HTML generado en el build y datos refrescados desde `/api` tras hidratar | SEO y rendimiento; los cambios posteriores (fotos, ODS, datos) aparecen sin redesplegar | `src/entry-client.tsx:50-54`, `README.md:45` |
| D-02 | **BFF obligatorio con lista blanca de datos personales**: el navegador nunca llama a Metri-K; cada fuente proyecta solo campos públicos | Metri-K expone en origen cédulas, correos, teléfonos y hashes sin autenticación; no se corrige aquí | `ARCHITECTURE.md:64`, `scripts/groups-source.ts:41-85`, `scripts/investigators-source.ts:56-79`, `scripts/projects-source.ts:38-44` |
| D-03 | **Almacenes intercambiables disco/Blob** con interfaz común (`MapStore`, `PhotoStore`, `DocStore`) | El mismo código funciona en servidor propio y en Vercel (sin disco persistente) | `scripts/stores.ts:126-186`, `scripts/blob-store.ts` |
| D-04 | **Sin framework HTTP**: router por tabla `{match, methods, handler}` y servidor `node:http` | Simplicidad y ejecución nativa de `.ts` | `scripts/api/router.ts:30-46`, `scripts/server.ts:178` |
| D-05 | **Caché en memoria con respaldo «stale»** (10 min) y métricas de salud por fuente | Metri-K no ofrece filtros ni es rápido; se tolera su caída sirviendo la última copia buena | `scripts/api/cache.ts:1-62`; no escala horizontalmente |
| D-06 | **Dominio compartido**: funciones puras de `src/domain` usadas por navegador, BFF y prerender | Una sola implementación de filtros, ordenación y estadísticas | `scripts/api/routes/investigators.ts:2-9`, `scripts/api/routes/groups.ts:1-3` |
| D-07 | **Subruta configurable** (`CRIS_BASE_PATH`) fijada al compilar; el servidor acepta la URL con o sin prefijo | Publicación bajo `metrik.unisimon.edu.co/investigacion` | `scripts/server.ts:132-135, 179-184`, `vite.config.ts:43` |
| D-08 | **Sesión de administración en cookie HttpOnly firmada**, sin guardar el token en el navegador | Un XSS no puede leer el token; cambiar el token invalida las sesiones | `scripts/api/admin-auth.ts:8-32` |
| D-09 | **Autorización del portal delegada al IAM de noticias** (cookie + CSRF + permisos `portal.*`) | Reutiliza usuarios y roles ya existentes | `scripts/api/portal-auth.ts:1-4` |
| D-10 | **Excel interpretado en el navegador**; el BFF recibe JSON y no guarda cédulas | Evita una dependencia de servidor y el almacenamiento de documentos de identidad | `src/infrastructure/ranking/xlsx.ts`, `scripts/api/routes/ranking.ts:16-36` |
| D-11 | **Configuración de UI como un solo documento versionado** (borrador, publicado, historial ≤ 20, auditoría ≤ 1000) | Edición sin redespliegue con trazabilidad | `scripts/stores.ts:32`, `src/domain/ui-config/ui-config.ts` |
| D-12 | **Contraseña de centro con scrypt** (sal por contraseña, comparación en tiempo constante) para operaciones sobre proyectos | Delegar la edición a los directores de cada centro | `scripts/center-password.ts:5-17` |
| D-13 | **Estructura por capas con dependencias hacia el dominio** y páginas compuestas por piezas con `*-model.ts` puros | Pruebas unitarias directas y bajo acoplamiento | `ARCHITECTURE.md` |

### 7.1 Datos personales: qué sale y qué no

[Comprobado en el código] Lista blanca por fuente: **grupos** (el líder con nombre y perfiles científicos), **centros** (correo del centro y director con sus perfiles; la exposición pública es intencional según el commit b913907), **investigadores** (nombre, categoría, formación, ORCID, Scopus, CvLAC, Scholar y grupo principal; no cédula, correo ni teléfono), **proyectos** públicos (nombres y roles; las cédulas solo en la ruta de administración con token y contraseña de centro). En memoria, durante 10 minutos, residen las filas crudas de Metri-K por grupo (con datos personales) y el mapa cédula → id; nunca salen en respuestas (`scripts/api/context.ts:132-141`). No se reproducen aquí datos personales concretos.

### 7.2 Limitaciones arquitectónicas observadas

Resumen; el análisis completo y la valoración están en [15_matriz_riesgos.md](15_matriz_riesgos.md):
- **Un solo proceso y caché por proceso**; sin balanceo ni caché compartida.
- **Sin logging de peticiones ni de errores** (502 genérico sin registro, `scripts/api/router.ts:101-102`); sin límite de intentos en el inicio de sesión de administración ni en la contraseña de centro.
- **Build acoplado a la disponibilidad de Metri-K.**
- **Lectura-modificación-escritura sin bloqueo entre procesos** en almacenes y en la configuración de UI (`scripts/api/routes/ui-config.ts:59`); una lectura fallida puede resultar en una escritura posterior que reemplace datos (`scripts/blob-store.ts:100-123`, `scripts/ods-store.ts:124-130`).
- **El modo API independiente** (`scripts/public-api.ts:30-41`) no recibe las URL de colaboración, ORCID ni noticias.
- Código sin uso detectado (fuera de este anexo): véase [10_inventario_modulos.md](10_inventario_modulos.md).
