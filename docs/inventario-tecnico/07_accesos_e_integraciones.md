# VII. Accesos, credenciales, APIs y contactos

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

> **Regla de este capítulo:** no contiene contraseñas, tokens, hashes, cédulas, correos personales ni nombres de personas. La columna de credenciales dice **dónde** se guarda cada secreto y **quién** lo custodia, nunca su valor. No se abrió `.env` ni `data/center-passwords.json`; las variables se documentan a partir de `.env.example` y del código.
>
> Convenciones: **[Comprobado]** = visto en código/configuración o en producción; **[Inferido]** = deducción razonada; **PENDIENTE DE VALIDACIÓN** = no verificable desde el repositorio. Rutas `ruta:línea` relativas a la raíz del repositorio.

## 1. Tabla de accesos (formato de la plantilla)

| Plataforma / Sistema / API | Enlace de Acceso (URL) | Usuario / Perfil / Rol | Contraseña / Token API | Custodio o Método de Gestión |
|---|---|---|---|---|
| Portal público Unisimón Research | `https://metrik.unisimon.edu.co/investigacion/` | Anónimo (lectura pública) | No aplica | No aplica |
| Vistas ocultas de administración con token: `/admin/fotos`, `/admin/centros`, `/admin/ranking`, `/admin/produccion` y `/admin/proyectos/fotos` | `https://metrik.unisimon.edu.co/investigacion/admin/…` | Administrador general (un único rol compartido) | No se registra aquí — ver variable `CRIS_ADMIN_TOKEN` (archivo `.env` o variables de entorno del servidor) | Custodio: **PENDIENTE DE VALIDACIÓN**. Método: variable de entorno del proceso `npm start`; se entrega al administrador por un canal fuera del repositorio |
| Vista `/admin/proyectos/fotos` (segundo factor: contraseña de centro) | `https://metrik.unisimon.edu.co/investigacion/admin/proyectos/fotos` | Director de centro (solo sus proyectos) | No se registra aquí — ver almacén `center-passwords` (solo el hash, `data/center-passwords.json` o Blob `cris/center-passwords.json`); la asigna el administrador general en `/admin/centros` | Administrador general asigna y entrega; cada director la custodia. Responsable formal: **PENDIENTE DE VALIDACIÓN** |
| Portal administrativo de configuración de UI | `https://metrik.unisimon.edu.co/investigacion/admin/portal` | Usuarios del IAM del backend de noticias con permisos `portal.view`, `portal.edit`, `portal.publish`, `portal.admin` | No se registra aquí — credenciales de cada usuario en el IAM del backend de noticias | Responsable del módulo de noticias/IAM: **PENDIENTE DE VALIDACIÓN** |
| Panel de noticias | `https://metrik.unisimon.edu.co/investigacion/admin/noticias` | Usuarios del IAM con permisos `news.*` (y los de usuarios, roles, auditoría que el backend defina) | No se registra aquí — credenciales en el IAM del backend de noticias | Responsable del módulo de noticias/IAM: **PENDIENTE DE VALIDACIÓN** |
| API de Metri-K | `https://metrik.unisimon.edu.co/back/api` (valor por defecto, `CRIS_METRIK_URL`) | Ninguno: el BFF no envía credenciales | No se registra aquí — no se usa ninguna en el código (ver 3.1) | Responsable de Metri-K: **PENDIENTE DE VALIDACIÓN** |
| API de colaboración (ETL de Metri-K) | `https://metrik.unisimon.edu.co/etl` (valor por defecto, `CRIS_COLLAB_URL`) | Ninguno | No se registra aquí — no se usa ninguna en el código | Responsable de Metri-K: **PENDIENTE DE VALIDACIÓN** |
| ORCID API pública | `https://pub.orcid.org/v3.0` (valor por defecto, `CRIS_ORCID_URL`) | Anónimo (API pública; solo información pública) | No aplica | ORCID (servicio externo). Sin cuenta institucional en el código |
| Backend de noticias e IAM (FastAPI) | Alcanzado como `/investigacion/news-api/…`; destino `CRIS_NEWS_API_URL` (`.env.example` apunta a `https://metrik.unisimon.edu.co/noticias`) | Cookie de sesión del usuario (el BFF solo la reenvía) | No se registra aquí — gestionado por el IAM del backend | Responsable del módulo de noticias: **PENDIENTE DE VALIDACIÓN** |
| Vercel Blob (almacén opcional) | Panel de Vercel (Storage → Blob) | Propietario del proyecto en Vercel | No se registra aquí — ver variables `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID` (conexión OIDC) en la configuración del proyecto de Vercel | **PENDIENTE DE VALIDACIÓN**; además, el uso de Blob en producción no está confirmado (la evidencia apunta a servidor propio) |
| Vercel (hosting alterno) | Proyecto de Vercel (ejemplo del README: dominio `vercel.app`) | Propietario del proyecto | No se registra aquí — panel de Vercel | **PENDIENTE DE VALIDACIÓN** (modalidad B del README; no confirmada en producción) |
| GitHub (repositorio remoto) | `https://github.com/JuanArenas2002/CRIS-USB` (remoto `origin`) | Colaboradores del repositorio | No se registra aquí — credenciales de cada usuario (SSH o token personal) en su gestor | Titular del repositorio: **PENDIENTE DE VALIDACIÓN** |
| Google Search Console | `https://search.google.com/search-console` | Propietario de la propiedad web | No aplica (verificación por archivo HTML público; nombre en `CRIS_GOOGLE_VERIFICATION`) | **PENDIENTE DE VALIDACIÓN** |
| Servidor de producción (nginx/1.18.0 en Ubuntu, visto en las cabeceras de respuesta) | Nombre de host interno, IP y puerto: **PENDIENTE DE VALIDACIÓN** | Administrador de sistemas | No se registra aquí — acceso SSH/consola: **PENDIENTE DE VALIDACIÓN** | Administrador del servidor: **PENDIENTE DE VALIDACIÓN** |

