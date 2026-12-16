# Anexo E. Instalación, puesta en marcha y despliegue

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Guía operativa derivada del código y de `README.md`. No se ejecutó ninguna instalación, build ni despliegue durante el levantamiento. Para el detalle de variables véase [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md); para la infraestructura, [04_infraestructura_tecnologica.md](04_infraestructura_tecnologica.md); para endpoints, [09_catalogo_endpoints.md](09_catalogo_endpoints.md). Documentación existente que se resume y no se duplica: [README.md](../../README.md), [ARCHITECTURE.md](../../ARCHITECTURE.md), [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md).

## 1. Requisitos previos

| Requisito | Valor | Evidencia / etiqueta |
|---|---|---|
| Node.js | **Recomendado: Node 24 LTS >= 24.15 (o 26+)**. `README.md:7` dice "Node 24+" (insuficiente para pruebas en 24.0 a 24.14). | `README.md:7,49` |
| | Piso técnico por dependencias: `react-router` 8.4.0 exige Node ≥22.22.0; `vitest` 5.0.4 exige `^22.12 \|\| ^24 \|\| >=26`; `jsdom` 30.1.2 exige `^22.22.2 \|\| ^24.15.0 \|\| >=26`; `@vercel/blob` 2.8.2 exige ≥20. Por tanto, el mínimo que satisface todos los `engines` es **22.22.2 en la serie 22, 24.15 en la serie 24, o 26+**. | `package-lock.json` (campos `engines`), **[Comprobado]** |
| | `scripts/server.ts:201` usa `import.meta.main` y `npm start` ejecuta TypeScript directamente (`node scripts/server.ts`): requiere una versión con ese soporte nativo y sin `--experimental-*`; su soporte en la serie 22 está PENDIENTE DE VALIDACIÓN. | **[Inferido]** de las notas de versión de Node; no se probó en la serie 22 |
| | Discrepancia: `scripts/vercel-output.mjs:36-37` fija el runtime `nodejs22.x` para la función de Vercel, mientras `README.md:73` indica "Node 24" para Vercel. | **[Comprobado]**; véase R-24 en [15_matriz_riesgos.md](15_matriz_riesgos.md) |
| | Versión usada en el servidor de producción: PENDIENTE DE VALIDACIÓN (quien administra el servidor). | — |
| | Versión usada en este levantamiento (máquina local): Node v26.12.1, npm 11.20.0. | Ejecución del 16/12/2026 |
| npm | Gestor oficial: el repositorio documenta `npm ci`. También versiona `pnpm-lock.yaml`, pero `node_modules` se instaló con npm; no mezclar. `package.json` no declara `engines` ni `packageManager`. | `README.md:53`, `package-lock.json`, hallazgo 03 |
| git | Para clonar y actualizar. Remoto: `origin` (repositorio privado de GitHub `JuanArenas2002/CRIS-USB`; credenciales de acceso: PENDIENTE DE VALIDACIÓN). | `README.md:52` |
| Red | Salida HTTPS desde el servidor hacia Metri-K (`https://metrik.unisimon.edu.co/back/api` y `…/etl`) **también durante el build**; hacia `https://pub.orcid.org/v3.0` en ejecución; hacia el backend de noticias (`CRIS_NEWS_API_URL`). | `scripts/api/context.ts:28,30,32`, `scripts/prerender.mjs:22` |
| Disco | Carpeta `data/` persistente y con respaldo (véase 5). `publications.json` pesa unos 4,8 MB en el entorno de desarrollo (hallazgo 01). | `scripts/stores.ts:24-32` |
| Proxy inverso | nginx (producción: cabecera `Server: nginx/1.18.0 (Ubuntu)`) con certificado TLS. | Producción verificada 16/12/2026 |

## 2. Configuración

```bash
cp .env.example .env     # Linux/macOS
```
```powershell
Copy-Item .env.example .env   # Windows PowerShell
```

`.env` está en `.gitignore`. `scripts/server.ts` lo lee al arrancar (`loadDotEnv`, `scripts/server.ts:61-70,202`) y las variables del sistema tienen prioridad. **Nunca** poner secretos en variables `VITE_*` (terminan en el JavaScript del navegador). En este documento no se reproduce ningún valor.

### 2.1 Variables mínimas por escenario

