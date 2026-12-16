# Capítulo VIII. Otros elementos técnicos relevantes

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Este capítulo reúne lo que no encaja en los capítulos anteriores: procesos en segundo plano, automatizaciones, cachés, registro, monitoreo, manejo de errores, recuperación ante fallos y deuda técnica. Etiquetas: **[Comprobado]**, **[Inferido]**, PENDIENTE DE VALIDACIÓN. Referencias: [11_arquitectura_general.md](11_arquitectura_general.md), [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md), [15_matriz_riesgos.md](15_matriz_riesgos.md), [16_continuidad_operativa.md](16_continuidad_operativa.md).

## 1. Arquitectura lógica (resumen)

El navegador carga páginas prerenderizadas (SSG, generadas en el build) o la SPA de React y, al hidratar, consulta `/api/*`. Un único proceso Node (`scripts/server.ts`) sirve los estáticos de `dist/` y delega `/api/*` en el BFF (`scripts/api/router.ts`), que es la única puerta hacia Metri-K (datos maestros), la API ETL de colaboración, ORCID y el almacenamiento propio (`data/` en disco o Vercel Blob). `/news-api/*` se reenvía al backend de noticias/IAM (externo). Detalle y diagramas: [11_arquitectura_general.md](11_arquitectura_general.md) y [ARCHITECTURE.md](../../ARCHITECTURE.md) (esta última no menciona varios módulos actuales, véase 12).

## 2. Procesos en segundo plano

| Proceso | Dónde corre | Disparador | Evidencia | Estado |
|---|---|---|---|---|
| Precompresión Brotli (calidad 11) y gzip (nivel 9) de `html\|js\|css\|json\|xml\|txt\|svg` de `dist/`, en memoria, invalidada por fecha del archivo | Servidor Node | Al arrancar `createSiteServer`; mientras no está lista se responde con gzip al vuelo | `scripts/server.ts:32-59,139-143` | Implementado **[Comprobado]** |
| Refresco de todas las consultas tras hidratar | Navegador | `requestIdleCallback` (límite 4 s) o `setTimeout` de 2 s | `src/entry-client.tsx:48-54` | Implementado |
| Prefetch de las páginas de noticias (código, lazy) | Navegador | Tiempo ocioso tras montar la app (1,5 s de respaldo) | `src/app/App.tsx:72-79` | Implementado |
| Medición de lecturas de noticias: latidos cada 15 s con actividad reciente (<30 s) y envío con `sendBeacon` a `/news-api/news/lecturas`; solo con consentimiento de analítica | Navegador | Lectura de una noticia | `src/infrastructure/news/news-reading.ts:17-22,95-110` | Implementado |
| Traducción automática de líneas de investigación | Navegador | Solo con la Translator API del navegador | `src/presentation/hooks/use-auto-translate.ts:4-9` | Experimental |

No hay colas de trabajo ni hilos de trabajo propios del servidor más allá de los hilos de `zlib` **[Comprobado]** (búsqueda de `queue`, `cron`, `worker_threads` y bibliotecas de colas en `scripts/`, `src/` y `package.json`: sin resultados).

## 3. Cronjobs

**No hay ninguno en el repositorio** **[Comprobado]** (no existen archivos de cron, workflows ni scripts programados). `README.md:45` recomienda "reconstruir periódicamente (p. ej. cada noche)" para que el HTML y el sitemap incluyan lo nuevo de Metri-K, pero **esa reconstrucción no está automatizada en el repositorio**. Si en producción existe un cron o un servicio externo que lo haga: PENDIENTE DE VALIDACIÓN (administrador del servidor). Mientras tanto el navegador refresca los datos desde `/api` tras hidratar, pero el HTML indexable y el `sitemap.xml` quedan con los datos del último build.

## 4. Scripts automatizados

| Script | Uso | Evidencia |
|---|---|---|
| `npm run dev` / `build` / `build:spa` / `start` / `preview` | Desarrollo, compilación completa, solo SPA, servidor de producción, vista previa | `package.json` (scripts) |
| `npm run typecheck`, `lint`, `format`, `test` | Calidad (véase [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md)) | `package.json` |
| `npm run icons` → `scripts/fetch-icons.mjs` | Descarga la fuente de iconos (URL tomada de `index.html`) a `public/fonts/material-symbols.woff2` | `scripts/fetch-icons.mjs:4-18` |
| `scripts/prerender.mjs`, `scripts/vercel-output.mjs` | Pasos de `npm run build` | `package.json` (script `build`) |

