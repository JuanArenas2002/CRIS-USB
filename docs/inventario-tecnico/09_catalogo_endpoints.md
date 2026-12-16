# Anexo A. Catálogo de endpoints

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Este anexo inventaría **todas las rutas HTTP** que expone el BFF de Unisimón Research (`scripts/api/`) y las rutas del servidor Node que no pertenecen a `/api`, y separa en una tabla distinta los **endpoints externos que el sistema consume**. Las integraciones se describen en [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md); la arquitectura en [11_arquitectura_general.md](11_arquitectura_general.md); los módulos en [10_inventario_modulos.md](10_inventario_modulos.md).

Etiquetas usadas: **[Comprobado]** (visto en código o en producción), **[Inferido]**, **PENDIENTE DE VALIDACIÓN**. Todas las rutas de archivo van relativas a la raíz del repositorio; las citas `archivo:línea` se verificaron contra el código de la rama `proyectos` (b913907).

## 0. Total de endpoints inventariados

| Grupo | Definiciones de ruta (objetos `Route`) | Endpoints (método × ruta) |
|---|---|---|
| Públicos (GET/HEAD, sin credenciales) | 26 | 26 |
| Sesión de administración | 1 | 3 (GET, POST, DELETE) |
| Administración (token) | 14 | 30 |
| Portal administrativo (IAM de noticias) | 7 | 7 |
| **Total internos del BFF** | **48** | **66** |
| Externos consumidos (sección 9) | — | **28** |

**Convención de conteo [Comprobado]:** un «endpoint» es una combinación método HTTP × patrón de ruta. Las rutas públicas aceptan además `HEAD` (`scripts/api/router.ts:63`) pero no se cuentan aparte. Las fotos, logos, `ranking*` y `publications` admiten `PUT`, `PATCH` y `DELETE` con el mismo handler (`methods: ['PUT','PATCH','DELETE']`), y cada método se cuenta por separado en la columna de endpoints. El total interno de **66** se obtiene de 26 + 3 + 30 + 7. Los externos suman 16 (Metri-K) + 3 (colaboración) + 2 (ORCID) + 2 (IAM noticias, verificación de sesión) + 1 (proxy comodín `/news-api/*`) + 4 (operaciones del SDK de Vercel Blob) = **28**.

Fuentes del conteo: tablas `PUBLIC_ROUTES`, `ADMIN_ROUTES`, `PORTAL_ROUTES` y `SESSION_ROUTE` en `scripts/api/routes/index.ts:17-45`, contrastadas con cada handler.

## 1. Orden de despacho del router

Implementado en `scripts/api/router.ts:76-92` (función `dispatch`) y envuelto en `createApiHandler` (`scripts/api/router.ts:94-105`). **[Comprobado]**

| Paso | Condición | Resultado | Evidencia |
|---|---|---|---|
| 0 | Ruta que no empieza por `/api/` | Llama a `next()` (en `server.ts` nunca llega aquí) o responde 404 `{detail}` | `scripts/api/router.ts:98` |
| 1 | `/api/admin/session` | El handler decide por método (GET comprueba, POST abre, DELETE cierra); otro método → 405; sin `CRIS_ADMIN_TOKEN` → 503 | `scripts/api/router.ts:80-81`, `scripts/api/routes/admin-session.ts:47-54` |
| 2 | Ruta que empieza por `/api/portal/` | `dispatchPortal`: método no admitido → 405, sin coincidencia → 404; cada handler llama a `requirePortal` | `scripts/api/router.ts:83`, `:69-74` |
| 3 | Método `PUT`/`PATCH`/`DELETE`, o `GET` con coincidencia en `ADMIN_ROUTES` | Sin ruta de admin para ese método → 405; sin token configurado → 503; credenciales inválidas → 401; si pasa, handler | `scripts/api/router.ts:85-90`, `:49-59` |
| 4 | Cualquier otro método que no sea GET/HEAD | 405 `{detail:"Método no permitido"}` | `scripts/api/router.ts:63` |
| 5 | Rutas públicas (`PUBLIC_ROUTES`) | Handler; sin coincidencia → 404 `{detail:"No encontrado"}` | `scripts/api/router.ts:61-66` |
| Excepción | Cualquier error no capturado por un handler | 502 `{detail:"Servicio de datos no disponible"}`, **sin registro en log** | `scripts/api/router.ts:99-103` |

Notas de orden:
- En las rutas públicas las de imágenes van primero y `/api/orcid/search` antes que `/api/orcid/{orcid}` (`scripts/api/routes/index.ts:1-2, 32-42`). Las rutas `/api/investigators/stats` y `/featured` van antes que `/{id}`, pero este solo acepta dígitos, por lo que no hay solapamiento (`scripts/api/routes/investigators.ts:47`).
- En el módulo de administración, `GET` solo requiere token en las rutas listadas como admin; el resto de `GET` es público (`scripts/api/router.ts:86`). Un `HEAD` sobre una ruta de lectura de admin **no** exige token y acaba en 404 [Inferido: `HEAD` no está en `WRITE_METHODS` ni es `GET`, y `dispatchPublic` no encuentra la ruta].

## 2. Endpoints públicos (GET/HEAD, sin autenticación)

