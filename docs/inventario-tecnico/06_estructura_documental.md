# VI. Recursos de información y estructura documental

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

> Convenciones: **[Comprobado]** = visto en el repositorio; **[Inferido]** = deducción razonada; **PENDIENTE DE VALIDACIÓN** = no verificable desde el repositorio. Rutas relativas a la raíz del repositorio. Este capítulo no reproduce valores de datos personales, secretos ni nombres de personas.

## 1. Campos de la plantilla

| Campo de la plantilla | Respuesta |
|---|---|
| Carpetas físicas / digitales | **Repositorio de código** (Git): raíz del proyecto, con `src/` (frontend), `scripts/` (BFF, servidor y compilación), `public/` (activos estáticos), `docs/` (documentación), `data/` (almacenes de datos; solo `data/ui-config.json` va a Git) y archivos de configuración en la raíz. Estructura completa en la sección 2. Remoto: `https://github.com/JuanArenas2002/CRIS-USB.git` (origen configurado en el clon local; titularidad institucional: **PENDIENTE DE VALIDACIÓN**). |
| Rutas compartidas / unidades de red | **PENDIENTE DE VALIDACIÓN.** No hay evidencia en el repositorio de una unidad de red o carpeta compartida con la documentación, los Excel de trabajo o los respaldos. Referencia del README: configuración nginx de ejemplo con `root /srv/cris-unisimon/dist` (`README.md:83`), que es un ejemplo, no una ubicación confirmada. |
| Ubicación en la estructura corporativa (dependencia, área, responsable) | **PENDIENTE DE VALIDACIÓN.** El repositorio no declara la dependencia ni el responsable formal. Pista: el correo de contacto del portal es un buzón institucional de la Vicerrectoría de Investigación (constante `CONTACT_EMAIL`, `src/shared/contact.ts:1`; la dirección no se reproduce aquí), lo que sugiere esa dependencia **[Inferido]**. |
| Archivos de trabajo, formatos y plantillas | Dos libros Excel de carga (ranking y publicaciones), plantillas HTML legacy, brandbook PDF, configuración publicada. Detalle en la sección 3. |
| Manuales existentes | `README.md`, `ARCHITECTURE.md`, `docs/PORTAL_ADMIN.md` (incluye guía funcional) y `FINAL_AUDIT_REPORT.md` (desactualizado). No existe manual de usuario para las vistas admin de fotos, centros, proyectos, ranking y producción. Detalle en la sección 4. |

## 2. Estructura de carpetas del repositorio

| Ruta | Contenido | Versionado | Evidencia |
|---|---|---|---|
| `src/` | Frontend React 19: `app/`, `application/`, `domain/`, `infrastructure/`, `presentation/`, `i18n/`, `shared/`, `styles/`, `entry-client.tsx`, `entry-server.tsx` | Sí | `ARCHITECTURE.md:3-26` |
| `scripts/` | BFF (`api/`), fuentes de Metri-K, almacenes, `server.ts`, `prerender.mjs`, `vercel-output.mjs`, `vercel-api.ts`, `fetch-icons.mjs`, pruebas | Sí | `package.json:6-16` |
| `scripts/__golden__/` | `public-api.golden.json` (~131 KB; instantánea de 323 peticiones en 8 escenarios) | Sí | `scripts/public-api.characterization.test.ts:16-17` |
| `public/` | `assets/` (marca `brand/`, `home/`, `ids/`, `ods/` 17 iconos WebP, logos), `fonts/` (3 `.woff2`), favicons | Sí | listado del directorio |
| `docs/` | `PORTAL_ADMIN.md` y esta carpeta `inventario-tecnico/` | Sí (el inventario aún sin commit) | `git status` |
| `data/` | Almacenes de datos en ejecución | **Solo** `data/ui-config.json` | `.gitignore:6-8` |
| `dist/`, `dist-ssr/`, `.vercel/` | Artefactos de compilación | No | `.gitignore:2-3,10` |
| `node_modules/` | Dependencias instaladas | No | `.gitignore:1` |
| `.claude/` | Configuración del asistente de desarrollo (agentes `explore` y `programador`, habilidad `orquestar`); **no es parte del producto** | Según el estado de Git del repositorio (no verificado) | listado del directorio |
| Raíz | `index.html` (plantilla de Vite), `package.json`, `package-lock.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.env.example`, `README.md`, `ARCHITECTURE.md`, `FINAL_AUDIT_REPORT.md`, `logo unisimon.png`, maquetas HTML legacy y `Brandbook Unisimón Research.pdf` | Sí, salvo el PDF | `git status` (el PDF figura sin seguimiento) |