Evidencia de producción: cabecera `Server: nginx/1.18.0 (Ubuntu)` en todas las respuestas (verificación del 16/12/2026); `/investigacion/news-api/` responde 404 con cuerpo `{"detail":"Not Found"}` (proxy activo hacia un backend tipo FastAPI, **[Inferido]**). Que el proceso sea `npm start` detrás de nginx es **[Inferido]** de las cabeceras que coinciden con `scripts/server.ts:149-154`; no hay evidencia de gestor de procesos (pm2/systemd).

## 2. Tabla de plataformas y accesos (formato de la misión)

| Plataforma / Sistema | URL o ruta | Tipo de acceso | Rol requerido | Método de autenticación | Custodio |
|---|---|---|---|---|---|
| Portal público (SPA/SSG) | `/investigacion/` y subrutas públicas | Lectura web | Ninguno | Ninguna | No aplica |
| API pública del BFF (lectura) | `/investigacion/api/*` (GET/HEAD) | HTTP JSON, lectura | Ninguno | Ninguna | No aplica |
| Sesión de administración | `/api/admin/session` (POST abre, GET comprueba, DELETE cierra) | HTTP JSON | Administrador general | Cuerpo `{token}` → cookie `cris_admin` (HttpOnly, SameSite=Strict, 8 h) | Ver 3.1 |
| API de administración (escrituras) | `/api/investigators/{id}/photo`, `/api/centers/{id}/(logo\|website\|password\|access)`, `/api/projects/{id}/(photos\|personal)`, `/api/ranking*`, `/api/publications` (PUT/PATCH/DELETE y lecturas admin) | HTTP JSON/WebP | Administrador general; `projects/*` además director de centro | Cookie `cris_admin` o cabecera `X-Admin-Token`; en proyectos, además cabeceras `X-Center-Id` y `X-Center-Password` | Ver 3.1 y 3.2 |
| Portal administrativo de UI (API) | `/api/portal/*` | HTTP JSON | Permisos `portal.view`, `portal.edit`, `portal.publish`, `portal.admin` | Cookie de sesión del IAM de noticias (reenviada al backend) + cabecera `X-CSRF-Token` en escrituras | Ver 3.3 |
| Portal administrativo de UI (pantallas) | `/admin/portal/*` | Web | Los mismos permisos | Login del backend de noticias | Ver 3.3 |
| Panel de noticias | `/admin/noticias/*` | Web | Permisos `news.*` | Login del backend de noticias | Ver 3.4 |
| Proxy de noticias | `/news-api/*` → `CRIS_NEWS_API_URL/api/*` | HTTP | Según el endpoint (público para lectura de noticias y políticas) | Cookie de sesión y CSRF, definidas por el backend | Responsable de noticias (PENDIENTE) |
| Metri-K REST | `CRIS_METRIK_URL` | HTTP JSON (GET; PATCH/DELETE del personal de proyectos) | Ninguno en el código | **Ninguna enviada** | Responsable de Metri-K (PENDIENTE) |
| API de colaboración (ETL) | `CRIS_COLLAB_URL` | HTTP JSON (GET) | Ninguno | Ninguna enviada | Responsable de Metri-K (PENDIENTE) |
| ORCID pública | `CRIS_ORCID_URL` | HTTP JSON (GET) | Ninguno | Ninguna (API pública anónima) | ORCID |
| Vercel Blob | Claves `cris/*` | SDK de Vercel (put, get, list, del) | Token o conexión OIDC del proyecto | `BLOB_READ_WRITE_TOKEN` u OIDC | PENDIENTE |
| GitHub | `origin` | Git (SSH/HTTPS) | Colaborador | Credenciales de cada usuario | PENDIENTE |
| Google Search Console | Archivo `google….html` en la raíz del sitio | Verificación de propiedad | Propietario | Archivo público generado en la compilación | PENDIENTE |
| Servidor de producción | PENDIENTE | SSH/consola | Administrador de sistemas | PENDIENTE | PENDIENTE |

