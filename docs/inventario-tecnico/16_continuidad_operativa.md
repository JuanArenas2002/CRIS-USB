# Anexo H. Continuidad operativa

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

[← Índice](00_indice_general.md)

Procedimientos que mantienen el portal operando, con quién debería hacerlos y qué documentación existe. La columna "Responsable identificado" dice **PENDIENTE DE VALIDACIÓN** salvo que el repositorio dé evidencia: en git solo constan autores de commits (variantes de un mismo nombre), lo cual no equivale a un responsable formal de operación. Procedimientos técnicos de instalación en [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md); riesgos en [15_matriz_riesgos.md](15_matriz_riesgos.md); elementos complementarios en [08_elementos_tecnicos_complementarios.md](08_elementos_tecnicos_complementarios.md).

Convenciones: Criticidad Alta/Media/Baja según el efecto sobre el servicio público. "Frecuencia" es la recomendada, salvo que se indique lo contrario ([Inferido]; no hay calendario en el repositorio). En los pasos no se escribe ningún valor secreto.

## 1. Matriz de procedimientos

| Procedimiento | Criticidad | Frecuencia | Pasos resumidos | Dependencias | Responsable identificado | Documentación disponible |
|---|---|---|---|---|---|---|
| P-01 Reiniciar el servicio | Alta | Tras cambios de configuración o caídas | 1) Confirmar `dist/` presente. 2) Reiniciar el proceso (`npm start`) con el gestor que corresponda. 3) Revisar el log de arranque (URL, origen de datos, aviso de token). 4) Validar `/api/groups` y la portada (13 §8) | Acceso al servidor; gestor de procesos (no evidenciado); caché en memoria se pierde y se recalienta en 10 min | PENDIENTE DE VALIDACIÓN | `README.md:59-61`; [13](13_instalacion_y_despliegue.md) |
| P-02 Actualizar / desplegar una versión | Alta | Por versión | 1) Respaldar `data/`. 2) `git pull`. 3) `npm ci`. 4) `npm run build` (idealmente en carpeta aparte). 5) Sustituir `dist/` si el build termina bien y reiniciar. 6) Validar | Git; Node; Metri-K en línea durante el build | PENDIENTE DE VALIDACIÓN | `README.md:61`; [13](13_instalacion_y_despliegue.md) §7 |
| P-03 Reconstruir el sitio para refrescar SEO (HTML, sitemap) | Media | Recomendada diaria (README); **no automatizada**; frecuencia real PENDIENTE DE VALIDACIÓN | Igual que P-02 pasos 4-6 sin `git pull`; confirmar que `sitemap.xml` usa el dominio público y que el recuento de URLs es coherente | Metri-K; `VITE_SITE_URL`, `CRIS_BASE_PATH` | PENDIENTE DE VALIDACIÓN | `README.md:45`; [08](08_elementos_tecnicos_complementarios.md) §3 |
| P-04 Rotar el token de administración | Alta | Ante sospecha de filtración, salida de una persona o periódica (p. ej. semestral, [Inferido]) | 1) Generar un token largo aleatorio. 2) Actualizarlo en `.env` o en el gestor de secretos. 3) Reiniciar el proceso (invalida las sesiones: la cookie se firma con el token). 4) Comunicarlo por canal seguro a quien administra. 5) Iniciar sesión en `/admin/*` para probar | Acceso al servidor; el mismo token se usa en todas las vistas por token | PENDIENTE DE VALIDACIÓN | `.env.example` (sección admin); `scripts/api/admin-auth.ts:12-25` |
| P-05 Asignar o cambiar la contraseña de un centro | Media | Al crear un centro o a solicitud | 1) Entrar a `/admin/centros` con el token. 2) Elegir el centro, asignar contraseña (mínimo 8 caracteres; la opción de quitarla envía `null` y la elimina). 3) Entregarla al responsable del centro por canal seguro. Se guarda como hash en `data/center-passwords.json` | Token admin; almacenamiento `data/` con respaldo | PENDIENTE DE VALIDACIÓN | `README.md:96`; `scripts/api/routes/centers.ts:55-76` |
| P-06 Cargar el ranking (general, Top 12, Top 60) | Media | Por convocatoria o actualización del ranking | 1) Preparar el Excel (hoja `Ranking_Completo`, columnas `cc`, `nombrecompleto`, `puestogeneral`, `puestocentro`, `centrounificado`, `indiceproductividad`). 2) En `/admin/ranking`, subir el general, el Top 12 o el Top 60. 3) Revisar el resumen (publicados, no encontrados, inactivos, inválidos). 4) Ocultar/activar filas si procede. 5) Comprobar el directorio | Token admin; Metri-K (cruce por documento); archivo con cédulas: no guardarlo en el repositorio (`*.xlsx` está ignorado) | PENDIENTE DE VALIDACIÓN | `README.md:96`; `src/infrastructure/ranking/ranking-admin.ts:9,38-45` |
| P-07 Cargar el ranking de publicaciones Scopus | Media | Por actualización del ranking | 1) Excel con hoja `Ranking` (obligatorias `eid`, `titulo`, `puntaje`). 2) En `/admin/produccion`, subir (hasta 10 000 filas / 16 MB). 3) Revisar publicadas, inválidas y sin vincular. 4) Comprobar `/productos` | Token admin; Metri-K (cruce por EID) | PENDIENTE DE VALIDACIÓN | `README.md:96`; `src/infrastructure/publications/publication-admin.ts:9,27` |
| P-08 Subir fotos de investigadores, logos de centros y fotos de proyectos | Baja | Bajo demanda | Fotos: `/admin/fotos` (se convierten a WebP cuadrado). Logos y web oficial: `/admin/centros`. Proyectos: `/admin/proyectos/fotos` (token + centro + contraseña del centro; hasta 12 fotos de galería). Aparecen al instante | Token admin; contraseña de centro para proyectos; carpetas de `data/` | PENDIENTE DE VALIDACIÓN | `README.md:96`; `src/infrastructure/photos/photo-admin.ts` |
| P-09 Publicar o revertir la configuración de UI | Media | Bajo demanda | 1) Entrar a `/admin/portal` con una cuenta del backend de noticias con permisos `portal.*`. 2) Editar el borrador (`portal.edit`). 3) Publicar (`portal.publish`). 4) Revertir: descartar borrador o `rollback` a una versión previa (`portal.admin`). 5) Tener presente que `data/ui-config.json` está versionado (hacer commit consciente) | Backend de noticias/IAM; permisos `portal.*` registrados | PENDIENTE DE VALIDACIÓN | [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md); `scripts/api/routes/ui-config.ts:84-162` |
| P-10 Respaldar y restaurar `data/` | Alta | Respaldo diario o tras cada carga importante (recomendado); frecuencia real PENDIENTE DE VALIDACIÓN | Respaldo: copiar `data/` completo (fotos, logos, `project-photos`, JSON de ranking, publicaciones, sitios, contraseñas, `ui-config.json`) a un destino externo con acceso restringido. Restauración: detener el servicio, restaurar archivos con los permisos del usuario del servicio, iniciar y validar. **No guardar desde el admin antes de restaurar** si un JSON se dañó (los guardados parten de cero, R-01) | Espacio externo; usuario del servicio | PENDIENTE DE VALIDACIÓN | `README.md:60`; [13](13_instalacion_y_despliegue.md) §5 |
| P-11 Diagnosticar una caída de Metri-K | Alta | Ante síntomas (502, datos viejos) | 1) Con una cuenta con `portal.view`, abrir el panel de fuentes o `GET /api/portal/sources` (último error y contadores por fuente). 2) Probar `GET /api/groups` y `/api/centers` del portal. 3) Probar desde el servidor la URL de `CRIS_METRIK_URL`. 4) Si Metri-K está caído, el portal sirve datos en caché 10 min y luego "stale"; un build en ese momento falla (R-02). 5) Escalar al equipo de Metri-K | Acceso al portal admin; red del servidor hacia Metri-K | PENDIENTE DE VALIDACIÓN (portal); equipo de Metri-K: PENDIENTE DE VALIDACIÓN | `scripts/api/cache.ts:17-38`; `scripts/api/routes/ui-config.ts:191-198` |
| P-12 Diagnosticar una caída del backend de noticias/IAM | Media | Ante síntomas | 1) Comprobar `GET <base>/news-api/` (404 JSON de FastAPI = vivo; 502 de Node = no responde). 2) Revisar `CRIS_NEWS_API_URL` del servidor. 3) Verificar el servicio del backend en su servidor. 4) El sitio público de investigación sigue funcionando; sin el backend no hay noticias, privacidad ni portal admin | Servidor del backend de noticias (fuera del repositorio) | PENDIENTE DE VALIDACIÓN | `scripts/server.ts:76-103`; `scripts/api/portal-auth.ts:66-91` |
| P-13 Renovar la verificación de Google Search Console | Baja | Cuando Google lo pida | 1) Obtener el nombre del archivo HTML que da Google (`googleXXXXXXXX.html`). 2) Definir `CRIS_GOOGLE_VERIFICATION` (varios, separados por coma). 3) Reconstruir (P-03). 4) Confirmar que el archivo se sirve en la raíz del sitio y verificar en Search Console. 5) Enviar `sitemap.xml` | Cuenta de Search Console (titular: PENDIENTE DE VALIDACIÓN) | PENDIENTE DE VALIDACIÓN | `.env.example`; `scripts/prerender.mjs:232-243` |
| P-14 Alta de usuario del portal (IAM, externo) | Media | Bajo demanda | 1) Crear el usuario y asignar rol en el panel de usuarios y roles (`/admin/noticias`, módulo IAM del backend de noticias). 2) Asignar permisos `portal.view`, `portal.edit`, `portal.publish` o `portal.admin` según corresponda. 3) El usuario inicia sesión en `/admin/portal`. Este repositorio no gestiona usuarios | Backend de noticias/IAM; permisos `portal.*` ya registrados | PENDIENTE DE VALIDACIÓN | [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md); `src/presentation/pages/news-admin/` |