Total: **26**. Todos devuelven JSON con `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60` en 200 (`scripts/api/http.ts:82-87`), salvo las imágenes y el PDF indicados. Si hay una excepción interna, el error es el 502 descrito arriba.

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| P-01 | GET | `/api/ui-config` | `scripts/api/routes/ui-config.ts:76-82` | Configuración de UI **publicada** del portal (la lee el navegador tras hidratar) | — | 200 `{version, config}` | Pública |
| P-02 | GET | `/api/investigators` | `scripts/api/routes/investigators.ts:14-30` | Directorio de investigadores publicados, con filtros y paginación en memoria | `q`, `cat` (emerito, senior, asociado, junior; valor inválido se ignora), `group` (id), `center` (id), `tier` (`top12`/`top60`), `page`, `size` (por defecto 12, máximo 100; `scripts/api/http.ts:66-73`) | 200 `{items,total,page,pages}` [Comprobado en producción: 61 publicados el 16/12/2026, 12 por página] | Pública |
| P-03 | GET | `/api/investigators/stats` | `scripts/api/routes/investigators.ts:32-37` | Estadísticas del directorio (`authorStats`) | — | 200 objeto de estadísticas | Pública |
| P-04 | GET | `/api/investigators/featured` | `scripts/api/routes/investigators.ts:39-44` | Investigadores destacados (`featuredAuthors`) | — | 200 lista | Pública |
| P-05 | GET | `/api/investigators/{id}` | `scripts/api/routes/investigators.ts:46-61` | Perfil: autor + grupos (con ODS y tipo) + producción | `id` (1 a 12 dígitos) | 200 perfil; 404 `{detail:"No encontrado"}` | Pública |
| P-06 | GET | `/api/investigators/{id}/photo` | `scripts/api/routes/images.ts:75-80` (lectura: `:24-36`) | Foto WebP del investigador | `id`; `?v=` (versión) | 200 `image/webp` (con `?v`: `public, max-age=31536000, s-maxage=31536000, immutable`; sin él `no-cache`); 404 `{detail:"Sin imagen"}` | Pública |
| P-07 | GET | `/api/publications` | `scripts/api/routes/publications.ts:45-58` | Ranking de publicaciones Scopus filtrable | `q`, `from`, `to`, `type`, `area`, `oa=1`, `sort` (valores de `PUBLICATION_SORTS`), `page`, `size` (por defecto 20, máximo 100) | 200 resultado de `queryPublications` | Pública |
| P-08 | GET | `/api/publications/by-year` | `scripts/api/routes/publications.ts:60-65` | Producción por año con los mismos filtros | `q`, `from`, `to`, `type`, `area`, `oa` | 200 `publicationsByYear` | Pública |
| P-09 | GET | `/api/publications/stats` | `scripts/api/routes/publications.ts:67-72` | Estadísticas globales del ranking de publicaciones | — | 200 `publicationStats` | Pública |
| P-10 | GET | `/api/groups` | `scripts/api/routes/groups.ts:6-11` | Listado de grupos (resumen) | — | 200 lista de `summarizeGroup` [Comprobado en producción: 47 grupos] | Pública |
| P-11 | GET | `/api/groups/staffing` | `scripts/api/routes/groups.ts:13-18` | Conteos de personal por sede (sin datos personales) | — | 200 conteos (`toGroupStaffing`) | Pública |
| P-12 | GET | `/api/groups/trajectory` | `scripts/api/routes/groups.ts:20-25` | Conteo de grupos por convocatoria y categoría | — | 200 `tallyByConvocation` | Pública |
| P-13 | GET | `/api/groups/{id}/members` | `scripts/api/routes/groups.ts:27-35` | Integrantes de un grupo activo con ficha pública | `id` | 200 lista; 404 si el grupo no es activo o no tiene ficha | Pública |
| P-14 | GET | `/api/groups/{id}` | `scripts/api/routes/groups.ts:37-44` | Ficha de grupo (los interinstitucionales solo salen en el listado) | `id` | 200 ficha; 404 | Pública |
| P-15 | GET | `/api/centers` | `scripts/api/routes/centers.ts:10-15` | Listado de centros (resumen, con logo y web si existen) | — | 200 lista de `summarizeCenter` [Comprobado en producción: 8 centros] | Pública |
| P-16 | GET | `/api/centers/{id}` | `scripts/api/routes/centers.ts:17-23` | Ficha de centro (incluye correo del centro y director, expuestos intencionalmente por el commit b913907) | `id` | 200 ficha; 404 | Pública |
| P-17 | GET | `/api/centers/{id}/logo` | `scripts/api/routes/images.ts:83-89` | Logo WebP del centro | `id`; `?v=` | 200 `image/webp`; 404 `{detail:"Sin imagen"}` | Pública |
| P-18 | GET | `/api/centers/{id}/resolutions/{rid}` | `scripts/api/routes/centers.ts:26-42` | PDF de una resolución de un centro **activo**, pedido a Metri-K bajo demanda | `id`, `rid` | 200 `application/pdf` en línea, `Cache-Control: public, max-age=3600, s-maxage=86400`, `X-Content-Type-Options: nosniff`; 404 | Pública |
| P-19 | GET | `/api/projects` | `scripts/api/routes/projects.ts:8-13` | Listado completo de proyectos seleccionados | — | 200 lista (sin cédulas) | Pública |
| P-20 | GET | `/api/projects/{id}` | `scripts/api/routes/projects.ts:15-21` | Ficha de proyecto | `id` | 200 ficha; 404 | Pública |
| P-21 | GET | `/api/projects/{id}/photos/{slot}` | `scripts/api/routes/images.ts:91-103` | Foto de proyecto (slot 0 a 12; la principal y hasta 12 de galería según `README.md:96`, correspondencia exacta slot-principal [Inferido]) | `id` (1 a 10 dígitos), `slot` (1 a 2 dígitos); `?v=` | 200 `image/webp`; 404 | Pública |
| P-22 | GET | `/api/relations/by-year` | `scripts/api/routes/relations.ts:5-10` | Publicaciones institucionales por año (colaboración ETL) | — | 200 `institutionByYear`; 502 si el ETL falla | Pública |
| P-23 | GET | `/api/relations/countries` | `scripts/api/routes/relations.ts:31-34` | Mapa de colaboración por país | `year` (opcional; entre `FIRST_RELATIONS_YEAR` y el año actual) | 200 mapa; 400 `{detail:"Año inválido"}`; 502 | Pública |
| P-24 | GET | `/api/relations/countries/{ISO3}/publications` | `scripts/api/routes/relations.ts:36-42` | Publicaciones en colaboración con un país | `ISO3` (3 mayúsculas), `year` | 200 lista; 400 «Año inválido»; 404 `{detail:"País sin publicaciones"}`; 502 | Pública |
| P-25 | GET | `/api/orcid/search` | `scripts/api/routes/orcid.ts:6-12` | Búsqueda por nombre en ORCID | `q` (recorta a 80 caracteres; menos de 3 letras → lista vacía) | 200 `[{orcid,name,institutions}]`; 502 | Pública |
| P-26 | GET | `/api/orcid/{orcid}` | `scripts/api/routes/orcid.ts:15-25` | Perfil público ORCID (nombre, empleos, formación) | `orcid` (con dígito de control válido) | 200 perfil; 400 `{detail:"ORCID no válido"}`; 404 `{detail:"No existe un registro ORCID público con ese iD"}`; 502 | Pública |