## 3. Mecanismos de autenticación y gestión de credenciales

### 3.1 Token de administración (`CRIS_ADMIN_TOKEN`)

**[Comprobado]** (`scripts/api/admin-auth.ts`, `scripts/api/router.ts`, `scripts/api/routes/admin-session.ts`):

- Sin la variable, **toda ruta de administración responde 503** ("Administración deshabilitada", `scripts/api/router.ts:50-53`; `scripts/api/routes/admin-session.ts:51`). Con ella, una credencial inválida responde 401 (`router.ts:54-57`).
- Credenciales aceptadas: cabecera `X-Admin-Token` (comparación en tiempo constante sobre SHA-256, `admin-auth.ts:5-6,35-39`) o la cookie `cris_admin`.
- Cookie `cris_admin`: valor `vencimiento.firma`, con firma HMAC-SHA256 calculada **con el propio token** (`admin-auth.ts:9-18`); HttpOnly, SameSite=Strict, Path=/, 8 horas (`admin-auth.ts:11,28-32`); `Secure` solo si llega `X-Forwarded-Proto: https` o hay TLS directo (véase [R-34](15_matriz_riesgos.md)); el navegador no guarda el token (`src/infrastructure/http/admin-session.ts`, según hallazgos de exploración). La bandera `Secure` solo se añade si la petición llega con `X-Forwarded-Proto: https` o por TLS directo (`admin-auth.ts:29-31`); el ejemplo de nginx del README no define esa cabecera (`README.md:62-69`), por lo que, si producción lo replica, la cookie saldría sin `Secure` (**[Inferido]**; la configuración real de nginx es **PENDIENTE DE VALIDACIÓN**).
- Es un **secreto único compartido** por todos los administradores; no hay usuarios individuales ni registro de quién hizo cada cambio en estas vistas. Tampoco hay límite de intentos (`rate limiting`) en el inicio de sesión.
- Carga: variables del sistema o archivo `.env` leído por `loadDotEnv` al arrancar; las variables del sistema tienen prioridad sobre `.env` (`scripts/server.ts:61-70,201`). Generación sugerida en `.env.example:96-98` (valor aleatorio largo).

**Rotación del token:** cambiar el valor de `CRIS_ADMIN_TOKEN` en el entorno del servidor (la variable del sistema si existe; si no, el `.env`) y **reiniciar el proceso** (la variable se lee al arrancar, `scripts/server.ts:201-212`). Como la firma de las cookies usa el token, **cambiarlo invalida todas las sesiones abiertas** (`admin-auth.ts:9`). Hay que comunicar el nuevo valor a los administradores por un canal seguro. Periodicidad y responsable: **PENDIENTE DE VALIDACIÓN** (no existe política escrita).

### 3.2 Contraseña por centro

**[Comprobado]** (`scripts/center-password.ts`, `scripts/api/routes/centers.ts:55-76`, `scripts/api/routes/center-access.ts`):

