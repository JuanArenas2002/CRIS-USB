# V. Bases de datos y estructuras de datos

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

> Convenciones: **[Comprobado]** = visto en código/configuración; **[Inferido]** = deducción razonada; **PENDIENTE DE VALIDACIÓN** = no verificable desde el repositorio. Las rutas `ruta:línea` son relativas a la raíz del repositorio. Este capítulo **no reproduce valores** de contraseñas, hashes, tokens, cédulas, correos ni nombres de personas: solo estructura, ubicación y mecanismo.

## 1. Declaración: el proyecto no tiene motor de base de datos propio

**[Comprobado]** Unisimón Research **no incorpora ni administra un motor de base de datos**. Evidencia:

| Aspecto | Resultado | Evidencia |
|---|---|---|
| Cliente o driver de BD (SQL, NoSQL, ORM) | Ninguno en las dependencias. Solo hay paquetes de UI, estado, i18n, validación (`zod`) y el SDK de Vercel Blob. | `package.json:18-37` (`dependencies`) |
| Imports de drivers en el código | Ninguno (búsqueda de `pg`, `mysql`, `sqlite`, `mongodb`, `prisma`, `typeorm`, `sequelize`, `knex`, `redis`, `drizzle` en `scripts/`, `src/` y `vite.config.ts`: 0 resultados). | `scripts/`, `src/` |
| Archivos de esquema, migraciones, SQL o bases embebidas (`*.sql`, `migrations/`, `schema.prisma`, `*.sqlite`, `*.db`) | No existen fuera de `node_modules`. | búsqueda en el árbol del repositorio |
| Vistas, funciones, procedimientos almacenados, disparadores, índices | **No aplican**: no hay motor. | — |
| Persistencia propia | Archivos JSON y WebP en disco, o los mismos como objetos en Vercel Blob. | `scripts/stores.ts:126-186` |
| Datos maestros | Los provee la API REST de Metri-K (sistema institucional externo). | `scripts/api/context.ts:28` |

Por tanto, en este capítulo "tabla" significa **entidad lógica** (un mapa JSON, un archivo o un recurso de una API) y "esquema" significa **almacén o fuente**. El modelo entidad-relación de la sección 6 es un **modelo lógico derivado del código**, no un esquema físico.

### 1.1 Campos de la plantilla

| Campo de la plantilla | Respuesta |
|---|---|
| Bases de datos utilizadas | Ninguna propia. Consume la BD institucional de Metri-K **a través de su API REST** (motor, versión, nombre de BD y esquema: **PENDIENTE DE VALIDACIÓN**, sistema externo). Guarda sus propios datos en almacenes de archivos JSON/WebP (disco o Vercel Blob). |
| Finalidad | Metri-K: datos maestros de investigadores, grupos, centros, proyectos, producción Scopus y colaboración. Almacenes propios: datos que Metri-K aún no tiene (fotos, logos, página oficial y contraseña de centro, ranking Unisimón, ranking de publicaciones, configuración de UI). Referencia en el código: `scripts/ods-store.ts:1-6` ("Metri-K aún no los tiene… Migrar a Metri-K cuando el backend los soporte"). |
| Estructura y diccionario | Sección 4 (diccionario con la tabla exacta Esquema / Tabla / Campo…). |
| MER | Sección 6 y archivos `diagrams/mer_dominio.mmd`, `diagrams/mer_almacenes.mmd`, `diagrams/mer_ui_config.mmd`. |
| Motor / versión / servidor / usuario de BD | No aplica para el portal. Para Metri-K: **PENDIENTE DE VALIDACIÓN** (confirmaría el equipo de Metri-K / responsable de la plataforma institucional). |

## 2. Inventario de fuentes y almacenes de datos

Resumen: **4 fuentes externas** (Metri-K, API de colaboración ETL, ORCID público, backend de noticias/IAM), **11 almacenes propios activos** (8 archivos JSON y 3 carpetas de imágenes WebP) más **1 archivo huérfano** (`data/ods.json`), y **una familia de cachés en memoria** (13 cachés con nombre más los memos de Blob). En total: **16 fuentes y almacenes inventariados** (4 externas + 11 propias + 1 huérfano) y la familia de cachés.

> Nota de conteo: los 11 almacenes son fotos, logos, fotos de proyectos, páginas oficiales, contraseñas de centro, ranking general, ranking Top 12, ranking Top 60, ranking ocultos, publicaciones y configuración de UI (`scripts/stores.ts:126-186`). Tres son carpetas de imágenes y ocho son archivos JSON.

| # | Fuente / almacén | Tipo | Motor o formato | Ubicación por defecto | Variable | Estado |
|---|---|---|---|---|---|---|
| F1 | Metri-K (BD institucional detrás de API REST) | Externa, solo lectura (más PATCH/DELETE del personal de proyectos) | HTTP + JSON; motor de BD **PENDIENTE DE VALIDACIÓN** | `https://metrik.unisimon.edu.co/back/api` | `CRIS_METRIK_URL` | Implementado |
| F2 | API de colaboración (ETL de Metri-K) | Externa, solo lectura | HTTP + JSON | `https://metrik.unisimon.edu.co/etl` | `CRIS_COLLAB_URL` | Implementado |
| F3 | ORCID API pública v3.0 | Externa, solo lectura | HTTP + JSON | `https://pub.orcid.org/v3.0` | `CRIS_ORCID_URL` | Implementado |
| F4 | Backend de noticias e IAM (FastAPI `modulo_noticias`) | Externa (fuera del repo) | HTTP + JSON; su BD **PENDIENTE DE VALIDACIÓN** | `http://localhost:8005` por defecto del código; `.env.example` apunta a `https://metrik.unisimon.edu.co/noticias` | `CRIS_NEWS_API_URL` | Implementado (integración) |
| A1 | Fotos de investigadores | Almacén propio | WebP, 1 archivo por id | `data/photos/{id}.webp` · Blob `cris/photos/{id}.webp` | `CRIS_PHOTOS_DIR` | Implementado |
| A2 | Logos de centros | Almacén propio | WebP | `data/logos/{id}.webp` · Blob `cris/logos/{id}.webp` | `CRIS_LOGOS_DIR` | Implementado |
| A3 | Fotos de proyectos | Almacén propio | WebP; clave = proyecto×100+posición | `data/project-photos/{clave}.webp` · Blob `cris/project-photos/{clave}.webp` | `CRIS_PROJECT_PHOTOS_DIR` | Implementado |
| A4 | Páginas oficiales de centros | Almacén propio | JSON mapa `{idCentro: URL}` | `data/center-sites.json` · Blob `cris/center-sites.json` | `CRIS_CENTER_SITES_FILE` | Implementado |
| A5 | Contraseñas de centro (hash) | Almacén propio, **secreto** | JSON mapa `{idCentro: "sal:hash"}` | `data/center-passwords.json` · Blob `cris/center-passwords.json` | `CRIS_CENTER_PASSWORDS_FILE` | Implementado |
| A6 | Ranking de productividad (general) | Almacén propio | JSON mapa por id de investigador | `data/ranking.json` · Blob `cris/ranking.json` | `CRIS_RANKING_FILE` | Implementado |
| A7 | Ranking Top 12 | Almacén propio | JSON, misma estructura que A6 | `data/ranking-top12.json` · Blob `cris/ranking-top12.json` | derivado de `CRIS_RANKING_FILE` | Implementado |
| A8 | Ranking Top 60 | Almacén propio | JSON, misma estructura que A6 | `data/ranking-top60.json` · Blob `cris/ranking-top60.json` | derivado de `CRIS_RANKING_FILE` | Implementado |
| A9 | Investigadores ocultos del ranking | Almacén propio | JSON mapa `{id: true}` | `data/ranking-hidden.json` · Blob `cris/ranking-hidden.json` | `CRIS_RANKING_HIDDEN_FILE` | Implementado |
| A10 | Ranking de publicaciones Scopus | Almacén propio | JSON mapa por puesto (≈4,8 MB en el equipo de desarrollo) | `data/publications.json` · Blob `cris/publications.json` | `CRIS_PUBLICATIONS_FILE` (no figura en `.env.example`) | Implementado |
| A11 | Configuración de UI del portal | Almacén propio | Documento JSON único | `data/ui-config.json` (**versionado en git**) · Blob `cris/ui-config.json` | `CRIS_UI_CONFIG_FILE` | Implementado |
| A12 | `data/ods.json` | Archivo huérfano | JSON (44 bytes; contenido no inspeccionado) | `data/ods.json` | ninguna | **Sin uso (código muerto)** |
| C1 | Cachés en memoria del BFF | Volátil | Mapas de JavaScript en el proceso | memoria | — | Implementado |

Evidencia de las rutas por defecto y los nombres de variable: `scripts/stores.ts:24-32` (constantes), `scripts/stores.ts:196-209` (lectura de variables), `scripts/stores.ts:147-162` (claves de Blob), `scripts/stores.ts:165-166` y `:179-182` (Top 12/Top 60 junto al ranking general). `data/ods.json` no tiene referencias en `scripts/`, `src/` ni `vite.config.ts` (búsqueda de `ods.json`: 0 resultados en código); `scripts/ods-store.ts` conserva el nombre por historia, pero ya no guarda ODS.

### 2.1 F1. Metri-K: contrato observado

**[Comprobado]** El BFF consume Metri-K solo con `GET` (más `PATCH`/`DELETE` del personal de proyectos). Todas las lecturas pasan por `getData`, que exige respuesta HTTP correcta y un cuerpo con propiedad `data` de tipo arreglo, con tiempo límite de 20 s y **sin reintentos** (`scripts/groups-source.ts:129-138`). Las llamadas simultáneas se limitan con `mapLimit` (`scripts/groups-source.ts:141-152`). **No se envía ninguna credencial**: las cabeceras son solo `Accept` y, en escrituras, `Content-Type` (`scripts/groups-source.ts:130-133`, `scripts/projects-source.ts:105-110`); el propio código lo declara ("Metri-K no autentica estas rutas", `scripts/projects-source.ts:96`) y `ARCHITECTURE.md:64` afirma que Metri-K expone datos personales sin autenticación y con CORS abierto (**[Inferido]** de ambas fuentes; no se probó directamente contra Metri-K).