No existen scripts de migración, semillas ni respaldo.

## 5. Colas

No existen **[Comprobado]**. Las cargas de Excel y publicaciones son síncronas (petición única, máximo 10 000 filas; 1 MB ranking, 16 MB publicaciones, `scripts/api/http.ts:4-9`).

## 6. Cachés

| Caché | Dónde | TTL / tope | Evidencia |
|---|---|---|---|
| Datos de Metri-K y colaboración | Memoria del proceso (BFF) | 10 min, con copia "stale" servida si la carga falla; sin edad máxima | `scripts/api/cache.ts:1,46-59` |
| Grupos, centros, proyectos, directorio, staffing | Memoria (BFF) | 10 min | `scripts/api/context.ts:85-87,133,142` |
| `groupsOf`, `centersOf`, `groupMembers`, colaboración por año | Memoria (BFF) | 10 min, **sin tope** | `scripts/api/context.ts:91-111,151-165` |
| Perfil ORCID / búsqueda ORCID | Memoria (BFF) | 10 min; tope 500 / 200 (FIFO) | `scripts/api/context.ts:73-83` |
| Versiones/mapas de Vercel Blob | Memoria | 30 s, deduplica llamadas en vuelo | `scripts/blob-store.ts:35,44-57` |
| Fotos, logos, ranking, publicaciones, configuración de UI | Sin caché en el BFF | — | `scripts/api/context.ts:114-125,173-214` |
| Respuestas JSON de la API | CDN / navegador / nginx | `public, max-age=0, s-maxage=30, stale-while-revalidate=60` | `scripts/api/http.ts:82-87` (verificado en producción) |
| Fotos con `?v=` | Navegador | inmutable 1 año | `scripts/api/routes/images.ts:29-33` |
| Estáticos con hash | Navegador | `public, max-age=31536000, immutable`; el resto `no-cache` | `scripts/server.ts:152-154` |
| TanStack Query | Navegador | 10 min `staleTime`/`gcTime` global; configuración de UI 5 min; ORCID 30 min; sesión de noticias 0 | `src/app/App.tsx:92-93` |
| Datos privados (admin) | — | `no-store` | `scripts/api/http.ts:11-12` |

Todas las cachés del servidor son por proceso: no se comparten entre instancias (en Vercel, cada instancia tiene la suya, `scripts/api/cache.ts:14`).

## 7. Registro (logs)

**Solo hay mensajes de arranque**: URL, origen de datos, destino de fotos y aviso por falta de `CRIS_ADMIN_TOKEN` (`scripts/server.ts:219-224`), y mensajes de `prerender.mjs` (`scripts/prerender.mjs:242-247`). No hay logger, ni registro de peticiones ni de errores del servidor: las excepciones de la API se transforman en 502 sin escribir nada (`scripts/api/router.ts:101-102`). En el cliente, `console.error` ante contratos de API rotos (`src/infrastructure/http/api-client.ts:70`, `src/infrastructure/news/news-http.ts:74`, `src/infrastructure/ui-config/ui-config-api.ts:121`). Los registros de nginx (acceso/errores) probablemente existan; ubicación y retención: PENDIENTE DE VALIDACIÓN. Auditoría funcional: el portal administrativo guarda hasta 1000 acciones (quién, cuándo, qué cambió) en `ui-config.json` (`src/domain/ui-config/ui-config.ts:318-321`); las acciones del `/admin/*` por token no se auditan.

## 8. Monitoreo

Solo existe `GET /api/portal/sources` (permiso `portal.view`): último error (300 caracteres) y contadores por fuente de datos desde `sourceHealth` (`scripts/api/cache.ts:17-38`, `scripts/api/routes/ui-config.ts:191-198`), por instancia y en memoria (se pierde al reiniciar). No hay endpoint de salud sin autenticación, métricas, trazas ni alertas **[Comprobado]**. Monitoreo externo de la institución: PENDIENTE DE VALIDACIÓN.

## 9. Manejo de errores

