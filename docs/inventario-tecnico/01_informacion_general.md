# Capítulo I. Información general del servidor / responsable

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

> Convenciones: **[Comprobado]** = visto en código, configuración, historial git o en producción (solo lectura); **[Inferido]** = deducción técnica razonada; **PENDIENTE DE VALIDACIÓN** = no verificable desde el repositorio. Las rutas `ruta:línea` son relativas a la raíz del repositorio.

## 1. Tabla "Campo de la plantilla → valor" (Capítulo I)

| Campo de la plantilla | Valor | Estado |
|---|---|---|
| Nombre del integrante | PENDIENTE DE VALIDACIÓN. Evidencia de autoría (no equivale a responsable formal): el historial git registra los autores "Juan Arenas", "JuanArenas2002" y "Juan Manuel Arenas" (`git log --all`: 67, 13 y 7 commits respectivamente) | PENDIENTE DE VALIDACIÓN |
| Cargo / Rol | PENDIENTE DE VALIDACIÓN. No existe en el repositorio ningún documento que lo asigne | PENDIENTE DE VALIDACIÓN |
| Área / Dependencia | PENDIENTE DE VALIDACIÓN. El portal pertenece a la Universidad Simón Bolívar (Colombia) y se publica en un dominio institucional, pero el área responsable no está documentada | PENDIENTE DE VALIDACIÓN |
| Líder / Supervisor | PENDIENTE DE VALIDACIÓN. No hay evidencia en el repositorio | PENDIENTE DE VALIDACIÓN |
| Fecha | 16/12/2026 (fecha de levantamiento de este inventario) | [Comprobado] (dato del levantamiento) |

## 2. Identificación del proyecto

| Aspecto | Valor | Evidencia |
|---|---|---|
| Nombre en `package.json` | `cris-unisimon`, versión `0.1.0`, `private: true`, `type: module` | [`package.json:2-5`](../../package.json) **[Comprobado]** |
| Nombre visible | "Unisimón Research — Portal de investigación" (Universidad Simón Bolívar). El título publicado en producción es "Investigación en la Universidad Simón Bolívar \| Unisimón Research" | Producción 16/12/2026 **[Comprobado]** |
| Repositorio local | `C:\Users\juan.arenas1\Desktop\CRIS-UNISIMON` (el nombre de la carpeta difiere del nombre del paquete solo en mayúsculas) | Entorno del levantamiento **[Comprobado]** |
| Repositorio remoto | `origin` = `https://github.com/JuanArenas2002/CRIS-USB.git` (fetch y push). Ramas remotas: `main`, `proyectos`, `feat/i18n`, `feat/productos` | `git remote -v`, `git branch -a` **[Comprobado]** |
| Rama de trabajo / principal | `proyectos` (HEAD `b913907`, 14/12/2026) / `main` | `git log` **[Comprobado]** |
| URL de producción | `https://metrik.unisimon.edu.co/investigacion/` (responde 200) | Producción **[Comprobado]** |
| Documentos propios existentes | [README.md](../../README.md), [ARCHITECTURE.md](../../ARCHITECTURE.md), [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md), [FINAL_AUDIT_REPORT.md](../../FINAL_AUDIT_REPORT.md) (este último desactualizado: refleja el commit `f80fc63`) | Ver [06_estructura_documental.md](06_estructura_documental.md) |

## 3. Descripción

Unisimón Research es el portal público de investigación de la Universidad Simón Bolívar. Muestra investigadores, grupos, centros, proyectos, productos (publicaciones Scopus ordenadas por un ranking propio) y un mapa de relacionamiento internacional. Se compone de:

1. Una aplicación de página única (SPA) React con generación estática (SSG): el build produce HTML con contenido real por página y el navegador lo hidrata y lo refresca (`src/entry-client.tsx:44-54`, `scripts/prerender.mjs:103-110`). **[Comprobado]**
2. Un BFF (backend for frontend) en Node sin framework HTTP: `scripts/server.ts` sirve los estáticos y delega `/api/*` en `scripts/api/router.ts` (`scripts/server.ts:186-187`, `scripts/api/router.ts:76-92`). **[Comprobado]**
3. Una zona administrativa oculta (token de administración o sesión IAM del módulo de noticias) para subir fotos, logos, rankings, publicaciones y editar la configuración de la interfaz (ver [02_productos_y_servicios.md](02_productos_y_servicios.md)).