| Método y ruta (base `CRIS_METRIK_URL`) | Archivo:línea | Campos que el BFF lee (nombres de campo; sin valores) | Uso |
|---|---|---|---|
| `GET /group` | `scripts/groups-source.ts:41-85,160` | `id`, `code`, `name`, `state`, `type`, `lastCategory`, `url`, `date_created`, `municipality.name`, `municipality.department.name`, `leader.*` (nombre, apellido, `name_standard`, `orcid`, `cvlac`, `google_scholar`, `id_scopus`), `centers[].id`, `centers[].state` | Grupos |
| `GET /lineGroup/group/{id}` | `scripts/groups-source.ts:106-117,171` | `id`, `code`, `name`, `state`, `objective`, `achievements`, `impact` | Líneas de grupo |
| `GET /group/categories/{id}` | `scripts/groups-source.ts:119-127,172` | `convocation.nombre`, `convocation.fecha_inicio`, `category` | Historial de categorías |
| `GET /ods/group/{id}` | `scripts/groups-source.ts:173,178` | `number` | ODS de grupo |
| `GET /investigator` | `scripts/investigators-source.ts:59-79,174` | `id`, `state_gruplac`, `person.name`, `person.lastname`, `name_standard`, `person.level_education`, `lastCategory`, `orcid`, `id_scopus`, `cvlac`, `google_scholar`, `groupMain.{id,name,code}`; además `person.documentNumber` y `person.documentNumber2` (campos sensibles, solo en memoria; ver 7) | Directorio |
| `GET /investigator/seleccionados` | `scripts/investigators-source.ts:81-147,175` | `id`, `authorsIds[].authorId`, `authorsIds[].indice_h`, `produccion.totales.{publicacionesScopus,total}`, `produccion.publicacionesScopus[]`, `produccion.trabajosDeFormacion[]`, `produccion.desarrollosTecnologicos[]` | Destacados, índice H, producción |
| `GET /investigator/group/{id}` | `scripts/api/context.ts:138`, `scripts/investigators-source.ts:310`, `scripts/groups-source.ts:191-205` | campos de `/investigator` más `contracted`, `state_gruplac`, `site.name` | Integrantes y conteo por sede |
| `GET /group/investigator/{id}` | `scripts/investigators-source.ts:289` | campos de `/group` | Grupos de un investigador |
| `GET /center` | `scripts/centers-source.ts:18-60,93` | `id`, `code`, `name`, `acronym`, `state`, `date_created`, `municipality.{name,code,department.name}`, `correo`, `director.person.{name,lastname,email}`, `director.{orcid,cvlac,google_scholar,id_scopus}` | Centros |
| `GET /lineCenter/center/{id}` | `scripts/centers-source.ts:62-66,96` | `id`, `code`, `name`, `state` | Líneas de centro |
| `GET /ods/center/{id}` | `scripts/centers-source.ts:97,103` | `number` | ODS de centro |
| `GET /resolutionCenter/center/{id}` | `scripts/centers-source.ts:69-80,98,122` | `id`, `number`, `type`, `date`, `description`, `file` (PDF en base64) | Resoluciones (el PDF se pide bajo demanda y sin caché) |
| `GET /center/investigator/{id}` | `scripts/centers-source.ts:131` | campos de `/center` | Centros de un investigador |
| `GET /proyectos/seleccionados` | `scripts/projects-source.ts:54-93,100,134` | `id`, `codigo`, `titulo`, `centros[]`, `grupos[]`, `areaOcde`, `year`, `periodo`, `estadoProyecto`, `entidadFinanciadora`, `aliados`, `recursosMovilizados`, `empresaTerritorio`, `problema`, `solucion`, `objetivo`, `resultados`, `beneficiarios`, `evidencias`, `ods[]`, `personal[]`, `lideres[]`, `productos[]` | Proyectos y equipo |
| `PATCH /proyectos/seleccionados/{id}/personal` | `scripts/projects-source.ts:117-123` | cuerpo `{cedula?, nombreCompleto, rol}` | **Escritura** en Metri-K |
| `DELETE /proyectos/seleccionados/{id}/personal/{cédula}` | `scripts/projects-source.ts:125-130` | solo la ruta | **Escritura** en Metri-K |

Fuentes asociadas (misma organización, otro prefijo):

| Fuente | Ruta | Archivo:línea | Campos leídos |
|---|---|---|---|
| F2 colaboración (`CRIS_COLLAB_URL`) | `GET {base}/api/collaboration/institution/affiliations/publications?year_from&year_to&include_publications=false` | `scripts/collaboration-source.ts:93-103` | `by_iso3.*.{iso2,iso3,iso_numeric,country,collaboration_type,total_publications,total_citations}` |
| F2 colaboración | `GET {base}/api/collaboration/institution/affiliations/{País}/publications` | `scripts/collaboration-source.ts:79-90` | `publications[].{eid,title,year,doi,journal,doc_type,citations,partner_institutions}` |
| F2 colaboración | `GET {base}/api/collaboration/institution/publications` (≈1,8 MB según el código) | `scripts/collaboration-source.ts:105-124` | `publicaciones[].{anio,tipo,paises_externos}` |
| F3 ORCID | `GET {base}/{orcid}/record` (tiempo límite 15 s; 404/409 → sin perfil) | `scripts/orcid-source.ts:131-142` | registro público proyectado a `OrcidProfile` (`src/domain/orcid/orcid.ts:58-74`) |
| F3 ORCID | `GET {base}/expanded-search/?q=…&rows=8` | `scripts/orcid-source.ts:151-171` | `orcid-id`, `credit-name`, `given-names`, `family-names`, `institution-name` (el correo se descarta) |

La proyección a lista blanca ocurre en `toPublicGroup`, `toPublicInvestigator`, `toPublicCenter`, `toPublicProject` y similares: los campos personales de origen (documento, correo, teléfono, hashes de contraseña) **no salen del servidor** (`scripts/groups-source.ts:1-3`, `scripts/investigators-source.ts:1-4`, `scripts/centers-source.ts:1-3`). Excepciones intencionales publicadas: correo del centro y del director, nombre y roles del equipo de proyectos (ver `scripts/centers-source.ts:46-51`; el commit b913907 lo declara intencional).

**PENDIENTE DE VALIDACIÓN (Metri-K):** motor y versión de la BD, nombre de BD y esquema, contrato formal (OpenAPI o documento equivalente), límites de uso, política de autenticación real de la API, y si existe ambiente de pruebas. Lo podría confirmar el equipo responsable de Metri-K.

### 2.2 Almacenes propios: detalle

Interfaz común (`MapStore`, `PhotoStore`, `DocStore`) con dos implementaciones: disco y Vercel Blob (`scripts/ods-store.ts:15-21`, `scripts/photo-store.ts:46-52`, `scripts/stores.ts:35-39`). **Selección** (`scripts/stores.ts:141-164`): si existe `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID` (o variables con otro prefijo reconocidas por su valor, `scripts/stores.ts:192-193`) → Vercel Blob; si no y se ejecuta en Vercel → modo "sin almacén" (lecturas vacías, escrituras fallan con mensaje, `scripts/stores.ts:84-124`); si no → disco.