## 2. Conocimiento crítico no documentado o no verificable desde el repositorio

Lo siguiente solo lo puede confirmar quien opera hoy el servicio:

1. Ubicación en disco de la aplicación y de `data/` en producción; usuario del sistema que ejecuta el proceso y permisos.
2. Cómo se mantiene vivo el proceso (pm2, systemd, otro) y cómo se reinicia tras un arranque del servidor.
3. Configuración real de nginx (subruta `/investigacion`, proxy a Node, límites, certificados y su renovación, logs).
4. Versión de Node de producción y calendario de actualización.
5. Valor y custodia del token de administración y de las contraseñas de centro entregadas; quién las conoce.
6. Si existe una reconstrucción periódica (cron u otro) y desde dónde se lanza.
7. Política y destino de los respaldos de `data/` y si se probó alguna restauración.
8. Dónde corre el backend de noticias/IAM, quién lo opera y su base de datos; cómo se registraron los permisos `portal.*`.
9. Acuerdos con el equipo de Metri-K (disponibilidad, cambios de API, acceso a la API sin autenticación de origen).
10. Titular de la cuenta de Google Search Console, del dominio y del repositorio privado en GitHub.
11. Procedencia y vigencia de los Excel de ranking y de publicaciones (quién los genera, cuándo).
12. Si hay despliegue activo en Vercel (existe un ejemplo `cris-usb.vercel.app` en `.env.example`).
13. Autorización institucional para publicar el correo del centro y del director.
14. Razón de decisiones de diseño que solo figuran como comentarios `ponytail:` y en `docs/PORTAL_ADMIN.md` (ADRs).