| Escenario | Variables obligatorias | Variables habituales | Notas |
|---|---|---|---|
| Desarrollo local (`npm run dev`) | Ninguna (hay valores por defecto) | `CRIS_ADMIN_TOKEN` para probar `/admin`; `CRIS_NEWS_API_URL` si se levanta el backend de noticias | Sirve en `http://localhost:5173`; la API va embebida en Vite (`vite.config.ts`) |
| A. Servidor propio detrás de nginx (producción [Inferido]) | `VITE_SITE_URL` y `CRIS_BASE_PATH` **al compilar**; `CRIS_ADMIN_TOKEN` al arrancar | `HOST=127.0.0.1`, `PORT`, `CRIS_NEWS_API_URL`, `CRIS_GOOGLE_VERIFICATION`, rutas `CRIS_*_DIR`/`*_FILE` | `VITE_SITE_URL` y `CRIS_BASE_PATH` se fijan en el build: si cambian, hay que recompilar |
| B. Vercel | `VITE_SITE_URL`, `CRIS_ADMIN_TOKEN`, Vercel Blob conectado (`BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID`) | `CRIS_METRIK_URL`, `CRIS_NEWS_API_URL` (se fija en el build, `scripts/vercel-output.mjs:52,59`) | Sin Blob, las escrituras fallan con `NO_BLOB` (`scripts/stores.ts:84-124`) |
| C. nginx sirve `dist/` + API aparte | Al compilar: `VITE_SITE_URL`; API: `CRIS_ADMIN_TOKEN` | `HOST`, `PORT` | La API independiente ignora `CRIS_COLLAB_URL`, `CRIS_ORCID_URL` y `CRIS_NEWS_API_URL` (`scripts/public-api.ts:34-38`) |

Observaciones **[Comprobado]**: `.env.example` no incluye `CRIS_PUBLICATIONS_FILE` (que sí lee `scripts/stores.ts:204`); `README.md` omite en su tabla `CRIS_ORCID_URL`, `CRIS_COLLAB_URL`, `CRIS_NEWS_API_URL`, `CRIS_UI_CONFIG_FILE` y `CRIS_LOGOS_DIR`.

## 3. Instalación de dependencias

```bash
git clone <URL-del-repositorio> && cd <carpeta>   # README.md:51-53 usa la carpeta del clon
npm ci
```

`npm ci` instala exactamente lo de `package-lock.json` (396 paquetes, lockfile v3). `README.md:73` usa `npm install` para Vercel; para producción conviene `npm ci`. Sin dependencias nativas ni pasos de compilación de módulos [Inferido]: la lista de `package.json` es de paquetes de JavaScript.

## 4. Variables de entorno

Catálogo completo (nombre, origen, defecto, secreto sí/no) en [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md). Resumen de los puntos que más importan al operar:

- Se fijan **al compilar**: `VITE_SITE_URL`, `CRIS_BASE_PATH`, `VITE_API_BASE_URL`, `CRIS_GOOGLE_VERIFICATION`, `CRIS_METRIK_URL` (prerender) y, en Vercel, `CRIS_NEWS_API_URL`.
- Se leen **al arrancar** el servidor: `HOST`, `PORT`, `CRIS_STATIC_DIR`, `CRIS_ADMIN_TOKEN`, `CRIS_METRIK_URL`, `CRIS_COLLAB_URL`, `CRIS_ORCID_URL`, `CRIS_NEWS_API_URL` y las rutas de datos (`scripts/server.ts:204-215`, `scripts/stores.ts:197-208`).
- Secretos: `CRIS_ADMIN_TOKEN`, `BLOB_READ_WRITE_TOKEN`. Se guardan en `.env` (no versionado) o en el gestor de secretos de la plataforma. Gestión de secretos del servidor de producción: PENDIENTE DE VALIDACIÓN.

## 5. Preparación de base de datos

**No aplica**: el proyecto no tiene motor de base de datos propio, migraciones ni semillas (véase [05_bases_de_datos.md](05_bases_de_datos.md)). Los datos maestros se leen de Metri-K. Lo que sí hay que preparar es la persistencia en archivos:

```bash
mkdir -p data/photos data/logos data/project-photos
chmod 750 data   # que solo lea el usuario del servicio: data/ contiene hashes de contraseñas y datos operativos
```