| Almacén | Formato y clave | Quién escribe | Quién lee | Normalización y restricciones |
|---|---|---|---|---|
| A1 fotos | `{id}.webp`; WebP real (cabecera RIFF…WEBP), máx. 1 MB | `PUT/PATCH/DELETE /api/investigators/{id}/photo` con token admin (`scripts/api/routes/images.ts:38-54,75-81`); solo investigadores publicados (`images.ts:80`) | `GET` público de la foto (`images.ts:24-36`); `scripts/api/context.ts:143-149`; `scripts/prerender.mjs` | `isWebp` y `MAX_PHOTO_BYTES` (`scripts/photo-store.ts:8-17`); versión = instante de última subida (`photo-store.ts:19-20`); `{id}` 1 a 12 dígitos (`photo-store.ts:72`) |
| A2 logos | `{id}.webp`, igual que A1 | `PUT/PATCH/DELETE /api/centers/{id}/logo` con token (`images.ts:83-89`); solo centros activos | `GET` público; `context.ts:118-128`; prerender | igual que A1 |
| A3 fotos de proyecto | `{proyecto×100+posición}.webp`; posición 0 = principal, 1 a 12 = galería | `PUT/PATCH/DELETE /api/projects/{id}/photos/{slot}` con token **y** contraseña del centro (`images.ts:91-103`, `scripts/api/routes/center-access.ts:22-33`) | `GET` público; `context.ts:114-117`; prerender | `projectPhotoKey` (`photo-store.ts:28`); tope de 12 fotos de galería (`photo-store.ts:27`); el proyecto debe existir en Metri-K (`images.ts:98-100`) |
| A4 páginas oficiales | `{"idCentro": "https://…"}` | `PUT /api/centers/{id}/website` con token (`scripts/api/routes/centers.ts:78-97`) | `context.ts:118-128` | `normalizeWebsite`: URL http(s) con punto en el host, máx. 300 caracteres, asume https si falta esquema (`scripts/ods-store.ts:24-33`); `null` o `""` borran |
| A5 contraseñas de centro | `{"idCentro": "<sal 32 hex>:<hash 128 hex>"}` | `PUT /api/centers/{id}/password` con token (`centers.ts:55-76`) | `scripts/api/routes/center-access.ts:7-16` (verificación) | `normalizePasswordHash` solo acepta ese formato (`scripts/center-password.ts:6,19-21`); mínimo 8 caracteres (`center-password.ts:5`); scrypt con `scryptSync(password, sal de 16 bytes, 64)` y `timingSafeEqual` (`center-password.ts:8-17`); los parámetros de costo son los de Node por defecto **[Inferido]** (no se fijan en el código) |
| A6 a A8 ranking | `{"idInv": {index, rank, centerRank, center}}` | `PUT/PATCH/DELETE /api/ranking`, `/api/ranking/top12`, `/api/ranking/top60` con token (`scripts/api/routes/ranking.ts:67-88`), a partir del Excel que el navegador lee | `scripts/api/context.ts:173-181` | `normalizeRanking`: índice 0–100 con un decimal, puesto entero >0, `center` ≤40 caracteres, `centerRank` solo si hay centro (`ods-store.ts:41-50`); 1 a 10 000 filas y ≤1 MB (`ranking.ts:8,38-39`; `scripts/api/http.ts:6`); **la cédula se usa para cruzar con Metri-K y no se guarda** (`ranking.ts:16-36`); un investigador repetido conserva el mejor puesto (`ranking.ts:33`) |
| A9 ocultos | `{"idInv": true}` | `PUT /api/ranking/{id}` y `PUT /api/ranking/visibility` con token (`ranking.ts:91-131`) | `context.ts:173-181`, `publishAuthors` | `normalizeFlag`: solo `true` se guarda (`ods-store.ts:36`); sobrevive a cargar otro Excel (`scripts/stores.ts:70`) |
| A10 publicaciones | `{"puesto": StoredPublication}` | `PUT/PATCH/DELETE /api/publications` con token (`scripts/api/routes/publications.ts:74-101`) | `context.ts:201-214`, `/api/publications*` | `normalizePublication` (`ods-store.ts:59-95`): `eid` con patrón `2-s2.0-` más 6 a 15 dígitos, título ≤600, `abstract` ≤6000, `issn` con formato NNNN-NNNN (máx. 4), `areas` ≤5, `countries` ≤60, `correspondenceAuthors` ≤20, `score` 0–100 con 2 decimales; 1 a 10 000 filas y ≤16 MB (`publications.ts:14,85`; `http.ts:9`); un EID repetido conserva el mejor puesto (`publications.ts:30`); el cuartil se guarda pero no se publica (`src/domain/publications/publication.ts:4-5,40-41`) |
| A11 configuración de UI | Documento `{version, draft, published, publishedAt, publishedBy, history, audit}` | `PUT/DELETE /api/portal/config/*` con sesión del IAM de noticias y permisos `portal.*` (`scripts/api/routes/ui-config.ts:61-74,93-162`) | `GET /api/ui-config` público (`ui-config.ts:76-82`) y `GET /api/portal/config`, `/audit` | Límites: historial ≤20, auditoría ≤1000, texto ≤2000 caracteres, ≤3000 textos por idioma (`src/domain/ui-config/ui-config.ts:41-44`); cuerpo ≤256 KB (`routes/ui-config.ts:25`); validación contra el catálogo (`ui-config.ts:136-189`); lectura tolerante: cualquier documento inválido → vacío (`ui-config.ts:255-277`) |

Todas las escrituras en disco son **atómicas por reemplazo**: se escribe un temporal `{archivo}.{pid}.tmp` y se hace `renameSync` (`scripts/ods-store.ts:131-136`, `scripts/photo-store.ts:89-95`, `scripts/stores.ts:51-56`), sin `fsync`. Claves de los mapas: solo `^\d{1,12}$` (`scripts/ods-store.ts:98-105`).

En Vercel Blob las escrituras son `put` con `allowOverwrite: true` y `addRandomSuffix: false`, tipo de acceso `private` por defecto (`CRIS_BLOB_ACCESS`, `scripts/stores.ts:145`); las lecturas usan `useCache: false` (`scripts/blob-store.ts:37-41`) y una caché por instancia de 30 s (`blob-store.ts:35,43-57`).

### 2.3 Archivos presentes en `data/` (solo nombres y tamaños)

| Elemento local | Versionado en git | Observación |
|---|---|---|
| `data/ui-config.json` (≈46 KB) | **Sí** (única excepción de `.gitignore`: `.gitignore:6-8`) | Escrito también en tiempo de ejecución; claves de primer nivel: `version`, `draft`, `published`, `publishedAt`, `publishedBy`, `history`, `audit`. Contiene nombres de personas en la auditoría: no se reproducen. |
| `data/ranking.json` (≈24 KB), `ranking-top12.json`, `ranking-top60.json`, `ranking-hidden.json` | No | Ranking por id. |
| `data/publications.json` (≈4,8 MB) | No | Ranking de publicaciones. |
| `data/center-sites.json` | No | Páginas oficiales. |
| `data/center-passwords.json` | No | **Secreto** (hashes); no se abrió. |
| `data/ods.json` (44 bytes) | No | **Huérfano**: ninguna referencia en el código. |
| `data/photos/` (4 archivos), `data/logos/` (1), `data/project-photos/` (6) | No | Imágenes WebP con nombre numérico (ids). |

Evidencia de exclusión: `.gitignore:6` (`data/*`) y excepción `.gitignore:8` (`!data/ui-config.json`); `git ls-files data` solo lista `data/ui-config.json`. La instantánea corresponde al equipo de desarrollo del 16/12/2026; el contenido de `data/` en **producción** es **PENDIENTE DE VALIDACIÓN**. La estructura de los JSON no versionados se documenta a partir del código (`scripts/ods-store.ts`); la inspección directa de su estructura no se realizó en este levantamiento.

### 2.4 Cachés en memoria del BFF (volátiles)

| Caché | TTL / tope | Dónde | Notas |
|---|---|---|---|
| Metri-K: grupos, centros, proyectos, directorio de investigadores, filas de integrantes por grupo (`staffRows`) | 10 min; respaldo con la última copia buena si la fuente falla, sin edad máxima | `scripts/api/cache.ts:1,46-62`; `scripts/api/context.ts:85-87,133-142` | `reset()` tras escribir el equipo de un proyecto (`routes/projects.ts:37-41`) |
| `groupsOf`, `centersOf`, `groupMembers` (por clave) | 10 min; **sin tope** de claves | `context.ts:151-165`; `cache.ts:70-81` | Crecimiento ilimitado teórico |
| ORCID: perfil por persona y búsqueda por término | 10 min; tope 500 y 200 (descarta el más antiguo) | `context.ts:73-83` | — |
| Colaboración por año, producción institucional por año, publicaciones por país | 10 min; sin tope | `context.ts:90-113` | — |
| Memos de Blob (versiones de imágenes y mapas JSON) | 30 s | `scripts/blob-store.ts:35,43-57` | Se invalidan al escribir en esa instancia |
| `sourceHealth` (salud de fuentes: último error truncado a 300 caracteres y contadores) | por proceso | `cache.ts:3-38`; `GET /api/portal/sources` | Métrica en memoria |
| **Sin caché** a propósito | — | fotos, logos, ranking, publicaciones, configuración de UI (`context.ts:88,114-125,173-214`; `scripts/api/routes/ui-config.ts:30`) | Un cambio del admin se ve de inmediato |

**[Comprobado]** Las cachés están en el proceso: no se comparten entre instancias ni sobreviven a un reinicio. En memoria también residen, durante 10 min, las filas crudas de Metri-K por grupo (con datos personales; `context.ts:132-141`) y el mapa cédula→id del directorio (`scripts/investigators-source.ts:192-198`); no salen del servidor.

### 2.5 F4. Backend de noticias e IAM (externo)

**[Comprobado]** Fuera de este repositorio. El BFF lo usa para (a) autorizar el portal administrativo reenviando solo la cookie a `/api/auth/me` y `/api/auth/me/permissions` con 5 s de tiempo límite (`scripts/api/portal-auth.ts:15,43-100`) y (b) hacer de proxy `/news-api/*` → `/api/*` (`scripts/server.ts:76-103`). En producción `/investigacion/news-api/` responde 404 con cuerpo `{"detail":"Not Found"}`, típico de FastAPI (**[Inferido]**, verificación en producción del 16/12/2026). Su base de datos, esquema, versión y respaldos: **PENDIENTE DE VALIDACIÓN** (responsable del módulo de noticias). El portal solo guarda del usuario `{id, nombre}` dentro de la auditoría de `ui-config`.

## 3. Estructuras de datos: formato de cada almacén

```text
data/ranking.json              { "<idInvestigador>": { "index": 0..100, "rank": n, "centerRank": n|null, "center": "<sigla>"|null } }
data/ranking-hidden.json       { "<idInvestigador>": true }
data/publications.json         { "<puesto>": StoredPublication }          # un EID por puesto
data/center-sites.json         { "<idCentro>": "https://…" }
data/center-passwords.json     { "<idCentro>": "<sal>:<hash>" }           # sin valores en este inventario
data/ui-config.json            ConfigDocument                             # un solo documento
data/photos/{id}.webp          imagen WebP, ≤1 MB
data/logos/{id}.webp           imagen WebP, ≤1 MB
data/project-photos/{k}.webp   k = idProyecto*100 + posición (0..12)
```

## 4. Diccionario de datos

Criterios: **Esquema** = almacén o fuente; **Tabla** = entidad lógica; **PK** = clave del mapa JSON (o `id` de Metri-K); **FK** = referencia al `id` de una entidad de Metri-K; **Nulable** = "Sí" si el código tolera o produce `null` o ausencia, "No" si el código descarta el registro cuando falta. En `api:Metri-K` el tipo es el que el código espera. Los campos marcados *(sensible)* se citan solo por nombre; sus valores nunca se registran.

### 4.1 Almacenes propios