| Capa | Mecanismo | Evidencia |
|---|---|---|
| Servidor: forma | Errores como `{detail}` (estilo FastAPI); validación en `jsonField`, `readField`, `pageParams`; excedente de cuerpo con `readField` → 400 (no 413) | `scripts/api/http.ts:30-73` |
| Servidor: fallos de guardado | `saveOr500`: 500 con mensaje de la ruta y motivo | `scripts/api/http.ts:100-114` |
| Servidor: no controlados | 502 "Servicio de datos no disponible", sin log | `scripts/api/router.ts:101-102` |
| Servidor: autorización | 503 sin `CRIS_ADMIN_TOKEN`; 401; 403 (contraseña de centro, permisos `portal.*`); 409 versión de configuración | `scripts/api/router.ts:51,55`, `scripts/api/routes/ui-config.ts:69` |
| Servidor: fuentes | Tiempos de espera: Metri-K 20 s, colaboración 30 s, ORCID 15 s, sesión del portal 5 s; sin reintentos | `scripts/groups-source.ts:129-138`, `scripts/collaboration-source.ts:43-50`, `scripts/orcid-source.ts:131-142`, `scripts/api/portal-auth.ts` |
| Cliente: HTTP | `createApiClient` con timeout de 15 s y `ApiError` con códigos; validación Zod con `safeParse`: si el contrato se rompe, registra y falla | `src/infrastructure/http/api-client.ts:4-29,48-74` |
| Cliente: reintentos | No reintenta 4xx; red/5xx hasta 2 veces | `src/app/App.tsx:95-96` |
| Cliente: UI | `ErrorState`/`EmptyState`; los mensajes salen de `common:errors.<code>` | `src/presentation/components/feedback/Feedback.tsx:11,39` |
| Repositorios | Devuelven `null` ante 404 | convención de `src/infrastructure/*` |

## 10. Notificaciones

No existen (correo, mensajería, webhooks ni alertas) en el repositorio **[Comprobado]**. Las notificaciones del módulo de noticias, si las hay, serían del backend externo: PENDIENTE DE VALIDACIÓN.

## 11. Procedimientos de instalación, actualización y despliegue (resumen)

Resumen: `npm ci` → `.env` → `npm run build` (requiere Metri-K) → `npm start` detrás de nginx con `CRIS_BASE_PATH=/investigacion` (producción, **[Inferido]**). Actualización: `git pull && npm ci && npm run build` y reiniciar el proceso. Detalle, validaciones y solución de problemas: [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md). Procedimientos operativos: [16_continuidad_operativa.md](16_continuidad_operativa.md).

## 12. Recuperación ante fallos

| Situación | Qué ocurre hoy | Evidencia |
|---|---|---|
| Metri-K deja de responder con caché caliente | Se sirve la última copia buena ("stale"), sin edad máxima; `sourceHealth` registra el error | `scripts/api/cache.ts:46-59` |
| Metri-K caído sin caché (arranque en frío) | 502 `Servicio de datos no disponible` | `scripts/api/router.ts:101-102` |
| Metri-K caído durante el build | El build termina con error y no se genera un sitio prerenderizado vacío; **[Inferido]** `dist/` puede quedar sin páginas (Vite vacía la carpeta antes). El sitio ya en ejecución con otra carpeta no se ve afectado | `scripts/prerender.mjs:29`; véase R-02 |
| Backend de noticias caído | `/news-api/*` responde 502 JSON; `/api/portal/*` responde 502; el portal público sigue | `scripts/server.ts:98-101`, `scripts/api/portal-auth.ts:66-91` |
| Configuración de UI errónea | Descartar borrador (`portal.admin`), `rollback` a una versión del historial (hasta 20) o volver a publicar; los valores originales del código se usan si la configuración falla | `scripts/api/routes/ui-config.ts:114-144`, `src/presentation/hooks/use-ui-config.ts` |
| Fotos/datos de `data/` perdidos | Restaurar desde respaldo; si no existe, volver a cargar Excel y fotos. No hay respaldo automático | [16_continuidad_operativa.md](16_continuidad_operativa.md) |
| Caída del proceso Node | Sin reinicio automático evidenciado en el repositorio; gestor de procesos en producción: PENDIENTE DE VALIDACIÓN | `README.md:59` |

## 13. Limitaciones conocidas