- Si se usan rutas distintas, definir `CRIS_PHOTOS_DIR`, `CRIS_LOGOS_DIR`, `CRIS_PROJECT_PHOTOS_DIR`, `CRIS_RANKING_FILE`, `CRIS_RANKING_HIDDEN_FILE`, `CRIS_PUBLICATIONS_FILE`, `CRIS_CENTER_SITES_FILE`, `CRIS_CENTER_PASSWORDS_FILE`, `CRIS_UI_CONFIG_FILE`. Los directorios se crean al primer guardado (`scripts/stores.ts:52`, `scripts/ods-store.ts:132`, `scripts/photo-store.ts:91`, **[Comprobado]**); crearlos de antemano con los permisos correctos evita errores.
- Todo `data/` salvo `data/ui-config.json` está fuera de git (`.gitignore`: `data/*`). **Debe estar en la política de respaldos** del servidor (no hay respaldo automático en el repositorio). Véase [16_continuidad_operativa.md](16_continuidad_operativa.md).
- En un servidor nuevo sin `data/`, el portal arranca: sin fotos, sin ranking (el directorio queda vacío o reducido, porque el ranking decide quién aparece) y sin publicaciones hasta volver a cargar los Excel desde `/admin/ranking` y `/admin/produccion`.

## 6. Comandos disponibles

Solo existen los siguientes (`package.json`, scripts; `README.md`).

| Comando | Qué hace | Escribe en disco / red |
|---|---|---|
| `npm run dev` | Vite en `http://localhost:5173` con la API embebida | Lee Metri-K |
| `npm run build` | `tsc -b && vite build && vite build --ssr … && node scripts/prerender.mjs && node scripts/vercel-output.mjs` | Escribe `dist/`, `dist-ssr/`; llama a Metri-K; `vercel-output.mjs` solo actúa con `VERCEL` o `--force` |
| `npm run build:spa` | `tsc -b && vite build` (sin prerender) | Escribe `dist/` |
| `npm start` | `node scripts/server.ts`: páginas + API en `HOST:PORT` (defecto `0.0.0.0:8080`) | Escribe en `data/` al usar `/admin` |
| `npm run preview` | Vista previa de `dist/` con la API (`http://localhost:4173`, `README.md:35`) | — |
| `node scripts/public-api.ts` | Solo la API (defecto `127.0.0.1:8787`), modalidad C | — |
| `npm run icons` | Descarga la fuente de iconos a `public/fonts/material-symbols.woff2` | Red a Google Fonts |
| `npm run typecheck` / `npm run lint` | `tsc -b` / `eslint .` | — |
| `npm test` | `vitest run`; usar mejor `npx vitest run --pool=vmThreads --maxWorkers=2` | — |
| `npm run format` | Prettier con `--write` (modifica archivos) | Modifica el código |

No existen Dockerfile, `docker-compose`, Makefile ni scripts de migración **[Comprobado]** (búsqueda en la raíz).

## 7. Despliegue

### A. Servidor propio detrás de nginx (modalidad usada en producción)

**[Inferido]**: la producción (`https://metrik.unisimon.edu.co/investigacion/`) responde con `Server: nginx/1.18.0 (Ubuntu)`, HTML con `Cache-Control: no-cache`, `Content-Encoding: br`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `X-Frame-Options: SAMEORIGIN`, que coincide con `scripts/server.ts:149-154`; los JSON de `/api/*` llevan `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60` (`scripts/api/http.ts:82-87`) y `/investigacion/news-api/` devuelve el 404 típico de FastAPI. Es consistente con un proceso Node (`npm start`) tras nginx y `CRIS_BASE_PATH=/investigacion`. No hay evidencia en el repositorio de pm2, systemd, ubicación en disco ni usuario del servicio: PENDIENTE DE VALIDACIÓN (administrador del servidor).

```bash
# 1. Obtener el código
git clone <URL-del-repositorio> /ruta/de/la/aplicacion && cd /ruta/de/la/aplicacion
npm ci

# 2. Configurar (VITE_SITE_URL y CRIS_BASE_PATH se usan al compilar)
cp .env.example .env
#   Editar: VITE_SITE_URL=https://metrik.unisimon.edu.co   (sin "/" final; en producción, ¿incluye la subruta? ver nota)
#           CRIS_BASE_PATH=/investigacion
#           CRIS_ADMIN_TOKEN=<secreto largo>      HOST=127.0.0.1   PORT=8080
#           CRIS_NEWS_API_URL=<URL interna del backend de noticias>

# 3. Compilar (requiere Metri-K en línea)
npm run build

# 4. Arrancar
npm start       # → http://127.0.0.1:8080
```

Nota sobre `VITE_SITE_URL`: el `robots.txt` de producción apunta a `https://metrik.unisimon.edu.co/investigacion/sitemap.xml`; la forma exacta con que se compiló (con o sin subruta) debe confirmarla quien compila: PENDIENTE DE VALIDACIÓN (véase `src/shared/seo.ts` y `.env.example`).