## 3. Archivos de trabajo, formatos y plantillas

### 3.1 Excel de ranking de productividad (carga en `/admin/ranking`)

**[Comprobado]** El Excel se lee **en el navegador** del administrador con un lector propio de `.xlsx` (ZIP + XML, sin librería; `src/infrastructure/ranking/xlsx.ts:1-6`). Si la hoja pedida no existe, lee la primera (`xlsx.ts:73`). No entiende fórmulas sin valor guardado ni fechas con formato (`xlsx.ts:4-5`). Los Excel de trabajo **no se versionan** (`.gitignore:12-13`, porque el ranking trae cédulas) y su ubicación de custodia es **PENDIENTE DE VALIDACIÓN**.

| Elemento | Valor | Evidencia |
|---|---|---|
| Hoja | `Ranking_Completo` | `src/infrastructure/ranking/ranking-admin.ts:9` |
| Columnas obligatorias (la cabecera se compara sin tildes, espacios ni signos, en minúsculas) | `cc` (documento), `nombrecompleto`, `puestogeneral`, `puestocentro`, `centrounificado`, `indiceproductividad` | `ranking-admin.ts:30-45` |
| Datos enviados al servidor | `{cc, name, rank, centerRank, center, index}`; las demás columnas no salen del equipo | `ranking-admin.ts:2-4,11-18` |
| Uso | General, Top 12 y Top 60 comparten formato; cada uno se carga por separado | `src/domain/authors/author.ts:4-8`; `README.md:96` |
| Tratamiento en el servidor | La cédula se normaliza, se cruza con la de Metri-K y **no se guarda**; se almacena por id de investigador | `scripts/api/routes/ranking.ts:15-36` |
| Resultado de la carga | Contadores y listas de nombres de filas no encontradas, inactivas o inválidas | `ranking-admin.ts:20-28` |

### 3.2 Excel de ranking de publicaciones Scopus (carga en `/admin/produccion`)

| Elemento | Valor | Evidencia |
|---|---|---|
| Hoja | `Ranking` | `src/infrastructure/publications/publication-admin.ts:9` |
| Columnas obligatorias | `EID`, `Título` (`titulo`), `Puntaje` (`puntaje`) | `publication-admin.ts:27` |
| Columnas opcionales | `doi`, `abstract`, `año` (`ano`), `tipo documental`, `revista`, `issn`, `idioma`, `cuartil`, `citas`, `open access`, `coautoría internacional`, `países de afiliación`, `correspondencia institucional`, `autores de correspondencia`, `# Autores` (`autores`) | `publication-admin.ts:28-44` |
| Columnas de área | `Gran área 1` a `Gran área 5` | `publication-admin.ts:45` |
| Columna de puesto | `#`; si falta, el orden de las filas es el puesto | `publication-admin.ts:69,82-83` |
| Formatos de valor | Listas separadas por `\|`; booleanos "Sí"; ISSN con o sin guion | `publication-admin.ts:51-52,92-96` |
| Tope | 10 000 filas; cuerpo ≤16 MB | `scripts/api/routes/publications.ts:14,82-86` |
| Columnas ignoradas | Aportes del modelo, categorías SCImago y demás: no salen del equipo | `publication-admin.ts:2-4` |

### 3.3 Plantillas HTML legacy (maquetas de origen)

**[Comprobado]** Siete archivos HTML en la raíz, versionados desde el primer commit, que son las **maquetas estáticas originales** de las que se migró el portal a React (`README.md:3`). No los importa ningún módulo del código; en la configuración solo aparece `plantilla.html` (ignorada por ESLint en `eslint.config.js:7` y por Prettier en `.prettierignore:1`). Estado: **Sin uso (código muerto)** para la ejecución; valor de referencia histórica y de diseño.

| Archivo | Tamaño aproximado | Observación |
|---|---|---|
| `plantilla.html` | 127 KB | Maqueta general; ignorada por ESLint y Prettier. Es la que cita el README. |
| `plantillainicio.html` | 70 KB | Inicio |
| `plantillagrupo.html` | 102 KB | Grupo |
| `plantillacentro.html` | 103 KB | Centro |
| `plantillainv.html` | 110 KB | Investigador |
| `platillaproyecto.html` | 76 KB | Proyecto (el nombre tiene una errata: "platilla") |
| `proyectogeneral.html` | 72 KB | Proyectos (vista general) |

Contienen direcciones de correo de ejemplo o institucionales incrustadas en el HTML (por ejemplo `plantillainv.html:414`, `plantillagrupo.html:324`, `plantillacentro.html:1799`, `plantilla.html:2478`); **no se reproducen**. Revisar antes de cualquier publicación del repositorio.