El proyecto **no tiene base de datos propia**: los datos maestros vienen de la API REST de Metri-K y lo escrito localmente se guarda en archivos JSON/WebP (`data/`) o en Vercel Blob (`scripts/stores.ts:126-186`). Detalle en [05_bases_de_datos.md](05_bases_de_datos.md).

## 4. Responsable técnico, cargo, área y líder

| Dato | Valor |
|---|---|
| Responsable técnico | PENDIENTE DE VALIDACIÓN (confirmar con la dirección del área que opera el portal) |
| Cargo | PENDIENTE DE VALIDACIÓN |
| Área / dependencia | PENDIENTE DE VALIDACIÓN |
| Líder / supervisor | PENDIENTE DE VALIDACIÓN |
| Operador del servidor de producción (nginx) | PENDIENTE DE VALIDACIÓN. Se observa nginx/1.18.0 (Ubuntu) en las respuestas, pero no quién lo administra |
| Evidencia de autoría | Los commits están firmados por "Juan Arenas", "JuanArenas2002" y "Juan Manuel Arenas"; el conteo es de `git log --all --format=%an`. Esto acredita autoría de código, **no** designación como responsable **[Comprobado]** |

## 5. Lenguajes principales

| Lenguaje | Uso | Evidencia |
|---|---|---|
| TypeScript 6.0.3 | Aplicación (`src/`), BFF (`scripts/*.ts`) y pruebas; modo `strict` y `noUncheckedIndexedAccess` | `package.json` (typescript `^6.0.3`), `tsconfig.json`, `package-lock.json` **[Comprobado]** |
| JavaScript (ESM) | Scripts de build: `scripts/prerender.mjs`, `scripts/vercel-output.mjs`, `scripts/fetch-icons.mjs` | `package.json:8,15` **[Comprobado]** |
| HTML / CSS | `index.html` (plantilla de Vite) y Tailwind CSS 4 | `index.html:17,20` **[Comprobado]** |
| HTML (maquetas legacy) | `plantilla*.html`, `platillaproyecto.html`, `proyectogeneral.html`: maquetas no importadas por el código | Estado **Sin uso** **[Comprobado]** (ver [10_inventario_modulos.md](10_inventario_modulos.md)) |

## 6. Tecnologías y frameworks (versiones resueltas)

Las versiones son las fijadas en `package-lock.json` (lockfile v3). El archivo `package.json` solo declara rangos y **no** define `engines` ni `packageManager` (versión de Node exigida: no declarada formalmente). **[Comprobado]**