Gestor de procesos (el repositorio solo lo sugiere, `README.md:59`):

```bash
npx pm2 start npm --name cris -- start     # ejemplo del README; no hay evidencia de que producción lo use
```

nginx. El servidor Node acepta las peticiones **con o sin** el prefijo de la subruta (`scripts/server.ts:179-184`), de modo que sirve tanto `proxy_pass` con prefijo como sin él. Ejemplo ilustrativo (no es la configuración real de producción, que no está en el repositorio):

```nginx
location /investigacion/ {
  proxy_pass http://127.0.0.1:8080;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;   # la cookie de admin se marca Secure con x-forwarded-proto=https (ver R-34 en 15_matriz_riesgos.md)
}
```

Importante: el proxy `/news-api/*` lo hace el propio Node (`scripts/server.ts:76-103`), así que nginx solo necesita enviar todo al puerto de Node. Ese proxy no tiene timeout y reenvía todas las cabeceras (véase 15, R-07).

**Actualización de versión** (`README.md:61`):

```bash
git pull
npm ci
npm run build      # si Metri-K no responde, el build falla (ver sección 9)
# reiniciar el proceso (pm2 restart cris / systemctl restart <servicio>: nombre real PENDIENTE DE VALIDACIÓN)
```

Aviso **[Inferido]**: `vite build` vacía `dist/` antes de generar (comportamiento por defecto de Vite; `vite.config.ts` no define `emptyOutDir`), y el prerender corre después. Si el prerender falla por Metri-K, `dist/` queda con la SPA sin páginas prerenderizadas. Conviene compilar en una carpeta aparte y sustituir `dist/` solo si el build termina bien (cambio de proceso, no de código). Véase R-02.

### B. Vercel

Según `README.md:71-75`: Build Command `npm run build`, Output Directory `dist`, Install Command `npm install`, Node 24 (el código fija `nodejs22.x`, sección 1; se recomienda Node 24 LTS >= 24.15). El build, al detectar `VERCEL`, genera `.vercel/output` con la API como función (`scripts/vercel-output.mjs`, `maxDuration 60`, `:36-46`). Fotos, logos y ranking van en Vercel Blob (crear un store privado y conectarlo). Variables: `VITE_SITE_URL`, `CRIS_METRIK_URL`, `CRIS_ADMIN_TOKEN` (secreto). Tras cambiar variables, **Redeploy**. Estado: no hay evidencia de despliegue activo en Vercel (producción es nginx); `cris-usb.vercel.app` figura como ejemplo en `.env.example` (PENDIENTE DE VALIDACIÓN si existe). Límites de Vercel: cuerpos de 4,5 MB frente a 16 MB de publicaciones (R-25).

### C. nginx sirve `dist/` y la API va aparte

```bash
HOST=127.0.0.1 PORT=8787 node scripts/public-api.ts      # Linux/macOS
```
```powershell
$env:HOST='127.0.0.1'; $env:PORT='8787'; node scripts/public-api.ts   # PowerShell
```

nginx: raíz de `dist/`, `location /api/ { proxy_pass http://127.0.0.1:8787; }`, `location /admin/ { try_files /index.html =404; }` (ejemplo en `README.md:81-93`). Limitaciones **[Comprobado]**: esta modalidad no pasa `CRIS_COLLAB_URL`, `CRIS_ORCID_URL` ni `CRIS_NEWS_API_URL` (`scripts/public-api.ts:34-38`), no aplica la subruta ni precomprime, y no incluye el proxy `/news-api`: noticias, relacionamiento con URL propia y portal administrativo requieren configuración adicional.

## 8. Validaciones iniciales tras el arranque

```bash
BASE=http://127.0.0.1:8080          # sin subruta si CRIS_BASE_PATH vacío; con ella: .../investigacion
curl -sS -o /dev/null -w "%{http_code}\n" "$BASE/investigacion/"                 # 200
curl -sS "$BASE/investigacion/api/groups" | head -c 300                          # JSON de grupos
curl -sS -I "$BASE/investigacion/api/investigators?size=1" | grep -i cache-control
curl -sS "$BASE/investigacion/robots.txt"       # Allow /, Disallow /api/ y /admin/, línea Sitemap
curl -sS "$BASE/investigacion/sitemap.xml" | head -c 400   # URLs con el dominio público, no localhost
curl -sS -o /dev/null -w "%{http_code}\n" "$BASE/investigacion/api/ranking"      # 401 (con token: 200; sin CRIS_ADMIN_TOKEN: 503)
```
```powershell
Invoke-WebRequest "http://127.0.0.1:8080/investigacion/api/groups" -UseBasicParsing | Select-Object StatusCode
```