**Campos públicos observados en producción (16/12/2026) [Comprobado]:** investigador `{id,name,category,degree,orcid,scopusId,cvlacUrl,scholarUrl,mainGroup,metrics,photoUrl,ranking,tiers,centers}`; grupo `{id,code,name,active,type,category,gruplacUrl,city,department,foundedYear,leader,ods,centerIds,lines}`; centro `{id,code,acronym,name,active,createdAt,foundedYear,city,department,daneCode,email,director,ods,linesCount,logoUrl,website}`. La lista blanca de datos personales está en [11_arquitectura_general.md](11_arquitectura_general.md), sección 6.

## 3. Sesión de administración

Total: **3** endpoints (una sola definición de ruta, `scripts/api/routes/admin-session.ts:47-54`). Se despacha **antes** que cualquier otra ruta (`scripts/api/router.ts:80-81`).

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| S-01 | GET | `/api/admin/session` | `scripts/api/routes/admin-session.ts:14-17` | Comprueba si la cookie de sesión es válida | cookie `cris_admin` | 200 `{ok:true}`; 401 `{detail:"Sin sesión de administración"}` | Cookie `cris_admin` |
| S-02 | POST | `/api/admin/session` | `scripts/api/routes/admin-session.ts:33-39` | Valida el token una vez y fija la cookie de 8 h (HttpOnly, SameSite=Strict, Path=/, `Secure` si HTTPS) | cuerpo `{token}` (≤ 1 KB) | 200 `{ok:true}` + `Set-Cookie`; 401 `{detail:"Token de administración inválido"}` | Token de administración en el cuerpo (comparación en tiempo constante) |
| S-03 | DELETE | `/api/admin/session` | `scripts/api/routes/admin-session.ts:19-22` | Cierra la sesión (cookie con `Max-Age=0`) | — | 200 `{ok:true}` | Ninguna |

Los tres devuelven 503 `{detail:"Administración deshabilitada (falta CRIS_ADMIN_TOKEN)"}` si el servidor no tiene token (`scripts/api/routes/admin-session.ts:51`), y 405 para otros métodos. La cookie es `exp.HMAC-SHA256("cris-admin:"+exp, token)`, de modo que cambiar el token invalida todas las sesiones (`scripts/api/admin-auth.ts:10-26, 28-32`). El valor del token no se documenta aquí.

## 4. Endpoints de administración (token)

Total: **30** endpoints en **14** definiciones de ruta. Todas pasan por `authorizeAdmin` (`scripts/api/router.ts:49-59`): cookie `cris_admin` **o** cabecera `X-Admin-Token`; sin token configurado → 503; credenciales inválidas → 401 `{detail:"Token de administración inválido"}`. Las respuestas de administración marcadas «privada» van con `Cache-Control: no-store` (`scripts/api/http.ts:11-12, 82-87`).

Las rutas de **proyectos** exigen además el centro: cabeceras `X-Center-Id` y `X-Center-Password` (esta última con `encodeURIComponent`), verificadas con scrypt contra el hash guardado, y que el proyecto pertenezca a ese centro (`scripts/api/routes/center-access.ts:7-33`). Falta o error → 403 `{detail:"Contraseña del centro incorrecta"}` o `{detail:"El proyecto no es de este centro"}`.

### 4.1 Fotos, logos y fotos de proyecto

Comparten el handler `write` (`scripts/api/routes/images.ts:38-54`): el recurso debe existir (404 `{detail:"No encontrado"}`); `DELETE` quita la imagen y responde 200 `{photoUrl|logoUrl: null}`; `PUT`/`PATCH` leen el cuerpo crudo (≤ 1 MB, `MAX_PHOTO_BYTES` en `scripts/photo-store.ts:8`): excedido → 413 `{detail:"La imagen supera 1 MB"}`; no es WebP válido → 400; otro fallo de guardado → 500; éxito → 200 `{photoUrl|logoUrl: url versionada}`.

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| A-01 | PUT | `/api/investigators/{id}/photo` | `scripts/api/routes/images.ts:75-81` | Sube/reemplaza la foto de un investigador **publicado** | `id`; cuerpo WebP crudo ≤ 1 MB | 200 `{photoUrl}`; 400, 404, 413, 500 | Token admin |
| A-02 | PATCH | `/api/investigators/{id}/photo` | `scripts/api/routes/images.ts:75-81` | Igual que PUT | ídem | ídem | Token admin |
| A-03 | DELETE | `/api/investigators/{id}/photo` | `scripts/api/routes/images.ts:75-81` | Quita la foto | `id` | 200 `{photoUrl:null}`; 404 | Token admin |
| A-04 | PUT | `/api/centers/{id}/logo` | `scripts/api/routes/images.ts:83-89` | Sube el logo de un centro **activo** | `id`; cuerpo WebP ≤ 1 MB | 200 `{logoUrl}`; 400, 404, 413, 500 | Token admin |
| A-05 | PATCH | `/api/centers/{id}/logo` | `scripts/api/routes/images.ts:83-89` | Igual que PUT | ídem | ídem | Token admin |
| A-06 | DELETE | `/api/centers/{id}/logo` | `scripts/api/routes/images.ts:83-89` | Quita el logo | `id` | 200 `{logoUrl:null}`; 404 | Token admin |
| A-07 | PUT | `/api/projects/{id}/photos/{slot}` | `scripts/api/routes/images.ts:91-103` (acceso: `scripts/api/routes/center-access.ts:22-33`) | Sube foto de proyecto; `slot` entre 0 y 12 (clave = proyecto × 100 + slot) | `id`, `slot`; cuerpo WebP ≤ 1 MB; cabeceras `X-Center-Id`, `X-Center-Password` | 200 `{photoUrl}`; 400, 403, 404, 413, 500 | Token admin **+** contraseña del centro |
| A-08 | PATCH | `/api/projects/{id}/photos/{slot}` | `scripts/api/routes/images.ts:91-103` | Igual que PUT | ídem | ídem | Token admin + contraseña del centro |
| A-09 | DELETE | `/api/projects/{id}/photos/{slot}` | `scripts/api/routes/images.ts:91-103` | Quita la foto del slot | ídem | 200 `{photoUrl:null}`; 403, 404 | Token admin + contraseña del centro |