| Esquema | Tabla | Campo | Tipo de dato | PK/FK | Nulable | Descripción |
|---|---|---|---|---|---|---|
| store:ranking (también store:ranking-top12 y store:ranking-top60) | ranking | id (clave del mapa) | string numérica, 1 a 12 dígitos | PK; FK → Metri-K `investigator.id` | No | Investigador al que pertenece la fila. |
| store:ranking | ranking | index | número 0–100, un decimal | — | No | Índice de productividad Unisimón. |
| store:ranking | ranking | rank | entero > 0 | — | No | Puesto general (se renumera entre los publicados). |
| store:ranking | ranking | centerRank | entero > 0 | — | Sí | Puesto dentro del centro; solo si hay `center`. |
| store:ranking | ranking | center | string ≤40 | — | Sí | Sigla del centro con el que figura en el Excel. |
| store:ranking-hidden | ranking_hidden | id (clave del mapa) | string numérica | PK; FK → Metri-K `investigator.id` | No | Investigador oculto en `/admin/ranking`. |
| store:ranking-hidden | ranking_hidden | (valor) | booleano `true` | — | No | Solo se guardan entradas `true`; `false` elimina la entrada. |
| store:publications | publication | rank (clave del mapa) | entero > 0 (string en la clave) | PK | No | Puesto en el Excel (1 = mayor puntaje). |
| store:publications | publication | eid | string `2-s2.0-` + 6 a 15 dígitos | UK lógico; vínculo con la producción Scopus de Metri-K | No | Identificador Scopus; un EID repetido conserva el mejor puesto. |
| store:publications | publication | score | número 0–100, 2 decimales | — | No | Puntaje del modelo (fuera de rango → 0). |
| store:publications | publication | title | string ≤600 | — | No | Título. |
| store:publications | publication | doi | string `10.NNNN/…` | — | Sí | DOI validado por patrón. |
| store:publications | publication | abstract | string ≤6000 | — | Sí | Resumen. |
| store:publications | publication | year | entero > 1900 | — | Sí | Año. |
| store:publications | publication | type | string ≤40 | — | Sí | Tipo documental de Scopus. |
| store:publications | publication | journal | string ≤300 | — | Sí | Revista. |
| store:publications | publication | issn | lista de string NNNN-NNNN (≤4) | — | Sí (lista vacía) | ISSN impreso y electrónico. |
| store:publications | publication | language | string de 2 a 3 letras minúsculas | — | Sí | Código ISO 639. |
| store:publications | publication | quartile | `Q1`–`Q4` | — | Sí | Solo servidor: nunca sale por publicación. |
| store:publications | publication | areas | lista de string (≤5) | — | Sí (lista vacía) | Grandes áreas de la revista. |
| store:publications | publication | citations | entero ≥ 0 | — | No (0 por defecto) | Citas. |
| store:publications | publication | openAccess | booleano | — | No (false) | Acceso abierto. |
| store:publications | publication | international | booleano | — | No (false) | Coautoría internacional. |
| store:publications | publication | countries | lista de string (≤60) | — | Sí (lista vacía) | Países de afiliación. |
| store:publications | publication | correspondence | booleano | — | No (false) | Autor de correspondencia institucional. |
| store:publications | publication | correspondenceAuthors | lista de string (≤20) | — | Sí (lista vacía) | Autores de correspondencia (no se reproducen). |
| store:publications | publication | authorsCount | entero > 0 | — | Sí | Número de autores. |
| store:center-sites | center_site | id (clave del mapa) | string numérica | PK; FK → Metri-K `center.id` | No | Centro activo. |
| store:center-sites | center_site | website | string URL http(s) ≤300 | — | No | Página oficial del centro. |
| store:center-passwords | center_password | id (clave del mapa) | string numérica | PK; FK → Metri-K `center.id` | No | Centro activo. |
| store:center-passwords | center_password | hash *(secreto)* | string `sal(32 hex):hash(128 hex)` | — | No | Verificador scrypt. **Sin valores en este documento.** |
| store:photos | investigator_photo | id (nombre `{id}.webp` / clave `cris/photos/{id}.webp`) | entero 1 a 12 dígitos | PK; FK → Metri-K `investigator.id` | No | Una foto por investigador publicado. |
| store:photos | investigator_photo | contenido | binario WebP ≤1 MB | — | No | Imagen cuadrada convertida en el navegador. |
| store:photos | investigator_photo | versión (derivada) | entero (ms) | — | No | `mtime` del archivo o `uploadedAt` de Blob; forma `?v=` de la URL. No se almacena como campo. |
| store:logos | center_logo | id (`{id}.webp`) | entero | PK; FK → Metri-K `center.id` | No | Un logo por centro activo. |
| store:logos | center_logo | contenido | binario WebP ≤1 MB | — | No | Logo. |
| store:project-photos | project_photo | clave (`{clave}.webp`) | entero = proyecto×100+posición | PK | No | Posición 0 = principal; 1 a 12 = galería. |
| store:project-photos | project_photo | idProyecto (derivado: ⌊clave/100⌋) | entero | FK → Metri-K `proyecto.id` | No | Proyecto al que pertenece. |
| store:project-photos | project_photo | contenido | binario WebP ≤1 MB | — | No | Foto. |
| store:ui-config | config_document | version | entero ≥ 0 | PK (versión vigente) | No | Sube en cada escritura; control optimista de concurrencia. |
| store:ui-config | config_document | draft | UiConfig | — | No | Borrador. |
| store:ui-config | config_document | published | UiConfig | — | No | Publicado (lo que lee `GET /api/ui-config`). |
| store:ui-config | config_document | publishedAt | string ISO | — | Sí | Fecha de la última publicación. |
| store:ui-config | config_document | publishedBy | string | — | Sí | Nombre de quien publicó (no se reproduce). |
| store:ui-config | config_document | history | lista de PublishedVersion (≤20) | — | No (lista vacía) | Más reciente primero; permite revertir. |
| store:ui-config | config_document | audit | lista de AuditEntry (≤1000) | — | No (lista vacía) | Más reciente primero. |
| store:ui-config | ui_config | components | mapa `{idComponente: ComponentConfig}` | PK = id de componente del catálogo | No | Configuración por componente. |
| store:ui-config | ui_config | texts | mapa `{lang: {claveI18n: texto}}` | PK = lang + clave | No | Textos por idioma (`es`, `en`, `pt`). |
| store:ui-config | component_config | visible | booleano | — | Sí | Solo si el componente es ocultable. |
| store:ui-config | component_config | items | lista de string | — | Sí | Columnas o métricas ordenables. |
| store:ui-config | component_config | limit | entero dentro del rango del catálogo | — | Sí | Tamaño de página o "top N". |
| store:ui-config | published_version | version | entero | PK | No | Versión publicada. |
| store:ui-config | published_version | publishedAt | string ISO | — | No | Fecha. |
| store:ui-config | published_version | publishedBy | string | — | No | Autor (no se reproduce). |
| store:ui-config | published_version | config | UiConfig | — | No | Copia de la configuración de esa versión. |
| store:ui-config | audit_entry | at | string ISO | — | No | Instante. |
| store:ui-config | audit_entry | actor | `{id, name}` | FK lógica → usuario del IAM de noticias | No | Quién actuó; `name` no se reproduce. |
| store:ui-config | audit_entry | action | `draft.update`, `draft.discard`, `draft.rollback`, `publish` | — | No | Acción. |
| store:ui-config | audit_entry | target | string (`component:<id>`, `text:<lang>:<clave>`, `all`) | — | No | Elemento afectado. |
| store:ui-config | audit_entry | before / after | JSON | — | Sí | Valores anterior y nuevo. |

Evidencia: `scripts/ods-store.ts:24-95`, `scripts/center-password.ts:5-21`, `scripts/photo-store.ts:8-44`, `src/domain/ui-config/ui-config.ts:8-17,41-44,191-221`, `src/domain/publications/publication.ts:21-54`, `src/domain/authors/author.ts:70-80`.

### 4.2 Fuentes externas (contrato observado)