## 3. Checklist de traspaso a otro desarrollador

- [ ] Acceso de lectura/escritura al repositorio remoto (rama `proyectos` y `main`) y definir cuál es la rama de despliegue.
- [ ] Leer [README.md](../../README.md), [ARCHITECTURE.md](../../ARCHITECTURE.md), [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md) y este inventario (00 a 16), anotando las discrepancias de 08 §14.4.
- [ ] Entorno local: Node 24 LTS, `npm ci`, `.env` propio (sin reutilizar secretos de producción), `npm run dev`.
- [ ] Ejecutar `npx tsc -b`, `npx eslint .` y `npx vitest run --pool=vmThreads --maxWorkers=2`; el resultado esperado tras la corrección del 16/12/2026 es 496/496 (14 §2.2); si algo falla, comparar con las 3 fallas históricas de 14 §2.1.
- [ ] Recibir el acceso al servidor de producción (usuario, ruta de la aplicación, gestor de procesos, nginx, logs).
- [ ] Recibir los secretos por canal seguro: token de administración, credenciales del backend de noticias y de Vercel Blob si aplican; documentar dónde se guardan (nunca en el repositorio).
- [ ] Verificar que existe respaldo de `data/` y realizar una restauración de prueba en otro lugar.
- [ ] Realizar un despliegue de prueba completo (P-02) con acompañamiento y confirmar el procedimiento de reversa (versión anterior de `dist/`).
- [ ] Confirmar quién opera Metri-K y el backend de noticias/IAM y cómo contactarlos.
- [ ] Obtener acceso a Google Search Console y al dominio.
- [ ] Practicar P-04 (rotación de token) y P-06/P-07 (cargas de Excel) con datos de prueba.
- [ ] Revisar la matriz de riesgos (15) y acordar las 5 prioridades.
- [ ] Registrar al nuevo responsable en la columna "Responsable identificado" de este anexo y fecha del traspaso.
