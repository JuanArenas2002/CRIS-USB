# Inventario Técnico y Documental — Unisimón Research (CRIS-UNISIMON)

Fecha de levantamiento: 16/12/2026 · Rama: proyectos (b913907)

## 1. Ficha del inventario

| Campo | Valor |
|---|---|
| Proyecto | Unisimón Research — Portal de investigación de la Universidad Simón Bolívar (Colombia); paquete `cris-unisimon` v0.1.0 |
| Repositorio | `https://github.com/JuanArenas2002/CRIS-USB.git` (remoto `origin`); carpeta local `CRIS-UNISIMON` |
| URL de producción | `https://metrik.unisimon.edu.co/investigacion/` (verificada el 16/12/2026: responde 200) |
| Rama / commit | `proyectos` · `b913907` (14/12/2026). Rama principal: `main` |
| Fecha de levantamiento | 16/12/2026 |
| Alcance | **Solo este repositorio.** Metri-K (fuente de datos maestros) y el backend de noticias/IAM son sistemas externos: aquí solo se documenta cómo el portal los consume |
| Responsable formal, cargo y área | PENDIENTE DE VALIDACIÓN (git solo registra variantes de un mismo autor, que es evidencia y no designación) |

## 2. Cómo leer el inventario

- **[Comprobado]**: visto directamente en el código, la configuración, la ejecución de comandos de solo lectura o la producción pública.
- **[Inferido]**: deducción técnica razonada; el texto explica por qué.
- **PENDIENTE DE VALIDACIÓN**: no se pudo verificar desde el repositorio; el texto indica qué falta y quién podría confirmarlo.
- Las evidencias se citan como `ruta:línea` relativa a la raíz del repositorio, con enlace `../../ruta` cuando conviene.
- **Ninguna credencial se registra**: no hay tokens, contraseñas, hashes, cédulas ni correos personales; solo la ubicación y el mecanismo de cada secreto.
- Las cifras de datos publicados (centros, grupos, investigadores) son de un instante (16/12/2026) y cambian con Metri-K.

## 3. Tabla de contenido

### Capítulos institucionales I–VIII

| Cap. | Archivo | Contenido |
|---|---|---|
| I | [01_informacion_general.md](01_informacion_general.md) | Información general: identificación del proyecto, responsables, entorno y datos del servidor |
| II | [02_productos_y_servicios.md](02_productos_y_servicios.md) | Productos y servicios PS-01 a PS-10 con sus parámetros |
| III | [03_componentes_operativos.md](03_componentes_operativos.md) | Procesos y componentes operativos, con diagramas de flujo y de secuencia |
| IV | [04_infraestructura_tecnologica.md](04_infraestructura_tecnologica.md) | Recursos, herramientas, runtime Node y topología de infraestructura |
| V | [05_bases_de_datos.md](05_bases_de_datos.md) | Fuentes y almacenes de datos (sin motor propio), diccionario de 56 entidades y modelos MER |
| VI | [06_estructura_documental.md](06_estructura_documental.md) | Recursos de información, estructura del repositorio y documentación existente |
| VII | [07_accesos_e_integraciones.md](07_accesos_e_integraciones.md) | Accesos, mecanismos de credenciales, APIs, integraciones y contactos |
| VIII | [08_elementos_tecnicos_complementarios.md](08_elementos_tecnicos_complementarios.md) | Deuda técnica, código sin uso, seguridad y otros elementos relevantes |

### Anexos A–H

| Anexo | Archivo | Contenido |
|---|---|---|
| A | [09_catalogo_endpoints.md](09_catalogo_endpoints.md) | Catálogo de endpoints: 66 internos y 28 externos |
| B | [10_inventario_modulos.md](10_inventario_modulos.md) | Inventario de 105 módulos (M-01 a M-105) |
| C | [11_arquitectura_general.md](11_arquitectura_general.md) | Arquitectura real, componentes, integraciones y despliegue |
| D | [12_dependencias.md](12_dependencias.md) | 39 dependencias directas, versiones y requisito de Node |
| E | [13_instalacion_y_despliegue.md](13_instalacion_y_despliegue.md) | Instalación, puesta en marcha, modalidades de despliegue y solución de problemas |
| F | [14_pruebas_y_calidad.md](14_pruebas_y_calidad.md) | Ejecución real de pruebas, typecheck y lint, y brechas |
| G | [15_matriz_riesgos.md](15_matriz_riesgos.md) | Matriz de 36 riesgos (R-01 a R-36) y mapa de calor |
| H | [16_continuidad_operativa.md](16_continuidad_operativa.md) | Continuidad: respaldos, recuperación, traspaso y lista de verificación |

## 4. Diagramas (`diagrams/*.mmd`)

El mismo código Mermaid está embebido en el capítulo indicado; se verificó que cada bloque es idéntico a su archivo `.mmd`.