- Log de arranque esperado (`scripts/server.ts:219-224`): `CRIS Unisimón en http://localhost:8080`, `Datos: …`, `Fotos: …` y, si falta el token, `Aviso: sin CRIS_ADMIN_TOKEN, /admin no puede guardar.`
- En producción (verificado el 16/12/2026): `/investigacion/` 200; `/investigacion/api/groups`, `/centers`, `/investigators` 200 JSON; `robots.txt` con `Sitemap`; `/investigacion/news-api/` 404 FastAPI.
- Salud de fuentes tras iniciar sesión en el portal: `GET /api/portal/sources` (requiere permiso `portal.view`).

## 9. Solución de problemas frecuentes

| Síntoma | Causa (evidencia) | Qué hacer |
|---|---|---|
| `npm run build` falla con error de red/HTTP en el prerender | Metri-K no responde o devuelve error: el prerender consulta sin caché ni reintentos y sin `try` (`scripts/prerender.mjs:38-100`; `getData` 20 s, `scripts/groups-source.ts:129-138`) | Reintentar cuando Metri-K responda; compilar en carpeta aparte (véase A) |
| Sitemap y canónicas apuntan a `localhost:5173` | `VITE_SITE_URL` no definida al compilar; el defecto es `http://localhost:5173` (`scripts/prerender.mjs:23`) | Definir `VITE_SITE_URL` y recompilar |
| `/admin/*` responde 503 | Falta `CRIS_ADMIN_TOKEN` (`scripts/api/router.ts:51`, `scripts/api/routes/admin-session.ts:51`) | Definir el token y reiniciar; el log de arranque ya lo avisa |
| Tras cambiar el token, el admin pide volver a entrar | La cookie de sesión se firma con el propio token (`scripts/api/admin-auth.ts:12-25`) | Es esperado; iniciar sesión de nuevo |
| En Vercel, guardar fotos/ranking falla con `NO_BLOB` | Sin Blob conectado, el almacén queda "sin configurar" (`scripts/stores.ts:84-124`) | Conectar un store de Vercel Blob y redeploy |
| Todo se ve vacío tras una caída de Metri-K | La caché de 10 min sirve "stale" mientras puede; sin dato previo, 502 `Servicio de datos no disponible` (`scripts/api/router.ts:101-102`) sin log | Revisar `GET /api/portal/sources` (último error por fuente) y la disponibilidad de Metri-K |
| `npm start` falla con `No existe …/index.html: ejecuta primero "npm run build"` | `dist/` ausente (`scripts/server.ts:137-138`) | Compilar primero o apuntar `CRIS_STATIC_DIR` |
| `npm start` falla al interpretar `.ts` o `import.meta.main` | Node demasiado antiguo | Usar Node 24 LTS |
| Vitest falla al azar o se cuelga | Sin `--pool=vmThreads --maxWorkers=2` (nota del equipo, `docs/PORTAL_ADMIN.md` §12) | Usar los flags (véase [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md)) |
| `node scripts/public-api.ts` no muestra relacionamiento, ORCID o noticias distintos de los valores por defecto | La modalidad independiente ignora `CRIS_COLLAB_URL`, `CRIS_ORCID_URL`, `CRIS_NEWS_API_URL` (`scripts/public-api.ts:34-38`) | Usar `npm start` o añadir esos parámetros (cambio de código) |
| El HTML estático muestra un bloque oculto desde el portal hasta hidratar | El prerender no aplica la configuración de UI (`src/presentation/hooks/use-ui-config.ts:14`, `src/entry-server.tsx`) | Es una limitación conocida (R-12) |
| Google no valida el sitio | `CRIS_GOOGLE_VERIFICATION` no coincide con `^google[0-9a-f]{8,}\.html$` o no se recompiló (`scripts/prerender.mjs:232-243`) | Corregir la variable y volver a ejecutar `npm run build` |
| Subida de Excel de publicaciones rechazada | Límite de 16 MB (`scripts/api/http.ts:9`); en Vercel el límite de la plataforma es menor | Dividir el archivo o usar servidor propio |
| Un archivo de `data/*.json` se corrompe y los datos "desaparecen" | La lectura de JSON inválido devuelve `{}` y el siguiente guardado sobrescribe (`scripts/ods-store.ts:124-130`) | Restaurar el respaldo **antes** de volver a guardar desde el admin |