### 4.2 Centros (acceso, contraseña, página oficial)

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| A-10 | GET | `/api/centers/{id}/access` | `scripts/api/routes/centers.ts:45-53` | Comprueba la contraseña del centro antes de listar sus proyectos en el admin | `id`; cabecera `X-Center-Password` | 200 `{ok:true}` (privada); 403 `{detail:"Contraseña del centro incorrecta"}` | Token admin + contraseña del centro |
| A-11 | PUT | `/api/centers/{id}/password` | `scripts/api/routes/centers.ts:55-76` | Asigna (mínimo 8 caracteres) o quita (`null`) la contraseña de un centro activo; se guarda el hash scrypt | `id`; cuerpo `{"password": "…"}` o `{"password": null}` (≤ 1 KB) | 200 `{hasPassword}` (privada); 400, 404, 413, 500 | Token admin |
| A-12 | PUT | `/api/centers/{id}/website` | `scripts/api/routes/centers.ts:78-97` | Fija o quita la página oficial del centro (URL http/https, `null` o `""`) | `id`; cuerpo `{"website": "https://…"}` o `null` (≤ 1 KB) | 200 `{website}`; 400, 404, 413, 500 | Token admin |

### 4.3 Equipo de proyectos (escribe en Metri-K)

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| A-13 | GET | `/api/projects/{id}/personal` | `scripts/api/routes/projects.ts:44-52` | Lista del equipo del proyecto **con documentos de identidad** (solo para el administrador del centro) | `id`; cabeceras `X-Center-Id`, `X-Center-Password` | 200 lista (privada, `no-store`); 403; 502 con el mensaje de Metri-K | Token admin + contraseña del centro |
| A-14 | PATCH | `/api/projects/{id}/personal` | `scripts/api/routes/projects.ts:55-81` | Agrega o actualiza una persona del equipo (escritura `PATCH` en Metri-K) | cuerpo `{nombreCompleto (≤200), rol (≤80), cedula (opcional, 4 a 15 dígitos)}` (≤ 1 KB) | 200 equipo vigente (privada); 400; 403; 502 | Token admin + contraseña del centro |
| A-15 | DELETE | `/api/projects/{id}/personal/{cedula}` | `scripts/api/routes/projects.ts:84-101` | Quita a una persona por documento (escritura `DELETE` en Metri-K) | `cedula` (4 a 15 dígitos) | 200 equipo vigente; 400 `{detail:"Cédula inválida"}`; 403; 502 | Token admin + contraseña del centro |

Tras escribir, el BFF invalida la caché de proyectos (`scripts/api/routes/projects.ts:37-41`).

### 4.4 Ranking Unisimón (Excel)

El Excel se interpreta en el navegador (`src/infrastructure/ranking/xlsx.ts`); al BFF llega JSON `{rows:[{cc,name,rank,centerRank,center,index}]}` (1 a 10 000 filas, ≤ 1 MB, `scripts/api/routes/ranking.ts:8`). El documento se usa solo para cruzar con Metri-K y **no se guarda** (`scripts/api/routes/ranking.ts:16-36`).

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| A-16 | GET | `/api/ranking` | `scripts/api/routes/ranking.ts:42-64` | Lista del ranking (nombres, puestos, oculto/visible) para el administrador | — | 200 `{rows}` (privada) | Token admin |
| A-17 | PUT | `/api/ranking` | `scripts/api/routes/ranking.ts:67-88` | Reemplaza el ranking general | cuerpo `{rows}` | 200 `{published,notFound,inactive,invalid}`; 400, 413 `{detail:"El ranking supera 1 MB"}`, 500 | Token admin |
| A-18 | PATCH | `/api/ranking` | `scripts/api/routes/ranking.ts:67-88` | Igual que PUT | ídem | ídem | Token admin |
| A-19 | DELETE | `/api/ranking` | `scripts/api/routes/ranking.ts:67-88` | Vacía el ranking general (el directorio vuelve a publicar los seleccionados de Metri-K) | — | 200 `{published:0,notFound:[],inactive:[],invalid:[]}` | Token admin |
| A-20 | PUT | `/api/ranking/top12` | `scripts/api/routes/ranking.ts:67-88` | Reemplaza el Top 12 | cuerpo `{rows}` | ídem A-17 | Token admin |
| A-21 | PATCH | `/api/ranking/top12` | `scripts/api/routes/ranking.ts:67-88` | Igual | ídem | ídem | Token admin |
| A-22 | DELETE | `/api/ranking/top12` | `scripts/api/routes/ranking.ts:67-88` | Vacía el Top 12 | — | ídem A-19 | Token admin |
| A-23 | PUT | `/api/ranking/top60` | `scripts/api/routes/ranking.ts:67-88` | Reemplaza el Top 60 | cuerpo `{rows}` | ídem A-17 | Token admin |
| A-24 | PATCH | `/api/ranking/top60` | `scripts/api/routes/ranking.ts:67-88` | Igual | ídem | ídem | Token admin |
| A-25 | DELETE | `/api/ranking/top60` | `scripts/api/routes/ranking.ts:67-88` | Vacía el Top 60 | — | ídem A-19 | Token admin |
| A-26 | PUT | `/api/ranking/visibility` | `scripts/api/routes/ranking.ts:91-118` | Oculta o muestra varios investigadores a la vez | cuerpo `{ids:[enteros], visible:boolean}` (≤ 1 MB, ≤ 10 000 ids) | 200 `{visible,hidden}` (privada); 400; 500 | Token admin |
| A-27 | PUT | `/api/ranking/{id}` | `scripts/api/routes/ranking.ts:120-131` | Oculta o muestra a un investigador del ranking | `id`; cuerpo `{visible:boolean}` (≤ 1 KB) | 200 `{visible}` (privada); 400; 404 `{detail:"No está en el ranking"}`; 500 | Token admin |