- Sin logs de errores, sin límites de intentos, sin CSP/HSTS, sin CORS explícito (véase 15).
- Caché y estado de salud por proceso; no escala horizontalmente.
- Los almacenes de archivos escriben de forma atómica pero sin bloqueo entre procesos.
- El HTML prerenderizado no aplica la configuración publicada del portal (R-12); el prerender de relacionamiento va sin datos (`src/entry-server.tsx:98-103`).
- `/noticias` y `/privacidad` no se prerenderizan (solo SPA) y no entran al sitemap.
- La hidratación solo ocurre si el idioma es español y la URL no tiene parámetros (`src/entry-client.tsx:43-48,78`).
- El directorio descarga todos los investigadores (`src/application/authors/author-queries.ts:48`); la ficha de grupo consulta uno por uno a los integrantes (N+1).
- Grupos interinstitucionales aparecen en el listado sin ficha (`src/domain/groups/group.ts:37-41`).
- Excel: lector propio sin fórmulas ni fechas con formato (`src/infrastructure/ranking/xlsx.ts:4`).
- `data/ods.json` existe en local sin referencias en el código.

## 14. Deuda técnica

### 14.1 Comentarios `ponytail:`

Convención del equipo para marcar deudas o límites asumidos. **Total: 31 comentarios en 26 archivos** (23 en `src/`, 8 en `scripts/`), contados con `grep -rn "ponytail:" src scripts` el 16/12/2026. No hay `TODO`, `FIXME` ni `HACK` **[Comprobado]**. Los más relevantes:

| Ubicación | Deuda |
|---|---|
| `scripts/api/cache.ts:44` | Caché en memoria de un proceso; basta para ~600 investigadores y ~50 grupos |
| `scripts/api/cache.ts:14` | La métrica de salud es por instancia (en Vercel cada una tiene la suya) |
| `scripts/api/context.ts:72` | Tope de 500 perfiles ORCID en memoria |
| `scripts/api/context.ts:170` | Una consulta a Metri-K por investigador (cacheada 10 min, 8 a la vez); con cientos hay que revisarlo |
| `scripts/api/portal-auth.ts:41` | Sin caché de sesión: 2 peticiones al backend de noticias por llamada |
| `scripts/api/routes/ui-config.ts:59` | Leer-comprobar-escribir sin bloqueo entre procesos: dos ediciones simultáneas podrían pisarse |
| `scripts/api/routes/projects.ts:7` | Listado de proyectos completo (~10): resumirlo si pasan de cientos |
| `scripts/photo-store.ts:25` | Tope de 99 posiciones por proyecto |
| `src/application/authors/author-queries.ts:48` | `page` ya no se usa; trae a todos (~130); paginar si crece a miles |
| `src/domain/groups/group.ts:158` | Mover búsqueda y paginación al backend si el catálogo crece a cientos |
| `src/domain/relations/relations.ts:79` | Año inicial del selector fijo |
| `src/domain/ui-config/ui-config.ts:318` | `history` y `audit` se recortan por cantidad; sin archivo histórico |
| `src/infrastructure/ranking/xlsx.ts:4` | No entiende fórmulas sin valor ni fechas con formato |
| `src/infrastructure/ui-config/endpoint-schemas.ts:32` | `staffing` y `trajectory` duplicados (inline en `http-group-repository.ts`) |
| `src/i18n/index.ts:31,35,94` | Lista de bots por User-Agent; catálogos sin carga por idioma; quitar un reemplazo de texto exige recargar |
| `src/presentation/hooks/use-auto-translate.ts:9` | Solo navegadores con la API; traducción en el BFF si hace falta |
| `src/presentation/pages/admin-shell/AdminApp.tsx:18` | Piezas visuales compartidas viven aún en `news-admin/ui.tsx` |
| `src/app/App.tsx:91` | Una petición por consulta; el admin invalida y la hidratación refresca |

### 14.2 Código muerto y huérfano

- `src/presentation/components/home/NewsSpotlight.tsx` y `ProjectSpotlight.tsx`: no se montan (`src/domain/ui-config/catalog.ts:1779`); `NewsSpotlight` incluso tiene 7 pruebas.
- `src/presentation/pages/ComingSoonPage.tsx`: sin rutas activas (todos los ítems de `NAV_ITEMS` son `ready:true`).
- `useFeaturedAuthors` (`src/presentation/hooks/use-authors.ts:18`) y `useInstitutionByYear` (`src/presentation/hooks/use-relations.ts:22`) sin llamadas; `/api/relations/by-year` sin consumidor en la interfaz.
- Propiedades que el BFF envía y la interfaz no usa (`src/domain/ui-config/catalog.ts:1766-1842`): `countries`, `correspondenceAuthors`, `authorsCount`, `issn`, `areas`, `CountryPublication.partners`, `leader.orcid`.
- Maquetas HTML heredadas en la raíz (`plantilla*.html`, `platillaproyecto.html`, `proyectogeneral.html`), sin importar desde código; contienen correos.
- `data/ods.json` (local, sin referencias), `pnpm-lock.yaml` y `pnpm-workspace.yaml` residuales.