| Esquema | Tabla | Campo | Tipo de dato | PK/FK | Nulable | Descripción |
|---|---|---|---|---|---|---|
| api:Metri-K /investigator | investigator | id | number | PK | No | Id del investigador. |
| api:Metri-K /investigator | investigator | state_gruplac | boolean | — | No | Solo `true` se publica. |
| api:Metri-K /investigator | investigator | person.name, person.lastname, name_standard | string | — | Sí (uno basta) | Nombre (`fullName`, `scripts/groups-source.ts:33-39`). |
| api:Metri-K /investigator | investigator | person.level_education | string | — | Sí | Nivel de formación. |
| api:Metri-K /investigator | investigator | lastCategory | string | — | Sí | Categoría Minciencias del investigador. |
| api:Metri-K /investigator | investigator | orcid | string | — | Sí | ORCID iD. |
| api:Metri-K /investigator | investigator | id_scopus | string | — | Sí | Identificador Scopus. |
| api:Metri-K /investigator | investigator | cvlac, google_scholar | string URL | — | Sí | Solo se aceptan hosts de Minciencias y Google Scholar. |
| api:Metri-K /investigator | investigator | groupMain.id, .name, .code | number, string | FK → `group.id` | Sí | Grupo principal. |
| api:Metri-K /investigator | investigator | person.documentNumber, person.documentNumber2 *(sensible)* | string o number | — | Sí | Solo para cruzar el ranking en memoria; nunca se publican ni guardan. |
| api:Metri-K /investigator/seleccionados | investigator_selected | id | number | PK; FK → `investigator.id` | No | Investigador destacado. |
| api:Metri-K /investigator/seleccionados | investigator_selected | authorsIds[].authorId, .indice_h | string, string numérica | — | Sí | Perfiles Scopus; se toma el de mayor índice H. |
| api:Metri-K /investigator/seleccionados | investigator_selected | produccion.totales.publicacionesScopus, .total | number | — | Sí | Totales. |
| api:Metri-K /investigator/seleccionados | scopus_publication | id, eid, title, year, sourceTitle, documentType, citedBy, doi, link, authors | number, string, number | PK = id | Sí salvo `id` y `title` | Publicación Scopus del investigador. |
| api:Metri-K /investigator/seleccionados | thesis | id, titulo, year, tipo, programa, enlace_bonga, autores | number, string | PK = id | Sí salvo `id` y `titulo` | Trabajo de formación. |
| api:Metri-K /investigator/seleccionados | tech_development | id, title, year, subtype, company | number, string | PK = id | Sí salvo `id` y `title` | Desarrollo tecnológico. |
| api:Metri-K /group | group | id | number | PK | No | Id del grupo. |
| api:Metri-K /group | group | code, name | string | — | No | Sin ellos el registro se descarta. |
| api:Metri-K /group | group | state | boolean | — | No | `true` = activo. |
| api:Metri-K /group | group | type, lastCategory, url, date_created | string | — | Sí | Tipo, categoría, URL de GrupLAC, fecha de creación. |
| api:Metri-K /group | group | municipality.name, municipality.department.name | string | — | Sí | Ciudad y departamento. |
| api:Metri-K /group | group | leader.* (nombre, apellido, `name_standard`, `orcid`, `cvlac`, `google_scholar`, `id_scopus`) | string | — | Sí | Líder del grupo. |
| api:Metri-K /group | group | centers[].id, centers[].state | number, boolean | FK → `center.id` | Sí | Solo el id de centros activos. |
| api:Metri-K /lineGroup/group/{id} | group_line | id, code, name, state, objective, achievements, impact | number, string, boolean | PK = id; FK → `group.id` (por la ruta) | Sí salvo `id` y `name` | Línea de investigación. |
| api:Metri-K /group/categories/{id} | group_category | convocation.nombre, convocation.fecha_inicio, category | string | FK → `group.id` (por la ruta) | No (`nombre` y `category`) | Historial por convocatoria. |
| api:Metri-K /ods/group/{id}, /ods/center/{id} | ods_assignment | number | string numérica | FK → `group.id` o `center.id` (por la ruta) | No | Número de ODS (1 a 17). |
| api:Metri-K /investigator/group/{id} | group_member | contracted, state_gruplac, site.name | boolean, boolean, string | FK → `group.id` (por la ruta) | Sí | Conteo de contratados por sede; el resto de campos es el de `investigator`. |
| api:Metri-K /center | center | id | number | PK | No | Id del centro. |
| api:Metri-K /center | center | code, name | string | — | No | `N/A` descarta el registro. |
| api:Metri-K /center | center | acronym, state, date_created | string, boolean, string | — | Sí | Sigla, activo, fecha. |
| api:Metri-K /center | center | municipality.name, .code, .department.name | string | — | Sí | Ciudad, código DANE, departamento. |
| api:Metri-K /center | center | correo | string | — | Sí | Correo del centro (publicado, intencional). |
| api:Metri-K /center | center | director.person.name, .lastname, .email; director.orcid, .cvlac, .google_scholar, .id_scopus | string | — | Sí | Director (publicado: nombre, correo e identificadores académicos). |
| api:Metri-K /lineCenter/center/{id} | center_line | id, code, name, state | number, string, boolean | PK = id; FK → `center.id` (por la ruta) | Sí salvo `id` y `name` | Línea del centro. |
| api:Metri-K /resolutionCenter/center/{id} | center_resolution | id, number, type, date, description, file | number, string, string base64 | PK = id; FK → `center.id` | Sí salvo `id` | Resolución; `file` es el PDF en base64 y no viaja en el listado. |
| api:Metri-K /proyectos/seleccionados | project | id | number | PK | No | Id del proyecto. |
| api:Metri-K /proyectos/seleccionados | project | codigo, titulo | string | — | No | Sin ellos se descarta. |
| api:Metri-K /proyectos/seleccionados | project | centros[], grupos[] | lista de string (nombres) | **sin FK**: referencia por nombre | Sí | Vínculo por nombre, frágil. |
| api:Metri-K /proyectos/seleccionados | project | areaOcde, year, periodo, estadoProyecto, entidadFinanciadora, aliados, recursosMovilizados, empresaTerritorio, problema, solucion, objetivo, resultados, beneficiarios, evidencias | string, number | — | Sí | Descripción del proyecto. |
| api:Metri-K /proyectos/seleccionados | project | ods[] | lista de string ("ODS n: …") | FK lógica → ODS | Sí | ODS del proyecto. |
| api:Metri-K /proyectos/seleccionados | project_staff | personal[].cedula *(sensible)*, .nombreCompleto (o .nombre), .rol | string | PK lógica = cédula | Sí (`nombreCompleto` requerido) | Equipo; la cédula solo la ve el admin del centro. |
| api:Metri-K /proyectos/seleccionados | project_staff | lideres[].nombre | string | — | Sí | Formato antiguo, sin rol. |
| api:Metri-K /proyectos/seleccionados | project_product | productos[].titulo, .tipo, .subtipo, .anio, .estado, .url | string, number | — | Sí salvo `titulo` | Producto del proyecto. |
| api:ETL /collaboration (afiliaciones) | country_collaboration | by_iso3.*.iso2, iso3, iso_numeric, country, collaboration_type, total_publications, total_citations | string, number | PK = iso3 | No (`iso2`, `iso3`, `iso_numeric`, `country`) | Colaboración por país. |
| api:ETL /collaboration (país) | country_publication | eid, title, year, doi, journal, doc_type, citations, partner_institutions | string, number, lista | PK = eid | Sí salvo `eid` y `title` | Publicaciones en coautoría con un país. |
| api:ETL /collaboration (institución) | institution_publication | anio, tipo, paises_externos | number, string, lista | — | Sí | Solo para contar por año. |
| api:ORCID /expanded-search | orcid_search_hit | orcid-id, credit-name, given-names, family-names, institution-name | string, lista | PK = orcid-id | Sí salvo `orcid-id` y nombre | Resultado de búsqueda (el correo se descarta). |
| api:ORCID /record | orcid_profile | ver `OrcidProfile` (`src/domain/orcid/orcid.ts:58-74`) | — | PK = orcid | Sí | Perfil público proyectado; no se persiste. |

### 4.3 Entidades de dominio expuestas por la API pública