### 4.5 Ranking de publicaciones Scopus (Excel)

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| A-28 | PUT | `/api/publications` | `scripts/api/routes/publications.ts:74-101` | Reemplaza el ranking de publicaciones (un EID repetido conserva el mejor puesto) | cuerpo `{rows}` (1 a 10 000 filas, ≤ 16 MB) | 200 `{published,invalid,unlinked}`; 400; 413 `{detail:"Las publicaciones superan 16 MB"}`; 500 | Token admin |
| A-29 | PATCH | `/api/publications` | `scripts/api/routes/publications.ts:74-101` | Igual que PUT | ídem | ídem | Token admin |
| A-30 | DELETE | `/api/publications` | `scripts/api/routes/publications.ts:74-101` | Vacía el ranking de publicaciones | — | 200 `{published:0,invalid:[],unlinked:0}` | Token admin |

## 5. Endpoints del portal administrativo (`/api/portal/*`)

Total: **7**. Se despachan antes del control de token (`scripts/api/router.ts:83`) y se autorizan con el **IAM del backend de noticias**, no con `CRIS_ADMIN_TOKEN` (`scripts/api/portal-auth.ts:1-4`). `requirePortal` (`scripts/api/portal-auth.ts:43-100`):

1. Sin cookie → 401 `{detail:"Inicia sesión en el panel."}` (`:47-51`).
2. Métodos distintos de GET exigen CSRF por doble envío: cabecera `X-CSRF-Token` igual a la cookie `__Host-csrf` o `csrf_token`; si no → 403 `{detail:"Token CSRF inválido."}` (`:17, 27-34, 52-55`).
3. Reenvía **solo** la cabecera `Cookie` a `{CRIS_NEWS_API_URL}/api/auth/me` y `/api/auth/me/permissions`, con tiempo máximo de 5 s y sin caché (`:15, 57-65`).
4. Backend caído o respuesta mal formada → 502 `{detail:"No se pudo verificar la sesión con el servidor de noticias."}` (`:66-69, 76-92`).
5. Falta del permiso `portal.*` requerido → 403 `{detail:"No tienes permiso para esta acción (portal.x)."}` (`:93-97`).

| ID | Método | Endpoint | Módulo | Descripción | Parámetros | Respuesta | Autenticación |
|---|---|---|---|---|---|---|---|
| G-01 | GET | `/api/portal/config` | `scripts/api/routes/ui-config.ts:84-91` | Documento de configuración: versión, borrador, publicado, historial (sin configs) y usuario con permisos | — | 200 vista (privada) | IAM noticias, `portal.view` |
| G-02 | PUT | `/api/portal/config/draft` | `scripts/api/routes/ui-config.ts:93-112` | Guarda el borrador con control optimista de versión y validación contra el catálogo | cuerpo `{version, draft}` (≤ 256 KB) | 200 vista; 400 `{detail, errors[]}`; 409 `{detail, version}`; 413; 500 | IAM noticias, `portal.edit`, CSRF |
| G-03 | DELETE | `/api/portal/config/draft` | `scripts/api/routes/ui-config.ts:114-124` | Descarta el borrador | `?version=n` | 200 vista; 400 `{detail:"Se espera ?version=n"}`; 409 | IAM noticias, `portal.admin`, CSRF |
| G-04 | PUT | `/api/portal/config/rollback` | `scripts/api/routes/ui-config.ts:126-144` | Lleva el borrador a una versión publicada anterior | cuerpo `{version, to}` (≤ 256 KB) | 200 vista; 400; 404 `{detail:"Versión no encontrada."}`; 409; 413 | IAM noticias, `portal.admin`, CSRF |
| G-05 | PUT | `/api/portal/config/published` | `scripts/api/routes/ui-config.ts:146-162` | Publica el borrador | cuerpo `{version}` (≤ 256 KB) | 200 vista; 400 `{detail:"No hay cambios para publicar."}`; 409; 413 | IAM noticias, `portal.publish`, CSRF |
| G-06 | GET | `/api/portal/audit` | `scripts/api/routes/ui-config.ts:164-189` | Auditoría paginada (el filtro `q` busca en destino y nombre del actor) | `page`, `size` (máx 50), `action`, `q` | 200 `{items,total,page,pages}` (privada) | IAM noticias, `portal.view` |
| G-07 | GET | `/api/portal/sources` | `scripts/api/routes/ui-config.ts:191-198` | Salud de las fuentes de datos (último error recortado a 300 caracteres y contadores, en memoria) | — | 200 `{sources}` (privada) | IAM noticias, `portal.view` |

El detalle funcional del portal está en [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md). La auditoría guarda `{id, name}` del actor; la cookie nunca se registra (`scripts/api/portal-auth.ts:3`).

## 6. Convenciones transversales

### 6.1 Códigos de respuesta comunes

| Código | Cuándo | Cuerpo | Evidencia |
|---|---|---|---|
| 200 | Éxito | JSON, imagen o PDF | `scripts/api/http.ts:76-97` |
| 400 | Parámetro o cuerpo inválido | `{detail}` (en configuración de UI, además `errors[]`) | handlers (secciones 2 a 5), `scripts/api/routes/ui-config.ts:107-108` |
| 401 | Falta sesión o credenciales | `{detail}` | `scripts/api/router.ts:55`, `scripts/api/portal-auth.ts:48-51` |
| 403 | Contraseña de centro, CSRF o permiso `portal.*` | `{detail}` | `scripts/api/routes/center-access.ts:22-33`, `scripts/api/portal-auth.ts:52-55, 94-96` |
| 404 | Recurso inexistente, no publicado o ruta desconocida | `{detail:"No encontrado"}` (u otro mensaje específico) | `scripts/api/router.ts:65, 73` |
| 405 | Método no permitido | `{detail:"Método no permitido"}` | `scripts/api/router.ts:63, 72, 88` |
| 409 | Versión de configuración desfasada | `{detail, version}` | `scripts/api/routes/ui-config.ts:67-69` |
| 413 | Cuerpo por encima del límite | `{detail:"La solicitud supera N"}` u otro mensaje | `scripts/api/http.ts:63` |
| 500 | Falla al guardar | `{detail:"<mensaje>: <motivo>"}` | `scripts/api/http.ts:103-114` |
| 502 | Excepción no atrapada o fuente externa caída | `{detail:"Servicio de datos no disponible"}` (genérico, sin log) u otros mensajes específicos | `scripts/api/router.ts:101-102` |
| 503 | Falta `CRIS_ADMIN_TOKEN` | `{detail:"Administración deshabilitada (falta CRIS_ADMIN_TOKEN)"}` | `scripts/api/router.ts:50-53` |