### 3.4 Otros recursos

| Recurso | Ubicación | Formato | Observación |
|---|---|---|---|
| Brandbook | `Brandbook Unisimón Research.pdf` (raíz) | PDF (~14 MB) | **Sin versionar** (archivo sin seguimiento en Git); ya figuraba así en `FINAL_AUDIT_REPORT.md:20`. Fuente de la identidad visual; su custodia y versión vigente son **PENDIENTE DE VALIDACIÓN**. |
| Logo | `logo unisimon.png` (raíz) y `public/assets/unisimon-logo.png`, `public/assets/logo-research*.svg` | PNG/SVG | Versionados. |
| Configuración publicada del portal | `data/ui-config.json` | JSON (~46 KB; claves `version`, `draft`, `published`, `publishedAt`, `publishedBy`, `history`, `audit`) | Versionado **y** escrito en ejecución por el portal admin. Contiene nombres de personas en la auditoría: no se reproducen (`docs/PORTAL_ADMIN.md:989-1052` describe el modelo). |
| Plantilla de variables | `.env.example` | Texto | Documenta las variables; **no contiene valores secretos**. Omite `CRIS_PUBLICATIONS_FILE` (ver capítulo VII). |
| Instantánea de pruebas | `scripts/__golden__/public-api.golden.json` | JSON (~131 KB) | Se regenera con `UPDATE_GOLDEN=1` (`scripts/public-api.characterization.test.ts:5,17`). |
| Íconos y fuentes | `public/assets/ods/` (17 WebP), `public/assets/ids/`, `public/fonts/` | WebP, SVG, woff2 | Íconos de ODS en español (`src/domain/ods/ods.ts:32-33`). |

## 4. Inventario documental

| Documento / Archivo | Ubicación | Propósito | Responsable (si se conoce) | Estado |
|---|---|---|---|---|
| `README.md` | raíz (108 líneas) | Requisitos, variables, scripts, tres modalidades de despliegue (servidor propio, Vercel, nginx), fotos/ranking, SEO, portal admin | PENDIENTE DE VALIDACIÓN | Vigente con vacíos: dice "Node 24+" pero jsdom exige 24.15 o posterior en la serie 24 (22.22.2 en la serie 22); su tabla de variables omite `CRIS_ORCID_URL`, `CRIS_COLLAB_URL`, `CRIS_NEWS_API_URL`, `CRIS_UI_CONFIG_FILE` y `CRIS_LOGOS_DIR`; no menciona las opciones de `vitest` necesarias. Última modificación en Git: 09/12/2026 (b038c9c). |
| `ARCHITECTURE.md` | raíz (192 líneas) | Capas, páginas, decisiones, estructura del BFF, contrato de rutas, limitaciones | PENDIENTE DE VALIDACIÓN | Vigente con vacíos: el árbol del BFF omite `portal-auth.ts`, `stores.ts`, `blob-store.ts`, `photo-store.ts`, `ods-store.ts`, `vercel-api.ts` y las fuentes de centros, colaboración y ORCID. Última modificación: 09/12/2026. |
| `FINAL_AUDIT_REPORT.md` | raíz (191 líneas) | Cierre técnico de una refactorización (fases 1 a 4) | PENDIENTE DE VALIDACIÓN | **Desactualizado** (instantánea del 24/11/2026): cita como último commit `f80fc63` (`:17`) cuando HEAD es b913907; 232 pruebas (`:116,121`) frente a 495 casos ejecutados hoy ([14_pruebas_y_calidad.md](14_pruebas_y_calidad.md)); límites de cuerpo de 1 KB/1 MB/4 MB (`:149`) frente a 16 MB para publicaciones (`scripts/api/http.ts:9`). Usar solo como referencia histórica. |
| `docs/PORTAL_ADMIN.md` | `docs/` (1178 líneas) | Portal administrativo de configuración de UI: auditoría, endpoints, trazabilidad, vistas, decisiones, modelo, seguridad, caché, operación (§9), guía funcional (§10), pruebas y deuda (§12) | PENDIENTE DE VALIDACIÓN | Es el documento más completo y reciente (09/12/2026). Su §12 exige `--pool=vmThreads --maxWorkers=2` pero `package.json:16` ejecuta `vitest run` sin esas opciones. |
| `.env.example` | raíz | Plantilla de variables de entorno (sin valores secretos) | PENDIENTE DE VALIDACIÓN | Vigente; falta `CRIS_PUBLICATIONS_FILE`. Ver capítulo [VII](07_accesos_e_integraciones.md). |
| Plantillas HTML (`plantilla*.html`, `platillaproyecto.html`, `proyectogeneral.html`) | raíz | Maquetas estáticas de origen de la migración | PENDIENTE DE VALIDACIÓN | Sin uso (código muerto); versionadas. |
| `scripts/__golden__/public-api.golden.json` | `scripts/__golden__/` | Instantánea de referencia de las respuestas de la API (pruebas de caracterización) | PENDIENTE DE VALIDACIÓN | Vigente; se actualiza con `UPDATE_GOLDEN=1`. |
| `data/ui-config.json` | `data/` | Configuración publicada del portal y su historial/auditoría | Administradores del portal (permisos `portal.*`); personas: PENDIENTE DE VALIDACIÓN | Vigente; versión 58 en el equipo de desarrollo. |
| `.claude/` (`agents/`, `skills/orquestar/`) | `.claude/` | Configuración del asistente de IA usado en el desarrollo | Equipo de desarrollo | No es documentación del producto; no usar como fuente de requisitos. |
| `public/assets/` | `public/assets/` | Activos gráficos: marca, ODS, identificadores académicos, portada | Equipo de diseño: PENDIENTE DE VALIDACIÓN | Vigente. |
| `Brandbook Unisimón Research.pdf` | raíz | Manual de identidad visual | PENDIENTE DE VALIDACIÓN | Vigente, **no versionado**. |
| Inventario técnico y documental (esta carpeta) | `docs/inventario-tecnico/` | Inventario institucional del proyecto (capítulos 00 a 16 y `diagrams/`) | Equipo que elabora el levantamiento del 16/12/2026 | En elaboración (aún sin commit). |