| Capa | Tecnología | Versión | Notas |
|---|---|---|---|
| UI | React / React DOM | 19.3.1 | |
| Enrutamiento | react-router | 8.4.0 | Exige Node >= 22.22.0 |
| Datos en cliente | @tanstack/react-query | 5.104.2 | staleTime y gcTime de 10 min (`src/app/App.tsx:92-93`) |
| Validación | zod | 4.6.7 | Solo en el cliente (`src/infrastructure`) |
| i18n | i18next 26.5.2, react-i18next 17.1.0, i18next-browser-languagedetector 8.2.1 | | Idiomas es, en, pt (`src/i18n/index.ts:9-16`) |
| Editor de texto | @tiptap/* | 3.33.1 | Panel de noticias |
| Mapa | d3-geo 3.1.1, topojson-client 3.1.0, world-atlas 2.0.2, country-flag-icons 1.6.20 | | Relacionamiento |
| Almacenamiento | @vercel/blob | 2.8.2 | Solo cuando hay token de Blob |
| Build | vite 8.3.4, @vitejs/plugin-react 6.1.2, tailwindcss y @tailwindcss/vite 4.3.3 | | |
| Calidad | eslint 10.12.0, typescript-eslint 8.71.2, prettier 3.9.10 | | |
| Pruebas | vitest 5.0.4, jsdom 30.1.2, @testing-library/react 16.3.3 | | jsdom exige Node ^22.22.2 \|\| ^24.15.0 \|\| >=26 |
| Servidor | Node.js (sin framework HTTP: módulos `node:http`) | README pide "24+" (`README.md:7`), insuficiente para las pruebas en 24.0 a 24.14; el mínimo que satisface los `engines` de las dependencias es 22.22.2 (serie 22), 24.15 (serie 24) o 26+; recomendado: Node 24 LTS >= 24.15 (o 26+) [Inferido]. En Vercel la función se compila para `nodejs22.x` (`scripts/vercel-output.mjs:36`) | La versión de Node **en producción** es PENDIENTE DE VALIDACIÓN; ver [04](04_infraestructura_tecnologica.md) (A.3) y [12](12_dependencias.md) |
| Proxy inverso | nginx 1.18.0 (Ubuntu) | | Cabecera `Server` observada en producción **[Comprobado]**; su configuración es PENDIENTE DE VALIDACIÓN |

Gestor de paquetes: se versionan `package-lock.json` y `pnpm-lock.yaml` (v9.0). `node_modules` fue instalado con npm y la documentación usa npm; **[Inferido]** npm es el gestor real y los archivos pnpm son residuales. Ver [12_dependencias.md](12_dependencias.md).

## 7. Fecha de levantamiento y estado general

| Aspecto | Valor | Evidencia |
|---|---|---|
| Fecha de levantamiento | 16/12/2026 | Dato del encargo |
| Estado | **En producción**: `https://metrik.unisimon.edu.co/investigacion/` responde 200; la API y el proxy de noticias responden | Producción 16/12/2026 **[Comprobado]** |
| Rama / HEAD | `proyectos` / `b913907` ("Ficha del centro con correo del centro y del director", 14/12/2026) | `git log` **[Comprobado]** |
| Rama que corresponde al despliegue en producción | PENDIENTE DE VALIDACIÓN (el repositorio no indica con qué rama se construyó lo publicado) | |
| Historial | 68 commits en la rama actual, del 19/10/2026 (`28809b8`) al 14/12/2026 (`b913907`); 18 días distintos con commits; 16 commits en los 30 días previos al levantamiento y 4 en los 14 previos. Sin etiquetas (tags) | `git log` **[Comprobado]** |
| Hitos | `58bc072` servidor propio; `a39089e` despliegue Vercel con BFF; `f093a0d` subruta `CRIS_BASE_PATH`; `5caada0` relacionamiento vía ETL de Metri-K; `b038c9c` portal administrativo (09/12/2026); `8522e2a` cabecera configurable | `git log` **[Comprobado]** |
| CI/CD | No existe: sin `.github`, `vercel.json` ni `Dockerfile` | Exploración del repo **[Comprobado]** |
| Pruebas | 61 archivos de prueba, 496 casos ejecutados el 16/12/2026 con `npx vitest run --pool=vmThreads --maxWorkers=2`: todos pasan (tras la corrección del 16/12/2026, pendiente de commit y despliegue). Cobertura no configurada | Ver [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md) |

### 7.1. Datos de producción observados (solo lectura, 16/12/2026)

Son cifras de un instante y cambian con Metri-K. **[Comprobado]** en el navegador:

- `/api/centers`: 8 centros; `/api/groups`: 47 grupos; `/api/investigators`: 61 investigadores publicados (12 por página).
- Sitemap: 114 URLs (portada, listados y fichas de investigadores, grupos, centros y proyectos, productos y relacionamiento).
- Cabeceras del HTML: `Cache-Control: no-cache`, `Content-Encoding: br`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`; coinciden con `scripts/server.ts:148-154`.
- Cabeceras de la API: `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60`; coinciden con `scripts/api/http.ts:82-87`.
- `/investigacion/news-api/` responde 404 con cuerpo `{"detail":"Not Found"}`, propio de un backend FastAPI: el proxy al backend de noticias está activo.
- **[Inferido]** nginx hace proxy a un proceso Node lanzado con `npm start` (`scripts/server.ts`) y `CRIS_BASE_PATH=/investigacion` (modalidad A del [README](../../README.md)). Motivo: las cabeceras del HTML coinciden con las que fija `sendFile` y la respuesta usa Brotli, que el servidor propio precomprime. No hay evidencia de gestor de procesos (pm2/systemd): PENDIENTE DE VALIDACIÓN.

## 8. Propósito y alcance funcional

### 8.1. Dentro del alcance de este repositorio

| Alcance | Descripción | Producto (ver Cap. II) |
|---|---|---|
| Portal público | Inicio, investigadores, grupos, centros, proyectos, productos, relacionamiento (prerenderizados); noticias y privacidad (solo navegador) | PS-01 |
| BFF / API pública `/api` | Proyección a campos públicos de los datos de Metri-K, caché y respuestas JSON | PS-02 |
| Build y prerender | Genera HTML, sitemap, robots y llms.txt; salida para Vercel | PS-03 |
| Administración con token | Fotos de investigadores, logos, páginas web y contraseñas de centros, fotos y equipo de proyectos | PS-04 |
| Cargas desde Excel | Ranking de investigadores y ranking de publicaciones Scopus | PS-05, PS-06 |
| Portal administrativo de UI | Edición, publicación, historial y auditoría de la configuración de la interfaz | PS-07 |
| Integraciones | Proxy hacia noticias/IAM, API de colaboración, ORCID | PS-08, PS-09, PS-10 |

### 8.2. Fuera del alcance (sistemas externos)

| Sistema externo | Relación | Evidencia |
|---|---|---|
| **Metri-K** (`https://metrik.unisimon.edu.co/back/api`) | Fuente única de datos maestros (grupos, centros, investigadores, proyectos). Su motor, esquema, versión y operación no están en este repositorio. El BFF también **escribe** en Metri-K el equipo de un proyecto | `scripts/api/context.ts:28`, `scripts/projects-source.ts:119-130` **[Comprobado]**; operación: PENDIENTE DE VALIDACIÓN |
| **API de colaboración / ETL de Metri-K** (`https://metrik.unisimon.edu.co/etl`) | Alimenta el mapa de relacionamiento | `scripts/api/context.ts:30` **[Comprobado]** |
| **Backend de noticias e IAM** (FastAPI, "modulo_noticias") | Noticias, políticas de privacidad, usuarios, roles y permisos; autoriza el portal de configuración. Por defecto `http://localhost:8005` (`CRIS_NEWS_API_URL`) | `scripts/api/context.ts:32`, `scripts/server.ts:77` **[Comprobado]**; su base de datos y despliegue: PENDIENTE DE VALIDACIÓN |
| **ORCID** (`https://pub.orcid.org/v3.0`) | Búsqueda y perfiles públicos | `scripts/orcid-source.ts:15` **[Comprobado]** |
| **Vercel / Vercel Blob** | Despliegue alternativo y almacenamiento; no se observa en producción | `scripts/vercel-output.mjs`, `scripts/blob-store.ts` **[Comprobado]** (uso real: PENDIENTE DE VALIDACIÓN) |
| nginx, DNS, TLS, servidor físico o virtual | Infraestructura de publicación | PENDIENTE DE VALIDACIÓN; ver [04_infraestructura_tecnologica.md](04_infraestructura_tecnologica.md) |

### 8.3. Fuera del alcance funcional (no implementado)

- No hay base de datos relacional propia, ORM ni migraciones (`package.json` no contiene clientes de BD).
- No hay registro (log) de errores ni de peticiones, ni limitación de tasa (`scripts/api/router.ts:101-102`; solo se imprime el arranque en `scripts/server.ts:219-224`). Ver [15_matriz_riesgos.md](15_matriz_riesgos.md).
- No hay integración continua ni respaldos automatizados de `data/`.

## 9. Referencias cruzadas

[02_productos_y_servicios.md](02_productos_y_servicios.md) · [03_componentes_operativos.md](03_componentes_operativos.md) · [04_infraestructura_tecnologica.md](04_infraestructura_tecnologica.md) · [11_arquitectura_general.md](11_arquitectura_general.md) · [15_matriz_riesgos.md](15_matriz_riesgos.md)