- Protege las fotos y el equipo de los proyectos de cada centro, **además** del token de administración (`center-access.ts:18-33`).
- Se guarda solo `sal:hash` (scrypt, sal de 16 bytes, salida de 64 bytes) y se compara en tiempo constante (`center-password.ts:8-17`). Mínimo 8 caracteres (`center-password.ts:5`).
- La asigna el administrador general en `/admin/centros` (`PUT /api/centers/{id}/password`, requiere el token); `null` la elimina (`centers.ts:55-76`). Solo para centros activos.
- El cliente la envía en la cabecera `X-Center-Password` (codificada con `encodeURIComponent`) en **cada petición**; depende de HTTPS (`src/infrastructure/photos/photo-admin.ts:51-55`, según hallazgos; `center-access.ts:11`). Vive en memoria del componente; no se guarda en el navegador.
- No hay límite de intentos por contraseña (cada intento cuesta una derivación scrypt).

**Rotación:** el administrador general entra a `/admin/centros` y fija una contraseña nueva para el centro (o la elimina). Con almacén en disco el cambio rige de inmediato (`center-access.ts:15` lee el almacén en cada petición); con Vercel Blob puede tardar hasta 30 s por la caché por instancia (`scripts/blob-store.ts:35,120`). Cómo se entrega la contraseña a cada director y quién lo hace: **PENDIENTE DE VALIDACIÓN**.

### 3.3 Portal administrativo (`/admin/portal`)

**[Comprobado]** (`scripts/api/portal-auth.ts:43-100`): el BFF no tiene usuarios propios; reenvía **solo la cabecera Cookie** a `/api/auth/me` y `/api/auth/me/permissions` del backend de noticias (tiempo límite 5 s, sin caché). Sin cookie → 401; en escrituras exige doble envío CSRF (`X-CSRF-Token` igual a la cookie `__Host-csrf` o `csrf_token`) → 403; backend caído → 502; permiso ausente → 403. Permisos: `portal.view` (leer configuración, auditoría, fuentes), `portal.edit` (guardar borrador), `portal.publish` (publicar), `portal.admin` (descartar borrador, rollback) (`scripts/api/routes/ui-config.ts:88,97,118,130,150`). La cookie nunca se registra (`portal-auth.ts:3`). La auditoría guarda solo `{id, nombre}` del usuario. Altas, bajas y roles de usuarios: en el IAM del backend de noticias (**PENDIENTE DE VALIDACIÓN**).

### 3.4 Panel de noticias (`/admin/noticias`)

**[Comprobado]** La interfaz comprueba permisos para mostrar u ocultar opciones (`src/infrastructure/news/news-auth.ts:101-105`; `hasNewsAccess` = algún permiso con prefijo `news.`); **la autorización real la hace el backend**. Códigos de permiso que el frontend referencia (no es el catálogo completo del backend): `news.view`, `news.create`, `news.update`, `news.submit`, `news.review`, `news.approve`, `news.publish`, `news.archive`, `news.curate`, `news.analytics`, `news.manage_categories`, `news.manage_templates`, `users.*`, `roles.*`, `permissions.*`, `audit.view`, `organization.sync`. El catálogo oficial y la asignación de roles: **PENDIENTE DE VALIDACIÓN** (backend externo).

### 3.5 Metri-K y la API de colaboración: ¿requieren autenticación?

- **[Comprobado]** El BFF **no envía ninguna credencial** a Metri-K, a la API de colaboración ni a ORCID: las cabeceras de las llamadas son solo `Accept` (y `Content-Type` en `PATCH`) (`scripts/groups-source.ts:129-133`, `scripts/projects-source.ts:104-110`, `scripts/collaboration-source.ts:43-47`, `scripts/orcid-source.ts:135-138`). El código declara que Metri-K "no autentica estas rutas" (`scripts/projects-source.ts:96`).
- **[Inferido]** Por tanto, Metri-K acepta peticiones anónimas desde el servidor del portal. `ARCHITECTURE.md:64` lo corrobora: Metri-K expone sin autenticación y con CORS abierto datos personales (cédulas, correos, teléfonos y hashes de contraseña). Esa exposición **no se corrige en este portal** y debe cerrarse en origen; es un riesgo de seguridad de Metri-K, no del portal. No se probó directamente contra Metri-K (el 16/12/2026 solo se verificó que la raíz `/back/api/` responde 404).
- Consecuencia operativa: **las escrituras de personal de proyectos (PATCH/DELETE) también van sin credencial**; véase [R-35](15_matriz_riesgos.md); el único control es el del BFF (token + contraseña de centro + pertenencia del proyecto al centro).

### 3.6 Otras credenciales