### 6.2 Formato de error

Todo error del BFF es JSON `{"detail": "<texto>"}`, al estilo de FastAPI (`scripts/api/http.ts:63, 103-114`); la validación de configuración añade `errors: []` (`scripts/api/routes/ui-config.ts:107-108`). En producción, `/investigacion/news-api/` devolvió 404 `{"detail":"Not Found"}` (formato FastAPI) [Comprobado].

### 6.3 Límites de cuerpo

| Tope | Valor | Usado por | Evidencia |
|---|---|---|---|
| JSON pequeño | 1 KB (1024 bytes) | sesión admin, contraseña y web de centro, visibilidad individual, equipo de proyecto | `scripts/api/http.ts:4` |
| Ranking | 1 MB | `PUT/PATCH /api/ranking*`, `/api/ranking/visibility` | `scripts/api/http.ts:6` |
| Publicaciones | 16 MB (Vercel solo admite 4,5 MB, comentario en el propio código) | `PUT/PATCH /api/publications` | `scripts/api/http.ts:7-9` |
| Configuración de UI | 256 KB | `PUT /api/portal/config/*` | `scripts/api/routes/ui-config.ts:25` |
| Imágenes | 1 MB | fotos, logos, fotos de proyecto | `scripts/photo-store.ts:8` |
| Paginación | `size` máximo 100 (portal/auditoría: 50) | listados paginados | `scripts/api/http.ts:7, 66-73`, `scripts/api/routes/ui-config.ts:26` |

Particularidad: `readBody` devuelve `null` si se excede el tope (`scripts/api/http.ts:15-25`); donde la ruta usa `readField` con `onInvalid`, un cuerpo excedido produce 400 en lugar de 413 (por ejemplo, `/api/ranking/visibility` y `/api/ranking/{id}`; `scripts/api/routes/ranking.ts:95, 126`). Las rutas de contraseña, web y configuración sí responden 413 explícito.

### 6.4 Cabeceras de caché

| Respuesta | Cabecera | Evidencia |
|---|---|---|
| JSON 200 público | `public, max-age=0, s-maxage=30, stale-while-revalidate=60` (coincide con producción [Comprobado]) | `scripts/api/http.ts:82-87` |
| JSON de error o privado (`privateBody`) | `no-store` | `scripts/api/http.ts:82-87` |
| Imagen con `?v=` | `public, max-age=31536000, s-maxage=31536000, immutable` | `scripts/api/routes/images.ts:30-33` |
| Imagen sin `?v=` | `no-cache` | `scripts/api/routes/images.ts:30-33` |
| PDF de resolución | `public, max-age=3600, s-maxage=86400` | `scripts/api/routes/centers.ts:39` |
| JSON > 1 KB con `Accept-Encoding: gzip` | `Content-Encoding: gzip` (solo con `compress: true`, es decir, en `server.ts`) | `scripts/api/http.ts:90-93`, `scripts/server.ts:207` |

La API **no** envía cabeceras de seguridad ni CORS (`scripts/api/http.ts:76-97`) [Comprobado]; las cabeceras de seguridad pertenecen a la entrega de estáticos (`scripts/server.ts:149-151`).

## 7. Rutas del servidor que no son `/api`

`createSiteServer` (`scripts/server.ts:125-199`) atiende, **en este orden**:

| Orden | Condición | Respuesta | Evidencia |
|---|---|---|---|
| 0 | La URL empieza por `CRIS_BASE_PATH` (p. ej. `/investigacion`) | Se quita el prefijo; también se acepta sin él | `scripts/server.ts:179-184` |
| 1 | `/api/*` | Delegado al BFF (secciones 1 a 5) | `scripts/server.ts:186` |
| 2 | `/news-api/*` | **Proxy** al backend de noticias: reescribe `/news-api` → `/api`, reenvía método, cuerpo y todas las cabeceras, añade `X-Forwarded-For`, sin límite de tiempo; si falla → 502 `{detail:"El servidor de noticias no responde."}` | `scripts/server.ts:76-103, 187` |
| 3 | Método distinto de GET/HEAD | 405 sin cuerpo | `scripts/server.ts:188-191` |
| 4 | Archivo existente en `dist/` (`$uri`, `$uri/index.html`, `$uri.html`; bloquea `..`) | 200 estático. HTML: `no-cache`; `assets/*` con hash: `public, max-age=31536000, immutable`; cabeceras `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`; Brotli o gzip precomprimidos en memoria | `scripts/server.ts:105-123, 145-176, 192-193` |
| 5 | `/admin`, `/admin/*`, `/noticias`, `/noticias/*` (no prerenderizadas) | `index.html` con 200 (la SPA resuelve la ruta en el navegador) | `scripts/server.ts:194-195` |
| 6 | Cualquier otra | `404.html` con estado 404 (o `index.html` con 404 si no existe) | `scripts/server.ts:196-197` |

Producción [Comprobado]: `/investigacion/` → 200; `robots.txt` (Allow `/`, Disallow `/api/` y `/admin/`, con enlace al sitemap), `llms.txt` y `/404.html` presentes; todas las respuestas llevan `Server: nginx/1.18.0 (Ubuntu)`.

Otros modos de servir las mismas rutas:
- **Desarrollo y vista previa (Vite):** el BFF se monta como middleware (`vite.config.ts:19-23, 24-36`); `/news-api` se reenvía con el proxy de Vite (`vite.config.ts:46-53`).
- **API independiente:** `node scripts/public-api.ts` escucha en `127.0.0.1:8787` solo la API y **no** recibe `collabUrl`, `orcidUrl` ni `newsApiUrl` (`scripts/public-api.ts:30-41`), por lo que usaría los valores por defecto para colaboración, ORCID y noticias [Inferido a partir de `createApiContext`, `scripts/api/context.ts:48-56`].
- **Vercel (alternativa documentada):** `.vercel/output/config.json` enruta `/news-api/*` al backend, `/api/*` a la función, `filesystem`, `/admin|/noticias` a `index.html` y el resto a `404.html` (`scripts/vercel-output.mjs:52-65`). Estado real del despliegue Vercel: PENDIENTE DE VALIDACIÓN.