### 14.3 Duplicaciones

- Lectura de Excel y envío: `src/infrastructure/ranking/ranking-admin.ts` y `src/infrastructure/publications/publication-admin.ts`.
- Lógica de `staffing`/`trajectory` entre `endpoint-schemas.ts` y `http-group-repository.ts`.
- Doble paleta de categorías (`src/presentation/components/groups/category-tone.ts` y `TONE` en `GroupsOverview.tsx`).
- Cifras de la portada y de `/relacionamiento` difieren (Colombia excluida/incluida).
- Importaciones sin extensión en `src/domain/*` que Vite avisa como incompatibles con un futuro cargador nativo (véase [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md) §2).
- Tres supresiones de lint: `src/presentation/hooks/use-author-search.ts:45`, `use-auto-translate.ts:106`, `use-publications.ts:62`.

### 14.4 Documentación desactualizada

- `FINAL_AUDIT_REPORT.md`: último commit f80fc63, 232 pruebas, límites de 4 MB (hoy HEAD b913907, 496 pruebas (todas pasan tras la corrección del 16/12/2026, pendiente de commit y despliegue), 16 MB para publicaciones).
- `ARCHITECTURE.md`: árbol del BFF sin `portal-auth.ts`; capas sin `stores.ts`, `blob-store.ts`, `photo-store.ts`, `ods-store.ts`, `vercel-api.ts` ni las fuentes de centros, colaboración y ORCID; `:64` sobre datos de Metri-K debe verificarse con el responsable.
- `README.md`: "Node 24+" frente a las dependencias; tabla de variables incompleta; `.env.example` sin `CRIS_PUBLICATIONS_FILE`; no menciona los flags de Vitest.
- `docs/PORTAL_ADMIN.md` cita "57 componentes" (`:734`) mientras el catálogo declara 71 (`src/domain/ui-config/catalog.ts`, conteo de `comp(`); y pide los flags de Vitest que `npm test` no incluye.
- Selector de idioma de la cabecera: `src/presentation/components/layout/SiteHeader.tsx:115,189` usaba la clave `'languageSelector'` y el catálogo (`src/domain/ui-config/options.ts:355-384`) y `data/ui-config.json` usan `'language'` (8522e2a), por lo que el selector no se mostraba nunca (confirmado en producción el 16/12/2026). Corregido a `show('language')` con prueba de regresión; **pendiente de commit y despliegue** (véase R-36 en [15_matriz_riesgos.md](15_matriz_riesgos.md)).
- Estado de pruebas: 496 casos, todos pasan tras la corrección del 16/12/2026 (pendiente de commit y despliegue); la ejecución inicial del mismo día tuvo 3 fallos por cambios posteriores (véase 14).

## 15. Recomendaciones de mantenimiento

1. **Operación**: un gestor de procesos con reinicio automático y logs, monitoreo externo y alertas, y una reconstrucción programada (build en carpeta aparte) para refrescar SEO. Véase [16_continuidad_operativa.md](16_continuidad_operativa.md).
2. **Datos**: respaldos programados de `data/` y prueba de restauración; que una lectura fallida nunca provoque un guardado desde vacío.
3. **Seguridad**: límite de intentos, rotación del token y cabeceras de seguridad (véase [15_matriz_riesgos.md](15_matriz_riesgos.md)).
4. **Calidad**: desplegar las correcciones del 16/12/2026, fijar `pool`/`maxWorkers` en la configuración, añadir CI y cobertura.
5. **Documentación**: actualizar `README.md` y `ARCHITECTURE.md`, marcar `FINAL_AUDIT_REPORT.md` como histórico y mantener este inventario con cada versión.
6. **Código**: limpiar código muerto y maquetas con datos personales; unificar gestor de paquetes y declarar `engines`.
7. **Cadencia**: revisar dependencias cada trimestre (`npm outdated`, `npm audit`) y los `ponytail:` al planear cada versión.