| Diagrama | Archivo | Se embebe en |
|---|---|---|
| Arquitectura general | [diagrams/arquitectura_general.mmd](diagrams/arquitectura_general.mmd) | [11](11_arquitectura_general.md) |
| Componentes | [diagrams/componentes.mmd](diagrams/componentes.mmd) | [11](11_arquitectura_general.md) |
| Despliegue | [diagrams/despliegue.mmd](diagrams/despliegue.mmd) | [11](11_arquitectura_general.md) |
| Integraciones | [diagrams/integraciones.mmd](diagrams/integraciones.mmd) | [11](11_arquitectura_general.md) |
| MER de dominio | [diagrams/mer_dominio.mmd](diagrams/mer_dominio.mmd) | [05](05_bases_de_datos.md) |
| MER de almacenes | [diagrams/mer_almacenes.mmd](diagrams/mer_almacenes.mmd) | [05](05_bases_de_datos.md) |
| MER de configuración de UI | [diagrams/mer_ui_config.mmd](diagrams/mer_ui_config.mmd) | [05](05_bases_de_datos.md) |
| Secuencia: API pública (P2) | [diagrams/secuencia_p2_api_publica.mmd](diagrams/secuencia_p2_api_publica.mmd) | [03](03_componentes_operativos.md) |
| Flujo: build y prerender (P3) | [diagrams/flujo_p3_build_prerender.mmd](diagrams/flujo_p3_build_prerender.mmd) | [03](03_componentes_operativos.md) |
| Flujo: ranking desde Excel (P5) | [diagrams/flujo_p5_ranking_excel.mmd](diagrams/flujo_p5_ranking_excel.mmd) | [03](03_componentes_operativos.md) |
| Secuencia: portal de UI (P7) | [diagrams/secuencia_p7_portal_ui.mmd](diagrams/secuencia_p7_portal_ui.mmd) | [03](03_componentes_operativos.md) |
| Secuencia: equipo de proyecto (P11) | [diagrams/secuencia_p11_equipo_proyecto.mmd](diagrams/secuencia_p11_equipo_proyecto.mmd) | [03](03_componentes_operativos.md) |

## 5. Cifras clave

| Cifra | Valor | Detalle |
|---|---|---|
| Pruebas (ejecución del 16/12/2026) | 61 archivos, 496 casos, todos pasan (tras la corrección del 16/12/2026, pendiente de commit y despliegue; la ejecución inicial del mismo día tuvo 3 fallos, véase 14) | `npx vitest run --pool=vmThreads --maxWorkers=2`; `tsc -b` y `eslint .` sin errores. Ver [14](14_pruebas_y_calidad.md) |
| Endpoints internos | 66 (método × ruta) en 48 definiciones de ruta | Públicos 26; sesión admin 3; administración 30 endpoints en 14 definiciones; portal 7. Ver [09](09_catalogo_endpoints.md) |
| Endpoints externos consumidos | 28 | [09](09_catalogo_endpoints.md), sección 9 |
| Módulos | 105 | [10](10_inventario_modulos.md) |
| Riesgos | 36 | [15](15_matriz_riesgos.md) |
| Fuentes y almacenes de datos | 4 externas + 11 almacenes propios + 1 archivo huérfano | [05](05_bases_de_datos.md) |
| Entidades del diccionario | 56 | [05](05_bases_de_datos.md) |
| Dependencias directas | 39 (18 de ejecución y 21 de desarrollo) | [12](12_dependencias.md) |
| Node recomendado | Node 24 LTS >= 24.15 (o 26+) | Mínimo por `engines`: 22.22.2 (serie 22), 24.15 (serie 24) o 26+; el README dice "24+". Versión en producción: PENDIENTE DE VALIDACIÓN. Ver [12](12_dependencias.md) |
| Producción (16/12/2026) | 8 centros, 47 grupos, 61 investigadores publicados | `/api/centers`, `/api/groups`, `/api/investigators` |
| Sitemap | 114 URLs | Portada, investigadores, grupos, centros, proyectos, productos y relacionamiento |
| Servidor web | nginx/1.18.0 (Ubuntu) | Cabecera `Server`; el proceso Node detrás del proxy es [Inferido] |

## 6. Indicador de cobertura documental por capítulo

**Criterio.** Para cada archivo se compara la cantidad de afirmaciones respaldadas con evidencia (citas `ruta:línea` y marcas **[Comprobado]**) frente a los campos marcados PENDIENTE DE VALIDACIÓN, y se ajusta tras leer el capítulo (las tablas completas de módulos, dependencias o endpoints cuentan como evidencia aunque lleven pocas marcas). El porcentaje es aproximado (±10 puntos). Alta: 85 % o más; Media: 65 % a 84 %; Baja: menos de 65 %.