| Esquema | Tabla | Campo | Tipo de dato | PK/FK | Nulable | Descripción |
|---|---|---|---|---|---|---|
| api:public /api/investigators | Author | id | number | PK (= `investigator.id`) | No | Id. |
| api:public /api/investigators | Author | name | string | — | No | Nombre. |
| api:public /api/investigators | Author | category | `emerito`, `senior`, `asociado`, `junior` | — | Sí | Categoría (`src/domain/authors/author.ts:24-30`). |
| api:public /api/investigators | Author | degree, orcid, scopusId, cvlacUrl, scholarUrl | string | — | Sí | Formación e identificadores. |
| api:public /api/investigators | Author | mainGroup | `{id, name, code}` | FK → Group.id | Sí | Grupo principal. |
| api:public /api/investigators | Author | metrics | AuthorMetrics | — | Sí | Solo destacados. |
| api:public /api/investigators | Author | photoUrl | string URL | — | Sí | Foto del almacén A1. |
| api:public /api/investigators | Author | centers | lista de CenterRef | FK → Center.id | Sí | Centros activos a los que aporta. |
| api:public /api/investigators | Author | ranking | AuthorRanking | — | Sí | Fila de A6. |
| api:public /api/investigators | Author | tiers | `{top12?, top60?}` de AuthorRanking | — | Sí | Filas de A7 y A8. |
| api:public /api/investigators | Author | tierOnly | booleano | — | Sí | Solo figura en un Top. |
| api:public /api/investigators | AuthorMetrics | hIndex, scopusPublications, products | number | — | `hIndex` Sí | Métricas. |
| api:public /api/investigators | AuthorRanking | index, rank, centerRank, center | number, string | — | `centerRank` y `center` Sí | Ranking (ya renumerado). |
| api:public /api/investigators/{id} | ScopusPublication | id, title, year, journal, type, citedBy, doi, url, authors | number, string | PK = id | Sí salvo `id`, `title`, `citedBy` | Producción Scopus (`author.ts:90-100`). |
| api:public /api/investigators/{id} | Thesis | id, title, year, level, program, url, authors | number, string | PK = id | Sí salvo `id`, `title` | Trabajo de formación (`author.ts:102-111`). |
| api:public /api/investigators/{id} | TechDevelopment | id, title, year, kind, company | number, string | PK = id | Sí salvo `id`, `title` | Desarrollo tecnológico (`author.ts:113-119`). |
| api:public /api/groups | Group | id, code, name, active | number, string, booleano | PK = id | No | Datos básicos (`src/domain/groups/group.ts:5-28`). |
| api:public /api/groups | Group | type, category, gruplacUrl, city, department, foundedYear | string, number | — | Sí | Datos descriptivos. |
| api:public /api/groups | Group | leader | `{name, orcid, cvlacUrl, scholarUrl, scopusId}` | — | Sí | Líder. |
| api:public /api/groups | Group | ods | lista de ODS.id | FK → ODS.id | No (vacía) | ODS ascendentes. |
| api:public /api/groups | Group | centerIds | lista de number | FK → Center.id | Sí | Centros activos. |
| api:public /api/groups | Group | lines | lista `{id, name}` | — | No (vacía) | En el listado. |
| api:public /api/groups/{id} | GroupLine | id, code, name, objective, achievements, impact | number, string | PK = id | Sí salvo `id`, `name` | Línea (`group.ts:44-51`). |
| api:public /api/groups/{id} | CategoryRecord | convocation, year, category | string, number | — | `year` Sí | Historial de categorías (`group.ts:59-64`). |
| api:public /api/centers | Center | id, code, name, active | number, string, booleano | PK = id | No | Centro (`src/domain/centers/center.ts:14-39`). |
| api:public /api/centers | Center | acronym, createdAt, foundedYear, city, department, daneCode, email | string, number | — | Sí | Datos descriptivos; `email` es el correo institucional del centro. |
| api:public /api/centers | Center | director | CenterDirector | — | Sí | Director. |
| api:public /api/centers | Center | ods | lista de ODS.id | FK → ODS.id | No (vacía) | ODS. |
| api:public /api/centers | Center | linesCount | number | — | No | Conteo de líneas. |
| api:public /api/centers | Center | logoUrl, website | string | — | Sí | Provienen de los almacenes A2 y A4. |
| api:public /api/centers | CenterDirector | name, email, orcid, cvlacUrl, scholarUrl, scopusId | string | — | Sí salvo `name` | Datos públicos del director (`center.ts:4-11`). |
| api:public /api/centers/{id} | CenterLine | id, code, name | number, string | PK = id | `code` Sí | Línea del centro. |
| api:public /api/centers/{id} | CenterResolution | id, number, type, date, description, hasFile | number, string, booleano | PK = id | Sí salvo `id`, `hasFile` | Resolución; el PDF se sirve aparte. |
| api:public /api/projects | Project | id, code, title | number, string | PK = id | No | Proyecto (`src/domain/projects/project.ts:26-60`). |
| api:public /api/projects | Project | centers, groups | lista de string (nombres) | sin FK (por nombre) | No (vacía) | Relación por nombre. |
| api:public /api/projects | Project | area, year, startYear, endYear, status, funder, allies, resources, territory, problem, solution, objective, results, beneficiaries, evidence | string, number | — | Sí | Contenido del proyecto. |
| api:public /api/projects | Project | ods | lista de ODS.id | FK → ODS.id | No (vacía) | ODS. |
| api:public /api/projects | Project | team | lista de ProjectMember | — | No (vacía) | Equipo (sin cédula). |
| api:public /api/projects | Project | products | lista de ProjectProduct | — | No (vacía) | Productos. |
| api:public /api/projects | Project | photoUrl, gallery | string, lista `{slot, url}` | — | `photoUrl` Sí | Fotos del almacén A3. |
| api:public /api/projects | ProjectMember | name, role | string | — | `role` Sí | Integrante. |
| api:public /api/projects | ProjectProduct | title, type, subtype, year, status, url | string, number | — | Sí salvo `title` | Producto. |
| api:public /api/publications | Publication (RankedPublication + ListedPublication) | todos los campos de `publication` (A10) salvo `quartile`, más `authors` y `position` | ver A10 | PK = rank | ver A10 | Publicación con autores cruzados por EID (`publication.ts:56-63`). |
| api:public /api/publications | PublicationAuthor | id, name, published | number, string, booleano | FK → Author.id | No | Autor de Metri-K; `published` indica si tiene perfil público. |
| api:public (catálogo en código) | ODS | id, name, short, color | number, string | PK = id (1 a 17) | No | Catálogo fijo de 17 ODS (`src/domain/ods/ods.ts:5-23`). |
| api:public /api/relations/countries | CountryCollaboration | iso2, iso3, isoNumeric, country, local, publications, citations | string, booleano, number | PK = iso3 | No | Colaboración por país (`src/domain/relations/relations.ts:4-16`). |
| api:public /api/relations/countries/{ISO3}/publications | CountryPublication | eid, title, year, doi, journal, docType, citations, partners | string, number, lista | PK = eid | Sí salvo `eid`, `title`, `citations` | Publicación en coautoría (`relations.ts:25-36`). |
| api:public /api/orcid/{orcid} | OrcidProfile | orcid, displayName, givenName, familyName, biography, country, employments, educations… | string, listas | PK = orcid | Sí salvo `orcid`, `displayName` | Perfil público de ORCID (no persistido). |
| api:public /api/ui-config y /api/portal/* | ConfigDocument, AuditEntry | ver 4.1 (`store:ui-config`) | — | — | — | Entidades del portal administrativo. |

Resumen de cobertura del diccionario (**56 entidades o "tablas"**):

| Bloque | Esquemas | Entidades ("tablas") |
|---|---|---|
| 4.1 Almacenes propios | 9 esquemas `store:*` (ranking —con sus variantes Top 12 y Top 60—, ranking-hidden, publications, center-sites, center-passwords, photos, logos, project-photos, ui-config) | 13: ranking, ranking_hidden, publication, center_site, center_password, investigator_photo, center_logo, project_photo, config_document, ui_config, component_config, published_version, audit_entry |
| 4.2 Fuentes externas | 16 esquemas `api:` (11 endpoints de Metri-K, 3 de la API de colaboración, 2 de ORCID) | 21: 16 de Metri-K, 3 de colaboración, 2 de ORCID |
| 4.3 Dominio público | `api:public` | 22: Author, AuthorMetrics, AuthorRanking, ScopusPublication, Thesis, TechDevelopment, Group, GroupLine, CategoryRecord, Center, CenterDirector, CenterLine, CenterResolution, Project, ProjectMember, ProjectProduct, Publication, PublicationAuthor, ODS, CountryCollaboration, CountryPublication, OrcidProfile (ConfigDocument y AuditEntry ya están contadas en 4.1) |

## 5. Relaciones entre entidades y su propósito

| Relación | Cardinalidad | Mecanismo | Propósito |
|---|---|---|---|
| Investigador → grupo principal | N:1 (opcional) | `groupMain` en Metri-K | Mostrar el grupo en la tarjeta |
| Investigador ↔ grupo (integrante) | N:M | `GET /investigator/group/{id}` y `GET /group/investigator/{id}` | Fichas de grupo y perfil de investigador |
| Investigador ↔ centro | N:M | `GET /center/investigator/{id}` | Centros a los que aporta |
| Grupo ↔ centro | N:M | `group.centers[].id` (solo activos) | Relacionar grupos con centros |
| Grupo → líneas e historial | 1:N | rutas `/lineGroup/group/{id}`, `/group/categories/{id}` | Ficha del grupo |
| Centro → líneas, resoluciones | 1:N | rutas `/lineCenter/…`, `/resolutionCenter/…` | Ficha del centro |
| Grupo, centro, proyecto ↔ ODS | N:M | rutas `/ods/…`; en proyecto, lista de textos | Alinear con la Agenda 2030 |
| Proyecto ↔ centro, proyecto ↔ grupo | N:M **por nombre** (sin id) | comparación sin tildes ni mayúsculas (`src/domain/projects/project.ts:68-70`) | Listar proyectos por centro; **frágil si cambia el nombre** |
| Proyecto → equipo, productos | 1:N | campos `personal`, `lideres`, `productos` | Ficha del proyecto |
| Investigador → ranking, oculto, foto | 1:0..1 | clave del mapa = `investigator.id` | Decidir quién se publica y con qué puesto |
| Centro → logo, página, contraseña | 1:0..1 | clave = `center.id` | Identidad del centro y protección de sus proyectos |
| Proyecto → fotos | 1:0..13 | clave = proyecto×100+posición | Foto principal y galería |
| Publicación ↔ investigador | N:M | EID en la producción Scopus de los destacados (`investigators-source.ts:178-183`; `context.ts:208-213`) | Mostrar autores de cada publicación; `unlinked` = sin autor publicado |
| País → publicaciones | 1:N | rutas de colaboración | Mapa de relacionamiento |
| Documento de configuración → versiones, auditoría | 1:N | listas dentro del mismo documento | Rollback y trazabilidad |

## 6. Modelo entidad-relación (modelo lógico)

> Es un **modelo lógico derivado del código** (`src/domain/*`, `scripts/*-source.ts`, `scripts/stores.ts`). No describe tablas físicas: las "claves" son identificadores de Metri-K o claves de mapas JSON, y los vínculos "por nombre" no tienen integridad referencial. Copias del mismo código: `diagrams/mer_dominio.mmd`, `diagrams/mer_almacenes.mmd`, `diagrams/mer_ui_config.mmd`.

### 6.1 Dominio publicado

```mermaid
erDiagram
    %% Modelo logico derivado de src/domain/* y scripts/*-source.ts (no es un esquema fisico)
    AUTHOR {
        int id PK "id de Metri-K"
        string name
        string category "emerito, senior, asociado, junior"
        string degree
        string orcid
        string scopusId
        string cvlacUrl
        string scholarUrl
        int mainGroupId FK "groupMain de Metri-K"
        string photoUrl "asignada por el portal"
    }
    AUTHOR_METRICS {
        int authorId PK, FK
        int hIndex
        int scopusPublications
        int products
    }
    SCOPUS_PUBLICATION {
        int id PK
        int authorId FK
        string title
        int year
        string doi
    }
    THESIS {
        int id PK
        int authorId FK
        string title
        string level
    }
    TECH_DEVELOPMENT {
        int id PK
        int authorId FK
        string title
        string company
    }
    RESEARCH_GROUP {
        int id PK "id de Metri-K"
        string code
        string name
        boolean active
        string type "institucional, interinstitucional"
        string category "A1, A, B, C, D, RECONOCIDO"
        string gruplacUrl
        string city
        string department
        int foundedYear
    }
    GROUP_LINE {
        int id PK
        int groupId FK
        string code
        string name
        string objective
    }
    CATEGORY_RECORD {
        int groupId FK
        string convocation
        int year
        string category
    }
    CENTER {
        int id PK "id de Metri-K"
        string code
        string acronym
        string name
        boolean active
        string daneCode
        string email "correo institucional del centro"
        string logoUrl "asignada por el portal"
        string website "asignada por el portal"
    }
    CENTER_DIRECTOR {
        int centerId PK, FK
        string name
        string orcid
        string scopusId
    }
    CENTER_LINE {
        int id PK
        int centerId FK
        string name
    }
    CENTER_RESOLUTION {
        int id PK
        int centerId FK
        string number
        string type
        date date
        boolean hasFile
    }
    PROJECT {
        int id PK "id de Metri-K"
        string code
        string title
        string area
        int startYear
        int endYear
        string status
        string funder
        string photoUrl "asignada por el portal"
    }
    PROJECT_MEMBER {
        int projectId FK
        string name
        string role
    }
    PROJECT_PRODUCT {
        int projectId FK
        string title
        string type
        int year
        string url
    }
    PUBLICATION {
        int rank PK "puesto en el Excel"
        string eid UK
        string title
        int year
        float score
        boolean openAccess
        boolean international
    }
    ODS {
        int id PK "1 a 17, catalogo fijo en codigo"
        string name
        string color
    }
    COUNTRY_COLLABORATION {
        string iso3 PK
        string iso2
        string isoNumeric
        string country
        boolean local
        int publications
        int citations
    }
    COUNTRY_PUBLICATION {
        string eid PK
        string iso3 FK
        string title
        int year
        string doi
    }

    AUTHOR }o--o| RESEARCH_GROUP : "grupo principal"
    AUTHOR }o--o{ RESEARCH_GROUP : "integrante (GET /investigator/group/id)"
    AUTHOR }o--o{ CENTER : "aporta (GET /center/investigator/id)"
    AUTHOR ||--o| AUTHOR_METRICS : "solo seleccionados"
    AUTHOR ||--o{ SCOPUS_PUBLICATION : produce
    AUTHOR ||--o{ THESIS : dirige
    AUTHOR ||--o{ TECH_DEVELOPMENT : desarrolla
    RESEARCH_GROUP }o--o{ CENTER : "centerIds (solo activos)"
    RESEARCH_GROUP ||--o{ GROUP_LINE : tiene
    RESEARCH_GROUP ||--o{ CATEGORY_RECORD : "historial de categoria"
    CENTER ||--o| CENTER_DIRECTOR : dirige
    CENTER ||--o{ CENTER_LINE : tiene
    CENTER ||--o{ CENTER_RESOLUTION : "resoluciones (PDF bajo demanda)"
    PROJECT }o--o{ CENTER : "por NOMBRE (sin FK)"
    PROJECT }o--o{ RESEARCH_GROUP : "por NOMBRE (sin FK)"
    PROJECT ||--o{ PROJECT_MEMBER : "personal"
    PROJECT ||--o{ PROJECT_PRODUCT : productos
    PUBLICATION }o--o{ AUTHOR : "firma, cruce por EID"
    RESEARCH_GROUP }o--o{ ODS : aporta
    CENTER }o--o{ ODS : aporta
    PROJECT }o--o{ ODS : aporta
    COUNTRY_COLLABORATION ||--o{ COUNTRY_PUBLICATION : "publicaciones en coautoria"
```

### 6.2 Almacenes propios y su vínculo con los ids de Metri-K

```mermaid
erDiagram
    %% Almacenes propios del portal (JSON/WebP en disco o Vercel Blob). Las claves de cada mapa son ids de Metri-K.
    %% Modelo logico derivado de scripts/stores.ts y scripts/ods-store.ts; no es un esquema fisico.
    METRIK_INVESTIGATOR {
        int id PK "Metri-K GET /investigator"
    }
    METRIK_CENTER {
        int id PK "Metri-K GET /center"
    }
    METRIK_PROJECT {
        int id PK "Metri-K GET /proyectos/seleccionados"
    }
    STORE_PHOTOS {
        int id PK, FK "data/photos/id.webp o cris/photos/id.webp"
        binary webp "max 1 MB"
        int version "mtime o uploadedAt, en ms"
    }
    STORE_LOGOS {
        int id PK, FK "data/logos/id.webp"
        binary webp "max 1 MB"
    }
    STORE_PROJECT_PHOTOS {
        int key PK "proyecto x 100 + posicion (0 a 12)"
        int projectId FK
        binary webp "max 1 MB"
    }
    STORE_RANKING {
        int id PK, FK "data/ranking.json (y top12, top60)"
        float index "0 a 100, un decimal"
        int rank "entero positivo"
        int centerRank "nulable"
        string center "sigla, max 40"
    }
    STORE_RANKING_HIDDEN {
        int id PK, FK "data/ranking-hidden.json"
        boolean hidden "solo true"
    }
    STORE_PUBLICATIONS {
        int rank PK "data/publications.json, clave = puesto"
        string eid UK
        string title
        float score "0 a 100"
        string quartile "solo servidor"
    }
    STORE_CENTER_SITES {
        int id PK, FK "data/center-sites.json"
        string website "URL http(s), max 300"
    }
    STORE_CENTER_PASSWORDS {
        int id PK, FK "data/center-passwords.json"
        string hash "formato sal:hash scrypt, sin valores en este documento"
    }

    METRIK_INVESTIGATOR ||--o| STORE_PHOTOS : "foto"
    METRIK_INVESTIGATOR ||--o| STORE_RANKING : "ranking general"
    METRIK_INVESTIGATOR ||--o| STORE_RANKING_HIDDEN : "oculto"
    METRIK_CENTER ||--o| STORE_LOGOS : logo
    METRIK_CENTER ||--o| STORE_CENTER_SITES : "pagina oficial"
    METRIK_CENTER ||--o| STORE_CENTER_PASSWORDS : "contrasena"
    METRIK_PROJECT ||--o{ STORE_PROJECT_PHOTOS : "principal y galeria"
    STORE_PUBLICATIONS }o--o{ METRIK_INVESTIGATOR : "EID en produccion Scopus"
```

### 6.3 Documento de configuración de UI

```mermaid
erDiagram
    %% Documento unico de configuracion de UI (data/ui-config.json o cris/ui-config.json).
    %% Derivado de src/domain/ui-config/ui-config.ts:196-221; no es un esquema fisico.
    CONFIG_DOCUMENT {
        int version PK "sube en cada escritura (control optimista)"
        string publishedAt "ISO, nulable"
        string publishedBy "nulable"
    }
    UI_CONFIG {
        string role PK "draft o published"
        int documentVersion FK
    }
    COMPONENT_CONFIG {
        string componentId PK "clave del catalogo"
        string role FK
        boolean visible
        string items "lista de columnas o metricas"
        int limit
    }
    TEXT_OVERRIDE {
        string lang PK "es, en, pt"
        string key PK "namespace:ruta.con.puntos"
        string role FK
        string text "max 2000 caracteres"
    }
    PUBLISHED_VERSION {
        int version PK "max 20 en historial"
        string publishedAt
        string publishedBy
    }
    AUDIT_ENTRY {
        string at PK "ISO"
        string action "draft.update, draft.discard, draft.rollback, publish"
        string target "component:id o text:lang:clave"
        string before
        string after
    }
    ACTOR {
        int id FK "usuario del IAM del backend de noticias"
        string name "no se reproduce en este inventario"
    }

    CONFIG_DOCUMENT ||--|| UI_CONFIG : "draft"
    CONFIG_DOCUMENT ||--|| UI_CONFIG : "published"
    UI_CONFIG ||--o{ COMPONENT_CONFIG : components
    UI_CONFIG ||--o{ TEXT_OVERRIDE : texts
    CONFIG_DOCUMENT ||--o{ PUBLISHED_VERSION : "history (max 20)"
    CONFIG_DOCUMENT ||--o{ AUDIT_ENTRY : "audit (max 1000)"
    PUBLISHED_VERSION ||--|| UI_CONFIG : config
    AUDIT_ENTRY }o--|| ACTOR : "realizada por"
```

## 7. Gestión de datos

### 7.1 Inserción, actualización y eliminación

| Operación | Endpoint (todos con token admin salvo indicación) | Almacén | Efecto | Evidencia |
|---|---|---|---|---|
| Subir o quitar foto de investigador | `PUT/PATCH/DELETE /api/investigators/{id}/photo` | A1 | Crea, reemplaza o borra `{id}.webp` | `scripts/api/routes/images.ts:38-54,75-81` |
| Subir o quitar logo | `PUT/PATCH/DELETE /api/centers/{id}/logo` | A2 | ídem | `images.ts:83-89` |
| Foto principal o de galería de proyecto | `PUT/PATCH/DELETE /api/projects/{id}/photos/{slot}` (+ contraseña de centro) | A3 | ídem | `images.ts:91-103` |
| Página oficial de centro | `PUT /api/centers/{id}/website` | A4 | `set` (null o "" borra la entrada) | `scripts/api/routes/centers.ts:78-97` |
| Contraseña de centro | `PUT /api/centers/{id}/password` | A5 | Guarda el hash scrypt; `null` la elimina | `centers.ts:55-76` |
| Cargar ranking (general, Top 12, Top 60) | `PUT/PATCH/DELETE /api/ranking[/top12\|/top60]` | A6 a A8 | **Reemplaza** el mapa completo (`replace`); `DELETE` lo vacía | `scripts/api/routes/ranking.ts:67-88` |
| Ocultar o mostrar en el ranking | `PUT /api/ranking/{id}`, `PUT /api/ranking/visibility` | A9 | `set` o `replace` | `ranking.ts:91-131` |
| Cargar ranking de publicaciones | `PUT/PATCH/DELETE /api/publications` | A10 | **Reemplaza** el mapa completo; `DELETE` lo vacía | `scripts/api/routes/publications.ts:74-101` |
| Configuración de UI (borrador, descartar, rollback, publicar) | `PUT/DELETE /api/portal/config/*` (sesión del IAM de noticias + CSRF; permisos `portal.edit`, `portal.admin`, `portal.publish`) | A11 | Escribe el documento completo con `version`+1 | `scripts/api/routes/ui-config.ts:61-74,93-162` |
| Agregar o quitar integrante de proyecto | `PATCH /api/projects/{id}/personal`, `DELETE /api/projects/{id}/personal/{cédula}` (token + contraseña de centro) | **Metri-K** (escritura remota) | Modifica `personal` en Metri-K y reinicia la caché de proyectos | `scripts/api/routes/projects.ts:37-101`; `scripts/projects-source.ts:117-130` |

Metri-K es el único sistema externo **al que el portal escribe** (solo el personal de proyectos). Las demás fuentes se leen.

### 7.2 Consultas críticas

- Directorio de investigadores (`GET /investigator`): trae cédulas y datos personales de todos; se proyecta y se reduce en memoria (`scripts/investigators-source.ts:172-206`).
- Una consulta por investigador a `/center/investigator/{id}` (patrón N+1, 8 en paralelo, cacheada 10 min): el propio código lo anota (`scripts/api/context.ts:167-172,190`).
- Resoluciones de centro: la respuesta incluye el PDF en base64; el PDF se pide bajo demanda y no se cachea (`scripts/centers-source.ts:116-127`).
- Producción institucional (≈1,8 MB de la API de colaboración) (`scripts/collaboration-source.ts:105-109`).
- Equipo de proyectos con cédulas: lectura en vivo, sin caché (`scripts/projects-source.ts:98-102`).
- Prerender (`npm run build`): lee Metri-K sin caché y sin manejo de error; si Metri-K falla, el build falla a propósito: "no se publica un sitio vacío" (**[Comprobado]**, `scripts/prerender.mjs:29,38-60`).

### 7.3 Transacciones, concurrencia y migraciones

| Tema | Situación | Evidencia |
|---|---|---|
| Transacciones | **No hay.** En disco, escritura atómica por archivo (temporal + `rename`) sin `fsync` y sin bloqueo entre procesos. | `scripts/ods-store.ts:131-136` |
| Blob | `put` directo con sobrescritura; **sin compare-and-swap**. Dos escrituras simultáneas del mismo mapa: gana la última. | `scripts/blob-store.ts:109-118` |
| Lectura-modificación-escritura | `set` lee el mapa completo, cambia una entrada y reescribe todo: dos `set` simultáneos pueden perder uno. | `ods-store.ts:139-143`; `blob-store.ts:121-125` |
| Control optimista | Solo la configuración de UI: el cliente envía la `version` leída y el BFF responde 409 si cambió. El propio código admite que dos ediciones simultáneas "podrían pisarse" por falta de bloqueo. | `scripts/api/routes/ui-config.ts:56-74` |
| Migraciones de esquema | **No hay.** Los JSON se "limpian" al leer: `parseMap` descarta entradas inválidas o de versión vieja. | `ods-store.ts:97-105` |
| Cambios de formato futuro | Un cambio de estructura exige que el normalizador acepte el formato anterior o reimportar el Excel. | **[Inferido]** |

### 7.4 Respaldo y restauración

**[Comprobado]** No hay respaldos automatizados ni scripts de restauración en el repositorio. Lo único documentado: `README.md:60` pide respaldar fotos, logos, ranking y publicaciones porque "no están en git". Mecanismos parciales:

- `data/ui-config.json` está en git (historial de commits como copia indirecta) **y** guarda hasta 20 versiones publicadas: el administrador puede **revertir configuración** con `PUT /api/portal/config/rollback` (`scripts/api/routes/ui-config.ts:126-144`). Las versiones más antiguas se pierden por diseño (`src/domain/ui-config/ui-config.ts:318-321`).
- Ranking y publicaciones se pueden **regenerar** volviendo a cargar el Excel de origen (pero los Excel de trabajo no se versionan: `.gitignore:12-13` excluye `*.xlsx`, porque el ranking trae cédulas).
- Fotos, logos, ocultos, páginas oficiales y **contraseñas de centro** no tienen origen alternativo: solo existen en `data/` o en Blob.
- Vercel Blob: sus capacidades de recuperación dependen del servicio de Vercel (no verificadas aquí).

Frecuencia, ubicación y responsable de copias de `data/` en producción: **PENDIENTE DE VALIDACIÓN** (administrador del servidor).

### 7.5 Políticas de integridad y validación

- Normalizadores `normalize*` por almacén (secciones 2.2 y 4.1): descartan lo inválido en lectura y escritura.
- Límites de cuerpo: JSON 1 KB, ranking 1 MB, publicaciones 16 MB, configuración 256 KB, imágenes 1 MB (`scripts/api/http.ts:4-9`; `routes/ui-config.ts:25`; `photo-store.ts:8`). Un cuerpo demasiado grande se rechaza con 413 (en algunos campos con `readField` devuelve 400, según hallazgos de exploración).
- Máximo de filas por carga: 10 000 (`ranking.ts:8`, `publications.ts:14`).
- Solo los centros activos aceptan logo, página y contraseña; solo investigadores publicados aceptan foto; las fotos de proyecto exigen que el proyecto pertenezca al centro de la contraseña (`center-access.ts:22-33`).
- Los vínculos proyecto–centro y proyecto–grupo son **por nombre**, sin integridad referencial.
- El validador del portal rechaza claves de componente o de texto que no existan en el catálogo (`ui-config.ts:136-189`).

### 7.6 Conexión y "pooling"

No hay pool de conexiones de BD. Todas las llamadas usan `fetch` nativo de Node con **tiempos límite**: Metri-K 20 s, colaboración 30 s, ORCID 15 s, backend de noticias para autorización 5 s (`scripts/groups-source.ts:132`, `scripts/collaboration-source.ts:46`, `scripts/orcid-source.ts:137,156`, `scripts/api/portal-auth.ts:15`). **Sin reintentos** ni *backoff*. El proxy `/news-api/*` no define tiempo límite (`scripts/server.ts:76-103`). La concurrencia se acota con `mapLimit`: 6 (grupos, integrantes, perfiles), 4 (centros), 8 (investigadores publicados) (`scripts/groups-source.ts:169`, `scripts/centers-source.ts:94`, `scripts/api/context.ts:135-139,190`, `scripts/investigators-source.ts:300`).

## 8. Riesgos de datos

| # | Riesgo | Evidencia | Mitigación sugerida (no implementada) |
|---|---|---|---|
| 1 | **Pérdida de datos por lectura fallida**: si un JSON se corrompe o la lectura falla, el almacén responde "vacío"; el siguiente guardado reescribe el mapa desde `{}` y destruye lo que había. En disco: `readAll` devuelve `{}` ante JSON inválido (`scripts/ods-store.ts:124-130`). En Blob: `load` traga el error y devuelve `{}` (`scripts/blob-store.ts:100-106`) y `set` parte de esa lectura (`:121-123`). El documento de configuración también: disco devuelve `null` ante cualquier error (`scripts/stores.ts:44-49`); en Blob un JSON ilegible vuelve `null` (`blob-store.ts:143-146`) → versión 0 y el siguiente guardado sobrescribe (una falla de red sí lanza error en Blob, `:134-136,141`). | ver evidencia | Distinguir "no existe" de "ilegible" y abortar la escritura; respaldos periódicos de `data/`. |
| 2 | Sin respaldo automatizado de datos que no tienen origen alternativo (fotos, logos, contraseñas de centro, ocultos). | `README.md:60` | Procedimiento de respaldo y prueba de restauración. |
| 3 | Sin transacciones ni bloqueo: actualizaciones perdidas en escrituras simultáneas. | sección 7.3 | Bloqueo o CAS; hoy mitigado por el uso de pocos administradores **[Inferido]**. |
| 4 | Cachés sin tope en algunas claves y con copia "stale" sin edad máxima. | `context.ts:151-165`; `cache.ts:46-59` | Topes y vencimiento de la copia de respaldo. |
| 5 | Datos personales en memoria (cédulas del directorio, filas por grupo) durante 10 min. | `context.ts:132-141` | Reducir lo retenido. |
| 6 | Vínculos por nombre entre proyectos, centros y grupos. | `project.ts:30-33,68-70` | Pedir ids a Metri-K. |
| 7 | `data/ui-config.json` versionado y escrito en tiempo de ejecución: puede quedar con cambios locales no confirmados o pisar el archivo al desplegar; contiene nombres de personas en la auditoría. | `.gitignore:6-8` | Decidir si debe vivir en git. |
| 8 | `data/ods.json` huérfano. | búsqueda sin referencias | Eliminarlo o documentarlo. |
| 9 | En Vercel, 16 MB de publicaciones superan el límite de cuerpo de las funciones (4,5 MB según el comentario del código). | `scripts/api/http.ts:8-9` | Aplica solo si se despliega en Vercel. |

## 9. Pendientes de validación (capítulo V)

| Dato | Qué falta | Quién podría confirmarlo |
|---|---|---|
| Motor, versión, nombre de BD y esquema de Metri-K | No visibles desde el repo | Responsable de la plataforma Metri-K |
| Contrato formal y política de autenticación real de la API de Metri-K | Solo observado por el código | Responsable de Metri-K |
| BD del backend de noticias/IAM (motor, esquema, respaldos) | Fuera del repo | Responsable del módulo de noticias |
| Ubicación real de `data/` en producción, tamaño, permisos y política de respaldo | No verificable desde el repo | Administrador del servidor |
| Uso de Vercel Blob en producción (si aplica) | La evidencia de producción apunta a servidor propio con nginx **[Inferido]**; no confirmado | Administrador / responsable del despliegue |
| Contenido y estructura de `data/ods.json` | 44 bytes; no inspeccionado | Equipo de desarrollo |
| Parámetros de costo de scrypt | Valores por defecto de Node; no fijados en el código | Equipo de desarrollo |