| Credencial | Mecanismo | Dónde se guarda | Observación |
|---|---|---|---|
| Vercel Blob | Token fijo (`BLOB_READ_WRITE_TOKEN`) o conexión OIDC (`BLOB_STORE_ID` + token temporal que Vercel envía en la cabecera `x-vercel-oidc-token`) | Variables del proyecto en Vercel | `scripts/stores.ts:141-146,206-208`; `scripts/vercel-api.ts:18-23`; `scripts/blob-store.ts:26-32`. Rotación: desde el panel de Vercel (**PENDIENTE DE VALIDACIÓN**) |
| GitHub | SSH o token personal | Máquina de cada desarrollador | Fuera del código |
| Google Search Console | Archivo `google….html` público | Se genera en el build desde `CRIS_GOOGLE_VERIFICATION` (`scripts/prerender.mjs:232-243`) | No es secreto |

## 4. Inventario de variables de entorno (sin valores)

Clasificación: **Pública** = su efecto o valor se incrusta en el JavaScript del navegador o en archivos públicos; **Privada** = solo la lee el servidor o el build; **Secreta** = su valor da acceso y no debe publicarse. Plantilla: `.env.example` (no contiene secretos). `.env` está en `.gitignore:4-5`.

| # | Nombre | Propósito | Clasificación | Defecto | Archivo:línea |
|---|---|---|---|---|---|
| 1 | `HOST` | Interfaz de escucha del servidor | Privada | `0.0.0.0` (`server.ts`); `127.0.0.1` (`public-api.ts`) | `scripts/server.ts:204`; `scripts/public-api.ts:31` |
| 2 | `PORT` | Puerto de escucha | Privada | `8080` (`server.ts`); `8787` (`public-api.ts`) | `scripts/server.ts:205`; `scripts/public-api.ts:31` |
| 3 | `CRIS_STATIC_DIR` | Carpeta del sitio compilado | Privada | `dist` | `scripts/server.ts:215` |
| 4 | `CRIS_BASE_PATH` | Subruta del portal (p. ej. `/investigacion`); se fija al compilar | Privada (su efecto aparece en enlaces públicos) | vacío | `scripts/server.ts:215`; `vite.config.ts:43` |
| 5 | `CRIS_METRIK_URL` | Base de la API de Metri-K | Privada | `https://metrik.unisimon.edu.co/back/api` | `scripts/api/context.ts:28`; `scripts/server.ts:208`; `scripts/vercel-api.ts:9`; `vite.config.ts:11`; `scripts/public-api.ts:31`; `scripts/prerender.mjs:22` |
| 6 | `CRIS_COLLAB_URL` | Base de la API de colaboración (sin `/api` al final) | Privada | `https://metrik.unisimon.edu.co/etl` | `scripts/api/context.ts:30`; `scripts/server.ts:209`; `scripts/vercel-api.ts:10`; `vite.config.ts:12` |
| 7 | `CRIS_ORCID_URL` | Base de la API pública de ORCID | Privada | `https://pub.orcid.org/v3.0` | `scripts/orcid-source.ts:15`; `scripts/server.ts:210`; `scripts/vercel-api.ts:11`; `vite.config.ts:13` |
| 8 | `CRIS_NEWS_API_URL` | Backend de noticias/IAM (proxy `/news-api` y autorización del portal) | Privada | `http://localhost:8005` | `scripts/api/context.ts:32`; `scripts/server.ts:77,211`; `scripts/vercel-api.ts:12`; `vite.config.ts:14,48`; `scripts/vercel-output.mjs:52` |
| 9 | `CRIS_ADMIN_TOKEN` | Token de las vistas admin y secreto de firma de la cookie `cris_admin` | **Secreta** | sin defecto (rutas admin → 503) | `scripts/server.ts:212`; `scripts/vercel-api.ts:13`; `vite.config.ts:15`; `scripts/public-api.ts:31,36` |
| 10 | `CRIS_PHOTOS_DIR` | Carpeta de fotos de investigadores | Privada | `data/photos` | `scripts/stores.ts:24,197` |
| 11 | `CRIS_LOGOS_DIR` | Carpeta de logos de centros | Privada | `data/logos` | `scripts/stores.ts:25,198` |
| 12 | `CRIS_PROJECT_PHOTOS_DIR` | Carpeta de fotos de proyectos | Privada | `data/project-photos` | `scripts/stores.ts:26,199` |
| 13 | `CRIS_CENTER_SITES_FILE` | JSON de páginas oficiales de centros | Privada | `data/center-sites.json` | `scripts/stores.ts:27,200` |
| 14 | `CRIS_CENTER_PASSWORDS_FILE` | JSON con los hashes de contraseña de centro (el **archivo** es secreto) | Privada (apunta a un archivo secreto) | `data/center-passwords.json` | `scripts/stores.ts:28,201` |
| 15 | `CRIS_RANKING_FILE` | JSON del ranking general; los Top 12/60 se derivan de este nombre | Privada | `data/ranking.json` | `scripts/stores.ts:29,165-166,202` |
| 16 | `CRIS_RANKING_HIDDEN_FILE` | JSON de investigadores ocultos | Privada | `data/ranking-hidden.json` | `scripts/stores.ts:30,203` |
| 17 | `CRIS_PUBLICATIONS_FILE` | JSON del ranking de publicaciones. **No figura en `.env.example` ni en la tabla del README** | Privada | `data/publications.json` | `scripts/stores.ts:31,204` |
| 18 | `CRIS_UI_CONFIG_FILE` | Documento de configuración de UI | Privada | `data/ui-config.json` | `scripts/stores.ts:32,205` |
| 19 | `BLOB_READ_WRITE_TOKEN` | Token fijo de Vercel Blob (activa el modo Blob) | **Secreta** | sin defecto | `scripts/stores.ts:206`; `scripts/server.ts:222` |
| 20 | `BLOB_STORE_ID` | Id del store de Blob (conexión OIDC; activa el modo Blob) | Privada | sin defecto | `scripts/stores.ts:207`; `scripts/server.ts:222` |
| 21 | `{PREFIJO}_READ_WRITE_TOKEN` y `{PREFIJO}_STORE_ID` | Variantes con otro prefijo que Vercel permite al conectar el store (se reconocen por su valor) | Secreta / Privada | sin defecto | `scripts/stores.ts:188-193,206-207` |
| 22 | `CRIS_BLOB_ACCESS` | Tipo del store de Blob (`private` o `public`) | Privada | `private` | `scripts/stores.ts:145,208` |
| 23 | `VERCEL_OIDC_TOKEN` | Token temporal de Vercel durante el build; lo lee el SDK de Blob, no el código del proyecto | **Secreta** | inyectada por Vercel | `scripts/blob-store.ts:10-11` (comentario) |
| 24 | `CRIS_GOOGLE_VERIFICATION` | Nombre(s) del archivo de verificación de Google Search Console (se publica en la raíz del sitio) | Pública (el resultado es un archivo público) | vacío | `scripts/prerender.mjs:234` |
| 25 | `VITE_SITE_URL` | URL pública del sitio (canonical, Open Graph, sitemap, robots); se fija al compilar | **Pública** (incrustada en el cliente) | `http://localhost:5173` | `src/shared/seo.ts:1`; `scripts/prerender.mjs:23` |
| 26 | `VITE_API_BASE_URL` | Dónde está la API vista desde el navegador | **Pública** | misma base del sitio | `src/entry-client.tsx:33` |
| 27 | `VERCEL` | Indica ejecución en Vercel (activa salida `.vercel/output` y modo "sin almacén" sin Blob) | Privada (plataforma) | — | `scripts/prerender.mjs:33`; `scripts/vercel-output.mjs:8` |
| 28 | `UPDATE_GOLDEN` | Regenera la instantánea de pruebas | Privada (solo pruebas) | — | `scripts/public-api.characterization.test.ts:17` |
| 29 | `NODE_OPTIONS` | Se vacía en una prueba de importaciones | Privada (solo pruebas) | — | `scripts/node-imports.test.ts:11` |