## 5. Documentos faltantes para la continuidad

**[Comprobado]** que no existen en el repositorio (búsqueda en raíz y `docs/`); su existencia fuera del repositorio es **PENDIENTE DE VALIDACIÓN**.

| # | Documento faltante | Para qué serviría | Prioridad sugerida |
|---|---|---|---|
| 1 | **Runbook de producción**: servidor, proceso (`npm start`, gestor de procesos), nginx, rutas, reinicio, logs | Operar y recuperar el servicio sin depender de una persona | Alta |
| 2 | **Procedimiento de respaldo y restauración** de `data/` (con frecuencia, destino, prueba de restauración) | `README.md:60` solo dice "respáldalos" | Alta |
| 3 | **Contrato formal de la API de Metri-K** (endpoints, campos, autenticación, límites) | Hoy solo existe el contrato observado en el código (capítulo [V](05_bases_de_datos.md)) | Alta |
| 4 | **Política de rotación del token de administración**, de la contraseña de centro y de las credenciales de Blob | Hoy la rotación es un procedimiento implícito (capítulo [VII](07_accesos_e_integraciones.md)) | Alta |
| 5 | **Manual de usuario de las vistas admin** (`/admin/fotos`, `/admin/centros`, `/admin/proyectos/fotos`, `/admin/ranking`, `/admin/produccion`) con captura de los Excel esperados | Capacitar a quien cargue datos; solo el portal `/admin/portal` tiene guía (`docs/PORTAL_ADMIN.md` §10) | Media |
| 6 | **Registro de incidentes** y bitácora de cambios en producción | La API no registra errores (502 genérico sin log, `scripts/api/router.ts:99-103`) | Media |
| 7 | **Diagrama y procedimiento de despliegue en producción** (el README describe tres modalidades, no cuál es la real) | Reproducir el despliegue | Alta |
| 8 | **Plantilla oficial de los dos Excel** (archivo de ejemplo sin datos personales) | Evitar errores de columnas | Media |
| 9 | **Acuerdo de nivel de servicio / responsables** (propietario del producto, soporte, escalamiento) | Continuidad ante cambios de personal | Alta |
| 10 | **Guía de contribución y flujo de ramas/revisión**; CI (no hay `.github/`, ni `Dockerfile`, ni `vercel.json`) | Calidad y despliegue repetible | Media |
| 11 | **Evaluación de impacto y tratamiento de datos personales** del portal (correo público de centros y directores, cédulas en memoria) | Cumplimiento normativo | Media |
| 12 | **Documentación del backend de noticias/IAM** y de su base de datos | Es una dependencia externa crítica para `/admin/portal` y `/noticias` | Alta |

## 6. Pendientes de validación (capítulo VI)

- Unidades de red o carpetas compartidas para documentación, Excel de trabajo y respaldos.
- Dependencia, área y responsables formales del proyecto y de cada documento.
- Titularidad institucional del repositorio remoto y política de acceso.
- Versión vigente y custodia del brandbook.
- Si existe documentación fuera del repositorio (gestor documental, wiki institucional).