| Capítulo | Cobertura (Alta/Media/Baja con %) | Qué se verificó | Qué quedó pendiente |
|---|---|---|---|
| I. Información general | Media (70 %) | Nombre, repositorio, rama, commit, pila tecnológica, versiones del lockfile, datos de producción públicos | Responsable, cargo, área, líder, contactos, host, IP, versión de Node en producción |
| II. Productos y servicios | Alta (88 %) | Los 10 productos y servicios con rutas, parámetros, entradas y salidas con cita de código | Usuarios y volúmenes reales, niveles de servicio, responsables por producto |
| III. Componentes operativos | Alta (95 %) | Flujos, secuencias y pasos de build, API, carga de Excel, portal de UI y equipo de proyecto | Procedimientos y horarios reales de operación, quién los ejecuta |
| IV. Infraestructura | Alta (85 %) | Requisito de Node, herramientas, estructura, variables de entorno, topología deducida | Host, IP, sistema operativo y ruta en disco del servidor, gestor de procesos, nginx real, uso de Vercel |
| V. Bases de datos | Alta (95 %) | Ausencia de motor propio, 4 fuentes externas, 11 almacenes, 56 entidades, MER | Motor y esquema de Metri-K y del backend de noticias, ubicación y respaldo de `data/` en producción |
| VI. Estructura documental | Media (73 %) | Árbol del repositorio y documentos existentes con líneas y fechas | Responsable y vigencia formal de cada documento, repositorios documentales fuera del repo |
| VII. Accesos e integraciones | Media (78 %) | Mecanismos de autenticación, ubicación de secretos (sin valores), integraciones y llamadas externas | Titulares de cuentas (GitHub, Search Console), contactos técnicos, configuración real de nginx, responsables de Metri-K y del backend de noticias |
| VIII. Elementos complementarios | Alta (92 %) | Deuda técnica, código sin uso, seguridad y discrepancias documentales con evidencia | Decisiones sobre limpieza y su priorización |
| A. Endpoints | Alta (97 %) | 66 endpoints internos y 28 externos con archivo y línea | Contratos de Metri-K y del backend de noticias en su origen |
| B. Módulos | Alta (95 %) | 105 módulos con ubicación, dependencias y estado | Responsable de mantenimiento por módulo |
| C. Arquitectura | Alta (85 %) | Diagramas contrastados con el código | Topología real de producción (proxy, procesos, red) |
| D. Dependencias | Alta (88 %) | 39 dependencias con versión declarada, resuelta, licencia y `engines` | Node en producción, soporte de `.ts` nativo en la serie 22 |
| E. Instalación y despliegue | Alta (87 %) | Pasos, variables, tres modalidades de despliegue, errores comunes | Procedimiento real aplicado en producción, que el repositorio no contiene |
| F. Pruebas y calidad | Alta (93 %) | Ejecución real (496 casos, todos pasan tras la corrección del 16/12/2026), `tsc` y `eslint`, inventario de archivos de prueba | Medición de cobertura de código; commit y despliegue de las correcciones |
| G. Riesgos | Alta (85 %) | 36 riesgos con evidencia en el código | Historial de incidentes y probabilidades validadas con la operación |
| H. Continuidad operativa | Baja (50 %) | Elementos reproducibles desde el repositorio (reinstalación, variables, almacenes) | RTO/RPO, respaldos, responsables, canales de contacto, plan de recuperación aprobado |

## 7. Principales pendientes de validación

1. **Responsable, cargo y área** del proyecto y del servicio, y segundo responsable (R-30).
2. **Servidor de producción**: host interno, IP, ruta en disco, sistema operativo, gestor de procesos (pm2, systemd u otro) y versión de Node en producción.
3. **nginx real**: configuración de proxy, `X-Forwarded-Proto` (R-34), límites, timeouts y TLS.
4. **`data/` en producción**: ubicación real, política y prueba de respaldos (R-15).
5. **Metri-K**: motor, esquema, versión, responsable y control de acceso a sus escrituras (R-11, R-35).
6. **Backend de noticias/IAM**: motor de base de datos, responsable y monitoreo (R-23).
7. **Uso real de Vercel**: si está activo o es solo una modalidad documentada.
8. **Contactos técnicos** y canal de soporte.
9. **Titulares** de la cuenta de GitHub y de Google Search Console.
10. **Autorización institucional** para publicar los correos del centro y del director (R-10).
11. Soporte de `scripts/server.ts` (`.ts` nativo e `import.meta.main`) en la serie 22 de Node.

## 8. Documento de plantilla diligenciado

- [Inventario_Caracterizacion_Unisimon_Research.docx](Inventario_Caracterizacion_Unisimon_Research.docx): plantilla institucional diligenciada con el contenido de este inventario.

## 9. Documentación previa del repositorio

- [README.md](../../README.md): requisitos, variables, scripts y modalidades de despliegue.
- [ARCHITECTURE.md](../../ARCHITECTURE.md): capas y estructura (parcialmente desactualizado; ver [06](06_estructura_documental.md)).
- [docs/PORTAL_ADMIN.md](../PORTAL_ADMIN.md): portal administrativo de configuración de UI (al día).
- [FINAL_AUDIT_REPORT.md](../../FINAL_AUDIT_REPORT.md): cierre técnico de una refactorización; **desactualizado** (instantánea del 24/11/2026), usar solo como referencia histórica.