## 8. Dependencias internas: qué fuente o almacén usa cada endpoint

Accesores definidos en `scripts/api/context.ts` (caché de 10 min con respaldo «stale» en `scripts/api/cache.ts:1, 46-59`).

| Endpoint(s) | Accesor del contexto | Fuente de datos | Almacén propio |
|---|---|---|---|
| P-01 `/api/ui-config`; G-01 a G-05 | `ctx.uiConfig` | — | `data/ui-config.json` o `cris/ui-config.json` (sin caché; control de versión) |
| P-02 a P-04 investigadores | `ctx.investigators()` (`context.ts:173-199`) | Metri-K: `/investigator`, `/investigator/seleccionados`, `/center/investigator/{id}`, `/center` | fotos, logos, ranking, ocultos, Top 12, Top 60 |
| P-05 perfil | `ctx.directory()`, `ctx.investigators()`, `ctx.metrikGroups()`, `ctx.groupsOf()` | Metri-K: además `/group/investigator/{id}` | ídem |
| P-06, A-01 a A-03 | `ctx.photos` | — | `data/photos/{id}.webp` o `cris/photos/` |
| P-07 a P-08 publicaciones | `ctx.publications()` (`context.ts:201-214`) | directorio de Metri-K (cruce por EID) | publicaciones, ranking, ocultos |
| P-09 | `ctx.publicationStore.all()` | — | publicaciones |
| P-10, P-12, P-14 grupos | `ctx.groups()` = `metrikGroups` | Metri-K: `/group`, `/lineGroup/group/{id}`, `/group/categories/{id}`, `/ods/group/{id}` | — |
| P-11 staffing | `ctx.staffRows()` (`context.ts:133-141`) | Metri-K: `/investigator/group/{id}` por grupo activo (solo conteos salen) | — |
| P-13 integrantes | `ctx.membersOf()` | Metri-K: `/investigator/group/{id}` | fotos, ranking |
| P-15, P-16 centros | `ctx.centers()` (`context.ts:118-128`) | Metri-K: `/center`, `/lineCenter/center/{id}`, `/ods/center/{id}`, `/resolutionCenter/center/{id}` | logos, páginas oficiales |
| P-17, A-04 a A-06 | `ctx.logos` | — | `data/logos/{id}.webp` o `cris/logos/` |
| P-18 PDF | `fetchResolutionPdf` (sin caché) | Metri-K: `/resolutionCenter/center/{id}` | — |
| P-19, P-20 proyectos | `ctx.projects()` (`context.ts:114-117`) | Metri-K: `/proyectos/seleccionados` | fotos de proyecto |
| P-21, A-07 a A-09 | `ctx.projectPhotos` | — | `data/project-photos/{key}.webp` o `cris/project-photos/` |
| P-22 a P-24 relacionamiento | `ctx.institutionByYear()`, `ctx.collaboration(year)`, `ctx.publicationsWith()` | API de colaboración (ETL) | — |
| P-25, P-26 | `ctx.orcidSearch()`, `ctx.orcidProfile()` | ORCID (caché con tope de 200 búsquedas y 500 perfiles) | — |
| A-10 a A-12 | `ctx.metrikCenters()`, `ctx.centerPasswords`, `ctx.sites` | Metri-K `/center` | `center-passwords.json`, `center-sites.json` |
| A-13 a A-15 | `fetchStaff`, `saveStaff`, `removeStaff` | Metri-K `/proyectos/seleccionados` (lectura y escritura) | — |
| A-16 a A-27 | `ctx.rankingStore`, `ctx.rankingTiers`, `ctx.rankingHidden`, `ctx.directory()` | Metri-K (cruce de documentos) | `ranking.json`, `ranking-top12.json`, `ranking-top60.json`, `ranking-hidden.json` |
| A-28 a A-30 | `ctx.publicationStore`, `ctx.directory()` | Metri-K (cruce por EID) | `publications.json` |
| G-01 a G-07 | `requirePortal` → backend de noticias | IAM de noticias (`/api/auth/me`, `/api/auth/me/permissions`) | `ui-config.json`; G-07 lee `sourceHealth` en memoria |

El detalle de los almacenes y sus campos está en [05_bases_de_datos.md](05_bases_de_datos.md).

## 9. Endpoints externos consumidos

Total: **28**. Ninguno pertenece a este repositorio; su motor, versión y contrato real son **PENDIENTE DE VALIDACIÓN** (sistemas externos). Las URLs se configuran por variables de entorno (valores por defecto en `scripts/api/context.ts:28-32`).

### 9.1 Metri-K (`CRIS_METRIK_URL`, por defecto `https://metrik.unisimon.edu.co/back/api`)

Cliente: `getData` (`scripts/groups-source.ts:129-138`): `fetch` con `AbortSignal.timeout(20_000)`, **sin reintentos**; error si `!ok` o falta `data`. Concurrencia acotada con `mapLimit`.

| ID | Método | Endpoint | Archivo:línea | Uso |
|---|---|---|---|---|
| X-01 | GET | `/group` | `scripts/api/context.ts:85`, `scripts/groups-source.ts:160`, `scripts/prerender.mjs:38` | Grupos |
| X-02 | GET | `/lineGroup/group/{id}` | `scripts/groups-source.ts:171` | Líneas de un grupo |
| X-03 | GET | `/group/categories/{id}` | `scripts/groups-source.ts:172` | Historial de categorías |
| X-04 | GET | `/ods/group/{id}` | `scripts/groups-source.ts:173` | ODS de un grupo |
| X-05 | GET | `/investigator/group/{id}` | `scripts/api/context.ts:138`, `scripts/investigators-source.ts:310`, `scripts/prerender.mjs:75` | Integrantes y conteos de un grupo |
| X-06 | GET | `/center` | `scripts/centers-source.ts:93` | Centros |
| X-07 | GET | `/lineCenter/center/{id}` | `scripts/centers-source.ts:96` | Líneas de un centro |
| X-08 | GET | `/ods/center/{id}` | `scripts/centers-source.ts:97` | ODS de un centro |
| X-09 | GET | `/resolutionCenter/center/{id}` | `scripts/centers-source.ts:98, 122` | Resoluciones (el PDF llega en base64; el segundo uso es bajo demanda y sin caché) |
| X-10 | GET | `/center/investigator/{id}` | `scripts/centers-source.ts:131` | Centros de un investigador |
| X-11 | GET | `/investigator` | `scripts/investigators-source.ts:174` | Directorio completo (el origen trae datos personales; el BFF los proyecta) |
| X-12 | GET | `/investigator/seleccionados` | `scripts/investigators-source.ts:175` | Destacados, índice H y producción |
| X-13 | GET | `/group/investigator/{id}` | `scripts/investigators-source.ts:289` | Grupos de un investigador |
| X-14 | GET | `/proyectos/seleccionados` | `scripts/projects-source.ts:100, 134` | Proyectos y su equipo |
| X-15 | PATCH | `/proyectos/seleccionados/{id}/personal` | `scripts/projects-source.ts:119-123` (cliente `metrikWrite`, `:104-115`) | **Escritura**: agrega o actualiza una persona del equipo |
| X-16 | DELETE | `/proyectos/seleccionados/{id}/personal/{cedula}` | `scripts/projects-source.ts:126-130` | **Escritura**: quita a una persona del equipo |