Notas: los archivos con prefijo `VITE_` y los cargados con prefijos `CRIS_`/`BLOB_` en `vite.config.ts` nunca llegan al navegador salvo `VITE_*` (`vite.config.ts:40-41`; `.env.example:4-6`). `scripts/public-api.ts` (servidor independiente) **no** pasa `CRIS_COLLAB_URL`, `CRIS_ORCID_URL` ni `CRIS_NEWS_API_URL` (`scripts/public-api.ts:34-38`, según hallazgos de exploración). Además de las variables, el servidor lee la cabecera `x-vercel-oidc-token` (`scripts/vercel-api.ts:20`).

## 5. Directorio de contactos

Solo se registra lo documentado en el repositorio. No se incluyen correos personales ni nombres de personas.

| Entidad / Proveedor | Nombre del Contacto Técnico | Canal de Contacto | Plataforma que Soporta |
|---|---|---|---|
| Vicerrectoría de Investigación (Universidad Simón Bolívar) | **PENDIENTE DE VALIDACIÓN** | Buzón institucional genérico definido en `src/shared/contact.ts:1` (constante `CONTACT_EMAIL`; la dirección no se reproduce aquí) | Portal público (contacto mostrado a los usuarios) |
| Metri-K (sistema institucional) | **PENDIENTE DE VALIDACIÓN** | Sitio `https://metrik.unisimon.edu.co`; canal técnico: **PENDIENTE DE VALIDACIÓN** | API de datos maestros y API de colaboración |
| Módulo de noticias / IAM (FastAPI) | **PENDIENTE DE VALIDACIÓN** | Portal `https://metrik.unisimon.edu.co/noticias` (`src/shared/contact.ts:10`); canal técnico: **PENDIENTE DE VALIDACIÓN** | `/noticias`, `/privacidad`, `/admin/noticias`, autorización de `/admin/portal` |
| Administrador del servidor de producción | **PENDIENTE DE VALIDACIÓN** | **PENDIENTE DE VALIDACIÓN** | Servidor nginx / proceso Node |
| Vercel | **PENDIENTE DE VALIDACIÓN** (cuenta del proyecto) | Panel del proveedor | Hosting alterno y Blob (si se usan) |
| GitHub (repositorio) | **PENDIENTE DE VALIDACIÓN** | `https://github.com/JuanArenas2002/CRIS-USB` | Código fuente |
| ORCID | No aplica (servicio público) | `https://orcid.org` | Integración de perfiles |
| Google Search Console | **PENDIENTE DE VALIDACIÓN** | Propietario de la propiedad: **PENDIENTE DE VALIDACIÓN** | Indexación SEO |

## 6. Observaciones de seguridad sobre accesos

| # | Hallazgo | Evidencia |
|---|---|---|
| 1 | Token de administración único y compartido; sin límite de intentos ni usuarios individuales en las cinco vistas con token | `scripts/api/admin-auth.ts`; `scripts/api/routes/admin-session.ts` |
| 2 | Contraseña de centro en cabecera en cada petición (depende de HTTPS) y sin límite de intentos | `scripts/api/routes/center-access.ts:11` |
| 3 | La API no define cabeceras de seguridad ni CORS; los estáticos sí definen `nosniff`, `Referrer-Policy` y `X-Frame-Options`, sin CSP ni HSTS | `scripts/api/http.ts:76-97`; `scripts/server.ts:149-154` |
| 4 | Los errores no se registran en logs (502 genérico) | `scripts/api/router.ts:99-103` |
| 5 | El proxy de noticias reenvía todas las cabeceras y no tiene tiempo límite | `scripts/server.ts:76-103` |
| 6 | Correo del centro y del director publicados en la API pública (declarado intencional en el commit b913907) | `scripts/centers-source.ts:46-51` |
| 7 | Metri-K sin autenticación en origen (riesgo del sistema externo) | `ARCHITECTURE.md:64` |

## 7. Pendientes de validación (capítulo VII)

| Dato | Qué falta | Quién podría confirmarlo |
|---|---|---|
| Custodio del `CRIS_ADMIN_TOKEN`, periodicidad de rotación y canal de entrega | No hay política escrita | Responsable del servicio |
| Acceso SSH/consola, host, IP, puerto y gestor de procesos del servidor de producción | No verificable desde el repositorio | Administrador de sistemas |
| Configuración real de nginx (cabecera `X-Forwarded-Proto`, véase R-34; proxy de `/news-api`, TLS) | No verificable | Administrador de sistemas |
| Autenticación real de Metri-K y de su API de colaboración; contacto técnico | Solo se observó que el BFF no envía credenciales | Responsable de Metri-K |
| Administración de usuarios, roles y catálogo de permisos del IAM de noticias | Backend externo | Responsable del módulo de noticias |
| Uso real de Vercel y Vercel Blob en producción; titular de la cuenta | Sin evidencia de uso | Responsable del despliegue |
| Titularidad del repositorio GitHub y política de acceso | Solo se conoce el remoto | Responsable del proyecto |
| Propietario de la propiedad de Google Search Console | No visible | Responsable de SEO / comunicaciones |
| Contactos técnicos de todos los proveedores | No documentados en el repositorio | Dirección del proyecto |