El build (`scripts/prerender.mjs`) llama a las mismas funciones **sin caché y sin tratamiento de error**: si Metri-K falla, el build falla (`scripts/prerender.mjs:29-38`, `README.md:41`).

### 9.2 API de colaboración (ETL de Metri-K; `CRIS_COLLAB_URL`, por defecto `https://metrik.unisimon.edu.co/etl`)

Cliente `getJson`, tiempo máximo 30 s, sin reintentos (`scripts/collaboration-source.ts:43-50`).

| ID | Método | Endpoint | Archivo:línea | Uso |
|---|---|---|---|---|
| X-17 | GET | `{base}/api/collaboration/institution/affiliations/publications?year_from&year_to&include_publications=false` | `scripts/collaboration-source.ts:96` | Mapa por país |
| X-18 | GET | `{base}/api/collaboration/institution/affiliations/{País}/publications` | `scripts/collaboration-source.ts:85` | Publicaciones con un país |
| X-19 | GET | `{base}/api/collaboration/institution/publications` | `scripts/collaboration-source.ts:110` | Publicaciones institucionales por año |

### 9.3 ORCID público (`CRIS_ORCID_URL`, por defecto `https://pub.orcid.org/v3.0`)

| ID | Método | Endpoint | Archivo:línea | Uso |
|---|---|---|---|---|
| X-20 | GET | `{base}/{orcid}/record` | `scripts/orcid-source.ts:135-137` | Registro público (tiempo máximo 15 s; 404 y 409 se tratan como inexistente) |
| X-21 | GET | `{base}/expanded-search/?q=…&rows=8` | `scripts/orcid-source.ts:154-156` | Búsqueda por nombre (la consulta Lucene se escapa, `:145`) |

### 9.4 Backend de noticias e IAM (FastAPI `modulo_noticias`; `CRIS_NEWS_API_URL`, por defecto `http://localhost:8005`)

Fuera de este repositorio. Ubicación real en producción: PENDIENTE DE VALIDACIÓN.

| ID | Método | Endpoint | Archivo:línea | Uso |
|---|---|---|---|---|
| X-22 | GET | `{CRIS_NEWS_API_URL}/api/auth/me` | `scripts/api/portal-auth.ts:57-65` | Identidad del usuario del portal (se reenvía solo `Cookie`; 5 s) |
| X-23 | GET | `{CRIS_NEWS_API_URL}/api/auth/me/permissions` | `scripts/api/portal-auth.ts:57-65` | Permisos `portal.*` |
| X-24 | Cualquiera | `/news-api/*` → `{CRIS_NEWS_API_URL}/api/*` | `scripts/server.ts:76-103`; en Vite `vite.config.ts:46-53`; en Vercel `scripts/vercel-output.mjs:59` | Proxy comodín por el que el **navegador** usa el backend de noticias: noticias, privacidad, organización, usuarios, roles, permisos, auditoría y analítica (`src/infrastructure/news/*.ts`, `src/infrastructure/privacy/privacy-api.ts`). Los endpoints concretos del backend no están en este repositorio y no se inventarían aquí. En producción [Comprobado]: `/investigacion/news-api/` → 404 `{"detail":"Not Found"}`. |

### 9.5 Vercel Blob (SDK `@vercel/blob`; solo con `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID`)

Operaciones del SDK en `scripts/blob-store.ts`; prefijo de claves `cris/` (`scripts/stores.ts:151-161`).

| ID | Operación | Archivo:línea | Uso |
|---|---|---|---|
| X-25 | `get` (`useCache: false`) | `scripts/blob-store.ts:38` | Leer imágenes y documentos JSON |
| X-26 | `list` (paginado) | `scripts/blob-store.ts:64` | Versiones de imágenes |
| X-27 | `put` (`allowOverwrite: true`, `addRandomSuffix: false`) | `scripts/blob-store.ts:78-84, 110-116, 150-156` | Guardar imágenes y JSON |
| X-28 | `del` | `scripts/blob-store.ts:88` | Borrar imágenes |

Autenticación del SDK: token fijo o token OIDC temporal enviado por Vercel en `x-vercel-oidc-token` (`scripts/blob-store.ts:26-32`, `scripts/vercel-api.ts:19-21`). Los valores no se documentan.

### 9.6 Fuera del tiempo de ejecución

`npm run icons` descarga una fuente desde Google Fonts (`scripts/fetch-icons.mjs:4-18`); es una tarea de mantenimiento puntual, no una dependencia de ejecución, y no se cuenta entre los 28.

## 10. Observaciones para el equipo

- El conteo de **66 endpoints internos** y **28 externos** corresponde a la rama `proyectos` en b913907; cualquier ruta nueva debe añadirse en `scripts/api/routes/index.ts`.
- No existen pruebas directas de `router.ts`, `http.ts`, `admin-auth.ts` ni `center-password.ts`; la cobertura del BFF la dan `scripts/public-api.test.ts` (20 casos) y la prueba de caracterización con el archivo dorado `scripts/__golden__/public-api.golden.json` (323 peticiones) (detalle en [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md)).
- No hay límite de intentos en el inicio de sesión ni en la contraseña de centro (riesgo detallado en [15_matriz_riesgos.md](15_matriz_riesgos.md)).
