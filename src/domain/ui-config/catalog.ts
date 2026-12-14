// Inventario de trazabilidad del portal como datos tipados: fuente → endpoint → propiedad → componente → vista.
// Puro (sin React ni Node): lo comparten el BFF y el frontend. Solo imports relativos con extensión.
// La prueba src/infrastructure/ui-config/catalog.test.ts exige que cada propiedad exista en el esquema Zod real.
import { CATALOG_OPTIONS } from './options.ts';
import type { ComponentOptions } from './ui-config.ts';

export type SourceKind = 'metrik' | 'collab' | 'orcid' | 'news' | 'store';
export interface Source {
  id: string;
  name: string;
  kind: SourceKind;
  description: string;
  env: string;
  cache: string;
}

/** `client` = 'ruta/archivo.ts › símbolo' del cliente frontend que lo consume, o '' si nadie lo consume. */
export interface Endpoint {
  id: string;
  method: 'GET';
  path: string;
  sources: string[];
  description: string;
  params: string[];
  bffTransform: string;
  client: string;
}

export interface View {
  id: string;
  path: string;
  name: string;
  module: string;
}

export type ComponentKind = 'section' | 'table' | 'chart' | 'indicator' | 'card' | 'list' | 'text';
/** path: 'a.b' (objeto), 'a[]' (elemento de array), '[]' (raíz array), igual que schema-tree. */
export interface PropertyUse {
  endpoint: string;
  path: string;
  transform: string;
}
export interface CatalogComponent {
  id: string;
  name: string;
  kind: ComponentKind;
  views: string[];
  section: string;
  /** 'src/...tsx' (sin línea). */
  file: string;
  uses: PropertyUse[];
  /** Prefijos de claves i18n 'ns:ruta' que usa el componente (contenido administrable). */
  texts?: string[];
  /** {} si no es configurable. */
  options: ComponentOptions;
}

export interface Finding {
  kind: 'unused-endpoint' | 'unused-component' | 'duplicate' | 'inconsistency' | 'hardcoded' | 'n-plus-one';
  text: string;
  refs: string[];
}

// ---------------------------------------------------------------------------------------------------------------
// Fuentes
// ---------------------------------------------------------------------------------------------------------------
export const SOURCES: readonly Source[] = [
  {
    id: 'metrik',
    name: 'Metri-K',
    kind: 'metrik',
    description:
      'Sistema de información de investigación: investigadores, grupos, centros, proyectos y producción.',
    env: 'CRIS_METRIK_URL',
    cache: 'Memoria del BFF, 10 min por recurso (metrik:groups, metrik:centers, …)',
  },
  {
    id: 'collab',
    name: 'API de colaboración (ETL)',
    kind: 'collab',
    description: 'Coautoría internacional por país y año, y producción por institución.',
    env: 'CRIS_COLLAB_URL',
    cache: 'Memoria del BFF, 10 min (collab:countries, collab:institutions, collab:country-publications)',
  },
  {
    id: 'orcid',
    name: 'ORCID público (pub.orcid.org)',
    kind: 'orcid',
    description: 'Perfil público y búsqueda por nombre; el navegador nunca llama a ORCID.',
    env: 'CRIS_ORCID_URL',
    cache: 'Memoria del BFF, 10 min por perfil (tope 500) y por búsqueda (tope 200)',
  },
  {
    id: 'news',
    name: 'Backend de noticias (FastAPI)',
    kind: 'news',
    description: 'Noticias, catálogos, políticas de privacidad y cookies, detrás del proxy /news-api.',
    env: 'CRIS_NEWS_API_URL',
    cache: 'Sin caché en el BFF (proxy); el navegador usa TanStack Query',
  },
  {
    id: 'store',
    name: 'Almacenes locales',
    kind: 'store',
    description:
      'Disco o Vercel Blob: ranking Unisimón, publicaciones cargadas, fotos, logos, sitios web y contraseñas de centro.',
    env: 'CRIS_PHOTOS_DIR / CRIS_READ_WRITE_TOKEN',
    cache: 'Sin caché: un cambio del admin se ve al instante',
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Endpoints públicos del BFF (id = ruta) y del backend de noticias vía proxy
// ---------------------------------------------------------------------------------------------------------------
const INV = '/api/investigators';
const INV_STATS = '/api/investigators/stats';
const INV_FEATURED = '/api/investigators/featured';
const INV_ID = '/api/investigators/{id}';
const GRP = '/api/groups';
const GRP_STAFF = '/api/groups/staffing';
const GRP_TRAJ = '/api/groups/trajectory';
const GRP_ID = '/api/groups/{id}';
const GRP_MEM = '/api/groups/{id}/members';
const CEN = '/api/centers';
const CEN_ID = '/api/centers/{id}';
const PRJ = '/api/projects';
const PRJ_ID = '/api/projects/{id}';
const PUB = '/api/publications';
const PUB_STATS = '/api/publications/stats';
const PUB_YEAR = '/api/publications/by-year';
const REL = '/api/relations/countries';
const REL_PUBS = '/api/relations/countries/{iso3}/publications';
const REL_YEAR = '/api/relations/by-year';
const ORC = '/api/orcid/{iD}';
const ORC_SEARCH = '/api/orcid/search';
const NEWS = '/news-api/news';
const NEWS_SLUG = '/news-api/news/{slug}';
const NEWS_CAT = '/news-api/news/catalogs';
const PRIV_POL = '/news-api/privacy/policies';
const PRIV_VER = '/news-api/privacy/policies/{kind}/{version}';
const PRIV_COOK = '/news-api/privacy/cookie-categories';

const AUTHOR_REPO = 'src/infrastructure/authors/http-author-repository.ts';
const GROUP_REPO = 'src/infrastructure/groups/http-group-repository.ts';
const NEWS_API = 'src/infrastructure/news/news-api.ts';
const PRIVACY_API = 'src/infrastructure/privacy/privacy-api.ts';

const ep = (
  id: string,
  sources: string[],
  description: string,
  params: string[],
  bffTransform: string,
  client: string,
): Endpoint => ({ id, method: 'GET', path: id, sources, description, params, bffTransform, client });

export const ENDPOINTS: readonly Endpoint[] = [
  ep(
    INV,
    ['metrik', 'store'],
    'Directorio paginado de investigadores publicados, con ranking Unisimón, centros y métricas.',
    ['q', 'cat', 'group', 'center', 'tier', 'page', 'size'],
    'publishWithTiers (ranking Excel) + fotos y logos + centros por investigador; queryAuthors filtra y pagina (máx. 100)',
    `${AUTHOR_REPO} › httpAuthorRepository.list`,
  ),
  ep(
    INV_STATS,
    ['metrik', 'store'],
    'Total de investigadores publicados y conteo por categoría Minciencias.',
    [],
    'authorStats: total y byCategory',
    `${AUTHOR_REPO} › httpAuthorRepository.stats`,
  ),
  ep(INV_FEATURED, ['metrik', 'store'], 'Investigadores destacados.', [], 'featuredAuthors', ''),
  ep(
    INV_ID,
    ['metrik', 'store'],
    'Perfil del investigador: grupos, centros, ranking, métricas y producción (publicaciones, tesis, desarrollos).',
    [],
    'investigador + groupsOf (con ODS y tipo del grupo) + producción del directorio',
    `${AUTHOR_REPO} › httpAuthorRepository.getById`,
  ),
  ep(
    GRP,
    ['metrik'],
    'Grupos de investigación activos con líder, ODS, centros y líneas.',
    [],
    'summarizeGroup: proyecta el grupo de Metri-K (líneas solo id y nombre)',
    `${GROUP_REPO} › httpGroupRepository.list`,
  ),
  ep(
    GRP_STAFF,
    ['metrik'],
    'Personal contratado por grupo y sede (solo conteos, sin datos personales).',
    [],
    'toGroupStaffing: cuenta filas por sede',
    `${GROUP_REPO} › httpGroupRepository.staffing`,
  ),
  ep(
    GRP_TRAJ,
    ['metrik'],
    'Distribución de grupos por categoría en cada convocatoria Minciencias.',
    [],
    'tallyByConvocation: agrega el historial de categorías de todos los grupos',
    `${GROUP_REPO} › httpGroupRepository.trajectory`,
  ),
  ep(
    GRP_ID,
    ['metrik'],
    'Ficha del grupo: líneas con objetivos, historial de categoría y datos institucionales.',
    [],
    'grupo de Metri-K si hasPublicDetail',
    `${GROUP_REPO} › httpGroupRepository.getById`,
  ),
  ep(
    GRP_MEM,
    ['metrik', 'store'],
    'Integrantes del grupo como investigadores, con indicador de perfil publicado.',
    [],
    'fetchGroupMembers + profilePublished según el directorio publicado',
    `${GROUP_REPO} › httpGroupRepository.members`,
  ),
  ep(
    CEN,
    ['metrik', 'store'],
    'Centros de investigación activos con director, ODS, logo y sitio web.',
    [],
    'centro de Metri-K + logoUrl (almacén de logos) + website (almacén de sitios)',
    'src/infrastructure/centers/http-center-repository.ts › httpCenterRepository.list',
  ),
  ep(
    CEN_ID,
    ['metrik', 'store'],
    'Ficha del centro: líneas y resoluciones.',
    [],
    'centro + logoUrl + website',
    'src/infrastructure/centers/http-center-repository.ts › httpCenterRepository.getById',
  ),
  ep(
    PRJ,
    ['metrik', 'store'],
    'Proyectos de investigación con equipo, productos y galería.',
    [],
    'proyecto de Metri-K + fotos (almacén de fotos de proyecto)',
    'src/infrastructure/projects/http-project-repository.ts › httpProjectRepository.list',
  ),
  ep(
    PRJ_ID,
    ['metrik', 'store'],
    'Ficha del proyecto.',
    [],
    'proyecto de Metri-K + fotos',
    'src/infrastructure/projects/http-project-repository.ts › httpProjectRepository.getById',
  ),
  ep(
    PUB,
    ['store', 'metrik'],
    'Ranking de publicaciones Scopus cargado por el admin, con sus autores de Metri-K.',
    ['q', 'from', 'to', 'type', 'area', 'oa', 'sort', 'page', 'size'],
    'queryPublications: filtra, ordena (rank, recent, cited), pagina (20) y asigna position',
    'src/infrastructure/publications/http-publication-repository.ts › httpPublicationRepository.list',
  ),
  ep(
    PUB_STATS,
    ['store'],
    'Totales de la producción cargada y valores para los filtros (años, tipos, áreas).',
    [],
    'publicationStats sobre todas las publicaciones almacenadas',
    'src/infrastructure/publications/http-publication-repository.ts › httpPublicationRepository.stats',
  ),
  ep(
    PUB_YEAR,
    ['store', 'metrik'],
    'Publicaciones por año (nacionales/internacionales, con y sin correspondencia).',
    ['q', 'from', 'to', 'type', 'area', 'oa'],
    'publicationsByYear con los mismos filtros de la lista',
    'src/infrastructure/publications/http-publication-repository.ts › httpPublicationRepository.byYear',
  ),
  ep(
    REL,
    ['collab'],
    'Mapa de coautoría: publicaciones y citas por país.',
    ['year'],
    'fetchCollaborationMap por año (null = todos); valida el año (2015 – actual)',
    'src/infrastructure/relations/http-relations-repository.ts › httpRelationsRepository.countries',
  ),
  ep(
    REL_PUBS,
    ['collab'],
    'Publicaciones en coautoría con un país.',
    ['year'],
    'resuelve ISO3 → nombre Scopus del mapa del mismo año y pide sus publicaciones',
    'src/infrastructure/relations/http-relations-repository.ts › httpRelationsRepository.publicationsWith',
  ),
  ep(REL_YEAR, ['collab'], 'Producción por institución y año.', [], 'fetchInstitutionByYear', ''),
  ep(
    ORC,
    ['orcid'],
    'Perfil público ORCID (nombre, afiliaciones).',
    [],
    'fetchOrcidProfile: solo campos públicos',
    'src/infrastructure/orcid/orcid-client.ts › orcidClient.profile',
  ),
  ep(
    ORC_SEARCH,
    ['orcid'],
    'Búsqueda de perfiles ORCID por nombre (selector de personas del panel de noticias).',
    ['q'],
    'searchOrcid',
    'src/infrastructure/orcid/orcid-client.ts › orcidClient.search',
  ),
  ep(
    NEWS,
    ['news'],
    'Noticias públicas (publicadas y vigentes), paginadas por sección.',
    ['public', 'category_id', 'offset', 'limit'],
    'Proxy /news-api sin transformación',
    `${NEWS_API} › newsApi.list / newsApi.publicList`,
  ),
  ep(
    NEWS_SLUG,
    ['news'],
    'Noticia pública por slug.',
    [],
    'Proxy /news-api sin transformación',
    `${NEWS_API} › newsApi.bySlug`,
  ),
  ep(
    NEWS_CAT,
    ['news'],
    'Catálogos de noticias (secciones, niveles, tipos de ámbito y persona, plantillas).',
    [],
    'Proxy /news-api sin transformación',
    `${NEWS_API} › newsApi.catalogs`,
  ),
  ep(
    PRIV_POL,
    ['news'],
    'Política vigente de cada documento y sus versiones.',
    [],
    'Proxy /news-api sin transformación',
    `${PRIVACY_API} › privacyApi.policies`,
  ),
  ep(
    PRIV_VER,
    ['news'],
    'Una versión anterior de un documento de privacidad.',
    [],
    'Proxy /news-api sin transformación',
    `${PRIVACY_API} › privacyApi.policy`,
  ),
  ep(
    PRIV_COOK,
    ['news'],
    'Categorías de cookies con sus tecnologías.',
    [],
    'Proxy /news-api sin transformación',
    `${PRIVACY_API} › privacyApi.categories`,
  ),
];

// ---------------------------------------------------------------------------------------------------------------
// Vistas
// ---------------------------------------------------------------------------------------------------------------
export const VIEWS: readonly View[] = [
  { id: 'layout', path: '*', name: 'Estructura global (cabecera, pie y contacto)', module: 'Global' },
  { id: '/', path: '/', name: 'Inicio', module: 'Inicio' },
  {
    id: '/investigadores',
    path: '/investigadores',
    name: 'Directorio de investigadores',
    module: 'Investigadores',
  },
  {
    id: '/investigadores/:slug',
    path: '/investigadores/:slug',
    name: 'Perfil de investigador',
    module: 'Investigadores',
  },
  { id: '/grupos', path: '/grupos', name: 'Grupos de investigación', module: 'Grupos' },
  { id: '/grupos/:slug', path: '/grupos/:slug', name: 'Ficha de grupo', module: 'Grupos' },
  { id: '/centros', path: '/centros', name: 'Centros de investigación', module: 'Centros' },
  { id: '/centros/:slug', path: '/centros/:slug', name: 'Ficha de centro', module: 'Centros' },
  { id: '/proyectos', path: '/proyectos', name: 'Proyectos', module: 'Proyectos' },
  { id: '/proyectos/:slug', path: '/proyectos/:slug', name: 'Ficha de proyecto', module: 'Proyectos' },
  { id: '/productos', path: '/productos', name: 'Producción científica', module: 'Productos' },
  { id: '/relacionamiento', path: '/relacionamiento', name: 'Relacionamiento', module: 'Relacionamiento' },
  { id: '/noticias', path: '/noticias', name: 'Noticias', module: 'Noticias' },
  { id: '/noticias/:slug', path: '/noticias/:slug', name: 'Noticia', module: 'Noticias' },
  { id: '/privacidad', path: '/privacidad', name: 'Privacidad y cookies', module: 'Privacidad' },
];

// ---------------------------------------------------------------------------------------------------------------
// Componentes
// ---------------------------------------------------------------------------------------------------------------
const u = (endpoint: string, path: string, transform: string): PropertyUse => ({ endpoint, path, transform });
/** Varias propiedades del mismo endpoint con la misma transformación. */
const us = (endpoint: string, paths: string[], transform: string): PropertyUse[] =>
  paths.map((p) => u(endpoint, p, transform));

const C = 'src/presentation/components/';
const P = 'src/presentation/pages/';

const comp = (
  id: string,
  name: string,
  kind: ComponentKind,
  views: string[],
  section: string,
  file: string,
  uses: PropertyUse[] = [],
  options: ComponentOptions = {},
  texts?: string[],
): CatalogComponent => ({ id, name, kind, views, section, file, uses, options: CATALOG_OPTIONS[id] ?? options, ...(texts ? { texts } : {}) });

const PRODUCTION_VIEWS = ['/investigadores/:slug', '/grupos/:slug', '/proyectos/:slug'];
const SHORT = (list: string[], prefix: string) => list.map((p) => `${prefix}${p}`);

export const COMPONENTS: readonly CatalogComponent[] = [
  // --- Global -------------------------------------------------------------------------------------------------
  comp(
    'layout.header',
    'SiteHeader',
    'section',
    ['layout'],
    'Cabecera y navegación',
    `${C}layout/SiteHeader.tsx`,
    [],
    {},
    ['common:nav', 'common:homeLink'],
  ),
  comp(
    'layout.footer',
    'SiteFooter',
    'section',
    ['layout'],
    'Pie de página',
    `${C}layout/SiteFooter.tsx`,
    [],
    {},
    ['common:footer', 'privacy:links'],
  ),
  comp(
    'layout.contact',
    'ContactCta',
    'section',
    ['layout'],
    'Llamado a contacto',
    `${C}layout/ContactCta.tsx`,
    [],
    {},
    ['common:cta'],
  ),

  // --- Inicio -------------------------------------------------------------------------------------------------
  comp(
    'home.hero',
    'HomeHero',
    'section',
    ['/'],
    'Portada',
    `${C}home/HomeHero.tsx`,
    [], CATALOG_OPTIONS['home.hero']!,
    ['home:hero'],
  ),
  comp(
    'home.indicators',
    'ResearchIndicators',
    'indicator',
    ['/'],
    'Indicadores',
    `${C}home/ResearchIndicators.tsx`,
    [
      u(PRJ, '[]', 'conteo de la lista (list.length): se descarga la lista completa solo para contar'),
      u(PRJ, '[].status', 'isRunning (/ejecuci/i): nota «en ejecución»'),
      u(GRP, '[]', 'conteo de la lista (list.length)'),
      u(CEN, '[]', 'conteo de centros: nota de grupos'),
      u(PUB_STATS, 'total', 'labels.number'),
      u(PUB_STATS, 'citations', 'labels.number: nota de citas'),
      u(REL, 'countries[].local', 'internationalPartners: excluye local (Colombia)'),
      u(REL, 'countries[].publications', 'internationalPartners: publications > 0, orden descendente'),
      u(REL, 'countries[].country', 'nombre del país principal (countryName)'),
      u(REL, 'countries[].iso2', 'bandera / nombre localizado del país principal'),
    ], CATALOG_OPTIONS['home.indicators']!,
    ['home:indicators'],
  ),
  comp(
    'home.recent',
    'HomeRecent',
    'list',
    ['/'],
    'Publicaciones recientes',
    `${C}home/HomeRecent.tsx`,
    [
      ...us(
        PUB,
        SHORT(['title', 'journal', 'type', 'year', 'abstract', 'doi', 'eid'], 'items[].'),
        'sort=recent; slice(0, SHOWN): la primera es destacada',
      ),
    ], CATALOG_OPTIONS['home.recent']!,
    ['home:recent'],
  ),
  comp(
    'home.areas',
    'ModuleAccess',
    'list',
    ['/'],
    'Áreas del portal',
    `${C}home/ModuleAccess.tsx`,
    [
      u(CEN, '[]', 'conteo de la lista'),
      u(GRP, '[]', 'conteo de la lista'),
      u(GRP, '[].category', 'filter A1: detalle «N en A1»'),
      u(INV_STATS, 'total', 'labels.number'),
      u(INV_STATS, 'byCategory', 'senior + emerito: detalle'),
      u(PRJ, '[]', 'conteo de la lista'),
      u(PRJ, '[].status', 'isRunning: detalle «en ejecución»'),
      u(PUB_STATS, 'total', 'labels.number'),
      u(PUB_STATS, 'citations', 'labels.number'),
      u(REL, 'countries[].local', 'internationalPartners'),
      u(REL, 'countries[].publications', 'internationalPartners'),
    ],
    {},
    ['home:areas'],
  ),
  comp(
    'home.territory',
    'TerritoryBanner',
    'section',
    ['/'],
    'Territorio',
    `${C}home/TerritoryBanner.tsx`,
    [], CATALOG_OPTIONS['home.territory']!,
    ['home:territory'],
  ),
  comp(
    'home.highlights',
    'HomeHighlights',
    'card',
    ['/'],
    'Destacados',
    `${C}home/HomeHighlights.tsx`,
    [
      ...us(
        INV,
        SHORT(['id', 'name', 'category', 'photoUrl', 'mainGroup.name', 'ranking.index'], 'items[].'),
        'tier=top12; items[0]',
      ),
    ], CATALOG_OPTIONS['home.highlights']!,
    ['home:highlight'],
  ),
  comp(
    'home.newsSpotlight',
    'NewsSpotlight',
    'card',
    [],
    'Noticia destacada (no montado)',
    `${C}home/NewsSpotlight.tsx`,
    [
      ...us(
        NEWS,
        SHORT(['slug', 'title', 'summary', 'image_url', 'image_caption', 'published_at'], '[].'),
        'publicList(SHOWN): carrusel',
      ),
    ],
    {},
    ['home:newsSpotlight'],
  ),
  comp(
    'home.projectSpotlight',
    'ProjectSpotlight',
    'card',
    [],
    'Proyecto destacado (no montado)',
    `${C}home/ProjectSpotlight.tsx`,
    [u(PRJ, '[].title', 'projectTitle: tipo oración')],
    {},
    ['home:spotlight'],
  ),

  // --- Investigadores -----------------------------------------------------------------------------------------
  comp(
    'authors.hero',
    'DirectoryHero',
    'indicator',
    ['/investigadores'],
    'Cabecera con cifras',
    `${C}authors/DirectoryHero.tsx`,
    [
      u(INV_STATS, 'total', 'labels.number'),
      u(INV_STATS, 'byCategory', 'senior + emerito; asociado; junior'),
    ],
    {},
    ['authors:hero'],
  ),
  comp(
    'authors.filters',
    'DirectoryFilters',
    'section',
    ['/investigadores'],
    'Filtros',
    `${C}authors/DirectoryFilters.tsx`,
    [
      u(GRP, '[].id', 'opción del filtro por grupo'),
      u(GRP, '[].name', 'etiqueta del filtro por grupo'),
      u(CEN, '[].id', 'opción del filtro por centro'),
      u(CEN, '[].acronym', 'etiqueta «sigla · nombre»'),
      u(CEN, '[].name', 'etiqueta del filtro por centro'),
    ],
    {},
    ['authors:filters'],
  ),
  comp(
    'authors.directory',
    'DirectoryPage',
    'section',
    ['/investigadores'],
    'Secciones por centro o por Top',
    `${P}DirectoryPage.tsx`,
    [
      u(INV, 'items[].centers[].id', 'groupByCenter: sección por centro principal'),
      u(INV, 'items[].centers[].acronym', 'groupByCenter: título «sigla · nombre»'),
      u(INV, 'items[].centers[].name', 'groupByCenter: título de la sección'),
      u(INV, 'items[].centers[].logoUrl', 'groupByCenter: logo de la sección'),
      u(INV, 'items[].ranking.center', 'centro principal según el ranking Unisimón'),
      u(INV, 'items[].ranking.centerRank', 'orden dentro de la sección'),
      u(INV, 'items[].tierOnly', 'el directorio general excluye a quienes solo están en un Top'),
    ],
    {},
    ['authors:directory'],
  ),
  comp(
    'authors.table',
    'AuthorTable',
    'table',
    ['/investigadores'],
    'Tabla del directorio',
    `${C}authors/AuthorTable.tsx`,
    [
      ...us(
        INV,
        SHORT(
          [
            'id',
            'name',
            'category',
            'photoUrl',
            'mainGroup.name',
            'ranking.index',
            'ranking.rank',
            'metrics.scopusPublications',
            'metrics.hIndex',
            'metrics.products',
          ],
          'items[].',
        ),
        'labels.number; null → «—»',
      ),
    ], CATALOG_OPTIONS['authors.table']!,
    ['authors:directory.colHelp'],
  ),
  comp(
    'authors.card',
    'AuthorCard',
    'card',
    ['/investigadores'],
    'Tarjetas de los Top 12 y Top 60',
    `${C}authors/AuthorCard.tsx`,
    [
      ...us(
        INV,
        SHORT(
          [
            'id',
            'name',
            'category',
            'degree',
            'photoUrl',
            'orcid',
            'scopusId',
            'cvlacUrl',
            'scholarUrl',
            'mainGroup.name',
            'ranking.index',
            'metrics.scopusPublications',
            'metrics.hIndex',
            'metrics.products',
            'centers[].id',
            'centers[].acronym',
            'centers[].code',
            'centers[].name',
            'centers[].logoUrl',
          ],
          'items[].',
        ),
        'externalProfiles / labels.number',
      ),
    ],
    {},
    ['authors:card'],
  ),
  comp(
    'authors.usbIndex',
    'UsbIndexInfo',
    'text',
    ['/investigadores'],
    'Criterios del índice Unisimón',
    `${C}authors/UsbIndexInfo.tsx`,
    [],
    {},
    ['authors:usbInfo'],
  ),

  // --- Perfil de investigador ---------------------------------------------------------------------------------
  comp(
    'author.hero',
    'ProfileHero',
    'section',
    ['/investigadores/:slug'],
    'Tarjeta principal del perfil',
    `${P}author/ProfileHero.tsx`,
    [
      ...us(
        INV_ID,
        [
          'name',
          'category',
          'degree',
          'photoUrl',
          'mainGroup.name',
          'mainGroup.code',
          'ranking.index',
          'ranking.rank',
          'ranking.centerRank',
          'ranking.center',
        ],
        'labels.researcher / labels.number',
      ),
      ...us(
        INV_ID,
        [
          'groups[].id',
          'groups[].name',
          'groups[].code',
          'centers[].id',
          'centers[].acronym',
          'centers[].code',
          'centers[].name',
          'centers[].logoUrl',
        ],
        'orderedGroups: grupo principal primero; chips enlazados',
      ),
    ],
    {},
    ['authors:profile'],
  ),
  comp(
    'author.aside',
    'ProfileAside',
    'section',
    ['/investigadores/:slug'],
    'Perfiles académicos y ODS',
    `${P}author/ProfileAside.tsx`,
    [
      ...us(
        INV_ID,
        ['orcid', 'scopusId', 'cvlacUrl', 'scholarUrl'],
        'externalProfiles: enlaces a ORCID, Scopus, CvLAC y Scholar',
      ),
      u(INV_ID, 'groups[].ods[]', 'inheritOds: ODS heredados de los grupos'),
    ],
    {},
    ['authors:profile'],
  ),
  comp(
    'author.indicators',
    'ProfileIndicators',
    'indicator',
    ['/investigadores/:slug'],
    'Indicadores y tipologías',
    `${P}author/ProfileIndicators.tsx`,
    [
      ...us(INV_ID, ['metrics.hIndex', 'metrics.scopusPublications', 'metrics.products'], 'KPI'),
      u(INV_ID, 'production.publications[].citedBy', 'totalCitations: suma'),
    ],
  ),
  comp(
    'author.typologies',
    'ProductionBreakdown (tipologías)',
    'indicator',
    ['/investigadores/:slug'],
    'Producción por tipología Minciencias',
    `${P}author/ProfileIndicators.tsx`,
    [
      u(INV_ID, 'production.publications[]', 'toProducts: cuenta GNC por tipología'),
      u(INV_ID, 'production.developments[]', 'toProducts: cuenta DTI por tipología'),
      u(INV_ID, 'production.theses[]', 'toProducts: cuenta FRH por tipología'),
    ],
    {},
    ['authors:typologyCard', 'authors:profile.byTypologyTitle', 'authors:profile.byTypologyLead'],
  ),
  comp(
    'author.byYear',
    'ProductionByYear',
    'chart',
    ['/investigadores/:slug'],
    'Producción por año',
    `${C}authors/ProductionByYear.tsx`,
    [
      u(INV_ID, 'production.publications[].year', 'toProducts → conteo por año'),
      u(INV_ID, 'production.developments[].year', 'toProducts → conteo por año'),
      u(INV_ID, 'production.theses[].year', 'toProducts → conteo por año'),
    ],
    {},
    ['authors:byYear'],
  ),
  comp(
    'production.table',
    'ProductsTable',
    'table',
    PRODUCTION_VIEWS,
    'Tabla de productos',
    `${C}authors/ProductsTable.tsx`,
    [
      ...us(
        INV_ID,
        SHORT(
          ['title', 'year', 'journal', 'type', 'citedBy', 'doi', 'url', 'authors'],
          'production.publications[].',
        ),
        'toProducts: tipología GNC; enlace = DOI o url',
      ),
      ...us(
        INV_ID,
        SHORT(['title', 'year', 'kind', 'company'], 'production.developments[].'),
        'toProducts: tipología DTI; sin citas ni enlace',
      ),
      ...us(
        INV_ID,
        SHORT(['title', 'year', 'level', 'program', 'url'], 'production.theses[].'),
        'toProducts: tipología FRH',
      ),
      u(
        GRP_MEM,
        '[].profilePublished',
        'useGroupProduction: pide el perfil de cada integrante publicado (N peticiones)',
      ),
      u(INV_ID, 'id', 'una petición /api/investigators/{id} por integrante; mergeGroupProducts'),
      ...us(
        PRJ_ID,
        SHORT(['title', 'type', 'subtype', 'year', 'status', 'url'], 'products[].'),
        'projectProducts: subtipo como tipo; orden por año descendente',
      ),
    ], CATALOG_OPTIONS['production.table']!,
    ['authors:products'],
  ),

  // --- Grupos -------------------------------------------------------------------------------------------------
  comp(
    'groups.hero',
    'GroupsPage (cabecera)',
    'indicator',
    ['/grupos'],
    'Cabecera con cifras',
    `${P}GroupsPage.tsx`,
    [u(GRP, '[]', 'conteo de activos'), u(GRP, '[].category', 'byCategory: A1, A, B/C')],
    {},
    ['groups:statActive'],
  ),
  comp(
    'groups.list',
    'GroupRow',
    'list',
    ['/grupos', '/centros/:slug'],
    'Lista de grupos',
    `${C}groups/GroupRow.tsx`,
    [
      ...us(
        GRP,
        SHORT(
          ['id', 'category', 'name', 'code', 'leader.name', 'lines', 'type', 'foundedYear', 'city'],
          '[].',
        ),
        'displayName; categoryTone',
      ),
    ],
    {},
    ['groups:card'],
  ),
  comp(
    'groups.cards',
    'GroupCard',
    'card',
    ['/grupos'],
    'Tarjetas de grupos',
    `${C}groups/GroupCard.tsx`,
    [
      ...us(
        GRP,
        SHORT(
          ['id', 'category', 'code', 'name', 'leader.name', 'lines', 'foundedYear', 'city', 'centerIds[]'],
          '[].',
        ),
        'displayName; categoryTone',
      ),
    ],
    {},
    ['groups:card'],
  ),
  comp(
    'groups.centers',
    'GroupCenters',
    'list',
    ['/grupos', '/grupos/:slug'],
    'Centros del grupo',
    `${C}groups/GroupCenters.tsx`,
    [
      u(GRP, '[].centerIds[]', 'cruce por id con la lista de centros'),
      ...us(
        CEN,
        SHORT(['id', 'active', 'logoUrl', 'acronym', 'code', 'name'], '[].'),
        'filter active && ids.includes(id)',
      ),
    ],
    {},
    ['groups:centers'],
  ),
  comp(
    'groups.trajectory',
    'GroupsOverview',
    'chart',
    ['/grupos'],
    'Panorama y trayectoria por convocatoria',
    `${C}groups/GroupsOverview.tsx`,
    [
      u(GRP, '[].category', 'conteo por categoría: porcentaje del total'),
      u(GRP, '[].centerIds[]', 'Set de centros distintos'),
      u(GRP_STAFF, '[].contracted', 'suma: total contratado'),
      ...us(
        GRP_TRAJ,
        SHORT(['convocation', 'counts', 'groups[].id', 'groups[].name', 'groups[].category'], '[].'),
        'slice(-LAST): últimas convocatorias',
      ),
    ], CATALOG_OPTIONS['groups.trajectory']!,
    ['groups:overview'],
  ),
  comp(
    'groups.talent',
    'TalentByGroup',
    'chart',
    ['/grupos'],
    'Talento por grupo y sede',
    `${C}groups/TalentByGroup.tsx`,
    [
      ...us(
        GRP_STAFF,
        ['[].groupId', '[].contracted', '[].bySite'],
        'cruce con grupos por groupId; slice(0, TOP) ordenado por total',
      ),
      ...us(GRP, ['[].id', '[].name', '[].category'], 'nombre y categoría del grupo'),
    ], CATALOG_OPTIONS['groups.talent']!,
    ['groups:overview'],
  ),

  // --- Ficha de grupo -----------------------------------------------------------------------------------------
  comp(
    'group.header',
    'GroupHeader',
    'section',
    ['/grupos/:slug'],
    'Cabecera de la ficha',
    `${P}group/GroupHeader.tsx`,
    [u(GRP_ID, 'name', 'título'), u(GRP_ID, 'gruplacUrl', 'enlace a GrupLAC')],
    {},
    ['groups:detail'],
  ),
  comp(
    'group.institutional',
    'GroupOverview (institucional)',
    'section',
    ['/grupos/:slug'],
    'Datos institucionales',
    `${P}group/GroupOverview.tsx`,
    [
      ...us(
        GRP_ID,
        [
          'code',
          'foundedYear',
          'active',
          'category',
          'type',
          'city',
          'department',
          'leader.name',
          'centerIds[]',
        ],
        'labels.domain; yearsSince',
      ),
      u(GRP_ID, 'categoryHistory[].convocation', 'última convocatoria'),
    ],
    {},
    ['groups:detail'],
  ),
  comp(
    'group.indicators',
    'GroupOverview (indicadores)',
    'indicator',
    ['/grupos/:slug'],
    'Indicadores del grupo',
    `${P}group/GroupOverview.tsx`,
    [
      u(GRP_MEM, '[]', 'conteo de integrantes'),
      u(GRP_MEM, '[].category', 'integrantes con categoría'),
      u(GRP_ID, 'foundedYear', 'años de trayectoria'),
      u(GRP_ID, 'categoryHistory[]', 'conteo de convocatorias'),
    ],
    {},
    ['groups:detail'],
  ),
  comp(
    'group.typologies',
    'GroupOverview (tipologías)',
    'indicator',
    ['/grupos/:slug'],
    'Producción por tipología Minciencias',
    `${P}group/GroupOverview.tsx`,
    [
      u(GRP_MEM, '[].profilePublished', 'useGroupProduction: perfiles de integrantes publicados'),
      u(INV_ID, 'production.publications[]', 'mergeGroupProducts: cuenta GNC por tipología'),
      u(INV_ID, 'production.developments[]', 'mergeGroupProducts: cuenta DTI por tipología'),
      u(INV_ID, 'production.theses[]', 'mergeGroupProducts: cuenta FRH por tipología'),
    ],
    {},
    ['groups:detail'],
  ),
  comp(
    'group.lines',
    'ResearchLines',
    'list',
    ['/grupos/:slug'],
    'Líneas de investigación',
    `${P}group/ResearchLines.tsx`,
    [
      ...us(
        GRP_ID,
        SHORT(['id', 'name', 'objective', 'achievements', 'impact'], 'lines[].'),
        'traducción automática en el navegador; slice(0, LINES_PREVIEW)',
      ),
    ], CATALOG_OPTIONS['group.lines']!,
    ['groups:detail'],
  ),
  comp(
    'group.ods',
    'OdsLinked (grupo)',
    'list',
    ['/grupos/:slug'],
    'ODS vinculados',
    `${C}groups/OdsIcons.tsx`,
    [u(GRP_ID, 'ods[]', 'icono por ODS')],
    {},
    ['groups:ods'],
  ),
  comp(
    'group.timeline',
    'CategoryTimeline',
    'chart',
    ['/grupos/:slug'],
    'Historial de categorías',
    `${C}groups/CategoryTimeline.tsx`,
    [
      ...us(
        GRP_ID,
        SHORT(['convocation', 'year', 'category'], 'categoryHistory[].'),
        'primera y última categoría; categoryTone',
      ),
    ],
    {},
    ['groups:timeline'],
  ),
  comp(
    'group.members',
    'GroupMembers',
    'card',
    ['/grupos/:slug'],
    'Integrantes',
    `${P}group/GroupMembers.tsx`,
    [
      ...us(
        GRP_MEM,
        SHORT(
          [
            'id',
            'name',
            'category',
            'degree',
            'photoUrl',
            'metrics.scopusPublications',
            'metrics.hIndex',
            'profilePublished',
          ],
          '[].',
        ),
        'sortMembers: líder primero; filterMembers',
      ),
      u(GRP_ID, 'leader.name', 'isGroupLeader'),
    ],
    {},
    ['groups:members'],
  ),

  // --- Centros ------------------------------------------------------------------------------------------------
  comp(
    'centers.hero',
    'CentersPage (cabecera)',
    'indicator',
    ['/centros'],
    'Cabecera con cifras',
    `${P}CentersPage.tsx`,
    [
      u(CEN, '[]', 'conteo de activos'),
      u(CEN, '[].daneCode', 'sedes distintas (daneCode + ciudad)'),
      u(CEN, '[].city', 'sedes distintas'),
      u(CEN, '[].linesCount', 'suma de líneas'),
      u(CEN, '[].ods[]', 'ODS distintos en uso'),
    ],
    {},
    ['centers:statActive'],
  ),
  comp(
    'centers.list',
    'CenterCard / CenterRow',
    'card',
    ['/centros'],
    'Centros (tarjetas y lista)',
    `${C}centers/CenterCard.tsx`,
    [
      ...us(
        CEN,
        SHORT(
          [
            'id',
            'logoUrl',
            'acronym',
            'code',
            'name',
            'director.name',
            'linesCount',
            'foundedYear',
            'city',
            'ods[]',
          ],
          '[].',
        ),
        'displayName; OdsChips',
      ),
    ],
    {},
    ['centers:card'],
  ),
  comp(
    'center.header',
    'CenterHeader',
    'section',
    ['/centros/:slug'],
    'Cabecera de la ficha',
    `${P}center/CenterHeader.tsx`,
    [...us(CEN_ID, ['logoUrl', 'acronym', 'name'], 'logo o sigla')],
    {},
    ['centers:detail'],
  ),
  comp(
    'center.institutional',
    'CenterInstitutional',
    'section',
    ['/centros/:slug'],
    'Datos institucionales',
    `${P}center/CenterInstitutional.tsx`,
    [
      ...us(
        CEN_ID,
        [
          'code',
          'acronym',
          'createdAt',
          'foundedYear',
          'city',
          'department',
          'daneCode',
          'email',
          'director.name',
          'director.email',
          'director.orcid',
          'director.cvlacUrl',
          'director.scholarUrl',
          'director.scopusId',
        ],
        'createdAtLabel; externalProfiles del director',
      ),
    ],
    {},
    ['centers:detail'],
  ),
  comp(
    'center.linesOds',
    'CenterLinesAndOds',
    'list',
    ['/centros/:slug'],
    'Líneas y ODS',
    `${P}center/CenterLinesAndOds.tsx`,
    [u(CEN_ID, 'lines[].name', 'traducción automática en el navegador'), u(CEN_ID, 'ods[]', 'OdsLinked')],
    {},
    ['centers:detail'],
  ),
  comp(
    'center.resolutions',
    'CenterResolutions',
    'list',
    ['/centros/:slug'],
    'Resoluciones',
    `${P}center/CenterResolutions.tsx`,
    [
      ...us(
        CEN_ID,
        SHORT(['id', 'number', 'type', 'date', 'description', 'hasFile'], 'resolutions[].'),
        'labels.date; descarga si hasFile',
      ),
    ],
    {},
    ['centers:detail'],
  ),
  comp(
    'center.groups',
    'CenterGroups',
    'list',
    ['/centros/:slug'],
    'Grupos del centro',
    `${P}center/CenterRelated.tsx`,
    [u(GRP, '[].centerIds[]', 'filtra los grupos que incluyen el id del centro')],
    {},
    ['centers:detail'],
  ),
  comp(
    'center.projects',
    'CenterProjects',
    'list',
    ['/centros/:slug'],
    'Proyectos del centro',
    `${P}center/CenterRelated.tsx`,
    [
      u(PRJ, '[].centers[]', 'projectsOfCenter: cruce por nombre (slugify), no por id'),
      ...us(
        PRJ,
        ['[].id', '[].title', '[].year', '[].status', '[].photoUrl', '[].team[].name'],
        'ProjectList',
      ),
    ],
    {},
    ['centers:detail'],
  ),

  // --- Proyectos ----------------------------------------------------------------------------------------------
  comp(
    'projects.hero',
    'ProjectsPage (cabecera)',
    'indicator',
    ['/proyectos'],
    'Cabecera con cifras',
    `${P}ProjectsPage.tsx`,
    [
      u(PRJ, '[]', 'conteo total'),
      u(PRJ, '[].status', 'isRunning'),
      u(PRJ, '[].centers[]', 'centros distintos'),
      u(PRJ, '[].products[]', 'suma de productos'),
    ],
    {},
    ['projects:statTotal'],
  ),
  comp(
    'projects.filters',
    'ProjectsPage (filtros)',
    'section',
    ['/proyectos'],
    'Filtros',
    `${P}ProjectsPage.tsx`,
    [u(PRJ, '[].status', 'opciones distintas'), u(PRJ, '[].centers[]', 'opciones distintas')],
    {},
    ['projects:filterStatus'],
  ),
  comp(
    'projects.list',
    'ProjectList / ProjectRow',
    'list',
    ['/proyectos', '/centros/:slug'],
    'Lista de proyectos',
    `${P}ProjectsPage.tsx`,
    [
      ...us(
        PRJ,
        SHORT(
          ['id', 'title', 'photoUrl', 'year', 'centers[]', 'status', 'team[].name', 'team[].role'],
          '[].',
        ),
        'TeamSummary: investigador principal + N más; projectTitle',
      ),
      u(CEN, '[].name', 'cruce proyecto → centro por nombre (slugify) para el logo'),
      u(CEN, '[].logoUrl', 'logo del centro'),
      u(CEN, '[].acronym', 'sigla si no hay logo'),
    ],
    {},
    ['projects:table'],
  ),
  comp(
    'project.hero',
    'ProjectHero',
    'section',
    ['/proyectos/:slug'],
    'Cabecera y resumen',
    `${P}project/ProjectSummary.tsx`,
    [
      ...us(
        PRJ_ID,
        [
          'code',
          'title',
          'territory',
          'status',
          'photoUrl',
          'area',
          'funder',
          'resources',
          'startYear',
          'endYear',
        ],
        'timeProgress: avance temporal 0–100',
      ),
    ],
    {},
    ['projects:detail'],
  ),
  comp(
    'project.framework',
    'ProjectFramework',
    'section',
    ['/proyectos/:slug'],
    'Marco y objetivos',
    `${P}project/ProjectFramework.tsx`,
    [
      ...us(
        PRJ_ID,
        ['objective', 'problem', 'solution', 'beneficiaries', 'results', 'evidence'],
        'traducción automática; Linkified en evidence',
      ),
      u(PRJ_ID, 'ods[]', 'ProjectOds'),
    ],
    {},
    ['projects:detail'],
  ),
  comp(
    'project.gallery',
    'Carousel (galería)',
    'section',
    ['/proyectos/:slug'],
    'Galería',
    `${P}ProjectPage.tsx`,
    [u(PRJ_ID, 'gallery[].url', 'withBaseUrl'), u(PRJ_ID, 'gallery[].slot', 'orden')],
    {},
    ['projects:detail'],
  ),
  comp(
    'project.related',
    'ProjectTeam (aliados, grupos y centros)',
    'section',
    ['/proyectos/:slug'],
    'Aliados, grupos y centros',
    `${P}project/ProjectTeam.tsx`,
    [
      u(PRJ_ID, 'allies', 'texto libre'),
      u(PRJ_ID, 'groups[]', 'findByName: cruce por nombre con /api/groups, no por id'),
      u(PRJ_ID, 'centers[]', 'findByName: cruce por nombre con /api/centers, no por id'),
      u(GRP, '[].name', 'findByName (slugify) para enlazar al grupo'),
      u(CEN, '[].name', 'findByName (slugify) para enlazar al centro'),
    ],
    {},
    ['projects:detail'],
  ),
  comp(
    'project.team',
    'TeamList',
    'list',
    ['/proyectos/:slug'],
    'Equipo del proyecto',
    `${P}project/ProjectParts.tsx`,
    [...us(PRJ_ID, ['team[].name', 'team[].role'], 'displayName; slice(0, TEAM_PREVIEW)')], CATALOG_OPTIONS['project.team']!,
    ['projects:detail'],
  ),

  // --- Productos ----------------------------------------------------------------------------------------------
  comp(
    'products.hero',
    'ProductsHero',
    'indicator',
    ['/productos'],
    'Cabecera con cifras',
    `${P}products/ProductsHero.tsx`,
    [
      u(PUB_STATS, 'total', 'statCards: total (labels.number)'),
      u(PUB_STATS, 'q1', 'statCards: q1'),
      u(PUB_STATS, 'openAccess', 'statCards: oa'),
      u(PUB_STATS, 'citations', 'statCards: cites'),
    ], CATALOG_OPTIONS['products.hero']!,
    ['publications:statTotal'],
  ),
  comp(
    'products.filters',
    'ProductsFilters',
    'section',
    ['/productos'],
    'Filtros',
    `${P}products/ProductsFilters.tsx`,
    [
      u(PUB_STATS, 'years[]', 'selectableYears: rango desde/hasta'),
      u(PUB_STATS, 'types[]', 'toOptions + labels.domain'),
      u(PUB_STATS, 'areas[]', 'toOptions + labels.domain'),
    ],
    {},
    ['publications:search'],
  ),
  comp(
    'products.activeFilters',
    'ActiveFilters',
    'text',
    ['/productos'],
    'Filtros activos',
    `${P}products/ActiveFilters.tsx`,
    [],
    {},
    ['publications:activeFilters'],
  ),
  comp(
    'products.criteria',
    'RankingCriteria',
    'text',
    ['/productos'],
    'Criterios del ranking',
    `${P}products/RankingCriteria.tsx`,
    [], CATALOG_OPTIONS['products.criteria']!,
    ['publications:criteria'],
  ),
  comp(
    'products.chart',
    'ProductsChart / PublicationsByYear',
    'chart',
    ['/productos'],
    'Publicaciones por año',
    `${P}products/ProductsChart.tsx`,
    [
      ...us(
        PUB_YEAR,
        SHORT(['year', 'nc', 'dc', 'intlNc', 'intlDc'], '[].'),
        'suma nc+dc = total del año; series nacionales e internacionales',
      ),
    ], CATALOG_OPTIONS['products.chart']!,
    ['publications:byYear'],
  ),
  comp(
    'products.table',
    'PublicationsTable',
    'table',
    ['/productos'],
    'Ranking de publicaciones',
    `${P}products/PublicationsTable.tsx`,
    [
      ...us(
        PUB,
        SHORT(
          [
            'position',
            'rank',
            'score',
            'eid',
            'doi',
            'title',
            'year',
            'type',
            'journal',
            'citations',
            'language',
            'openAccess',
            'international',
            'correspondence',
          ],
          'items[].',
        ),
        'languageName; yesNo; enlace = DOI o Scopus por eid',
      ),
      ...us(PUB, ['total', 'page', 'pages'], 'Pagination; conteo del encabezado'),
    ], CATALOG_OPTIONS['products.table']!,
    ['publications:table'],
  ),

  // --- Relacionamiento ----------------------------------------------------------------------------------------
  comp(
    'relations.hero',
    'RelationsPage (cabecera)',
    'section',
    ['/relacionamiento'],
    'Cabecera',
    `${P}RelationsPage.tsx`,
    [],
    {},
    ['relations:title'],
  ),
  comp(
    'relations.map',
    'WorldHeatmap',
    'chart',
    ['/relacionamiento'],
    'Mapa de calor',
    `${C}relations/WorldHeatmap.tsx`,
    [
      ...us(
        REL,
        SHORT(['iso3', 'isoNumeric', 'country', 'iso2', 'local', 'publications'], 'countries[].'),
        'HEAT_BINS: tramos logarítmicos; geometría por isoNumeric',
      ),
      u(REL, 'year', 'filtro de año (?anio=)'),
    ],
    {},
    ['relations:mapTitle'],
  ),
  comp(
    'relations.top',
    'Top de países',
    'list',
    ['/relacionamiento'],
    'Países con más coautoría',
    `${P}RelationsPage.tsx`,
    [
      ...us(
        REL,
        SHORT(['iso3', 'iso2', 'country', 'publications'], 'countries[].'),
        'slice(0, TOP); incluye Colombia (local)',
      ),
    ], CATALOG_OPTIONS['relations.top']!,
    ['relations:topTitle'],
  ),
  comp(
    'relations.countryTable',
    'CountryPublications',
    'table',
    ['/relacionamiento'],
    'Publicaciones con el país',
    `${P}RelationsPage.tsx`,
    [
      ...us(
        REL_PUBS,
        SHORT(['eid', 'title', 'year', 'doi', 'journal', 'docType', 'citations'], '[].'),
        'byImpact: citas descendente; toRow → PublicationsTable',
      ),
    ], CATALOG_OPTIONS['relations.countryTable']!,
    ['relations:publicationsCaption'],
  ),

  // --- Noticias -----------------------------------------------------------------------------------------------
  comp(
    'news.home',
    'NewsHomePage',
    'list',
    ['/noticias'],
    'Portada de noticias',
    `${P}NewsHomePage.tsx`,
    [
      ...us(
        NEWS,
        SHORT(
          [
            'id',
            'slug',
            'title',
            'summary',
            'content',
            'image_url',
            'image_caption',
            'published_at',
            'category_id',
          ],
          '[].',
        ),
        'primera = destacada; scroll infinito; readingMinutes(content)',
      ),
      u(NEWS_CAT, 'categories[].id', 'secciones: filtro por category_id'),
      u(NEWS_CAT, 'categories[].name', 'nombre de la sección'),
    ],
    {},
    ['home:newsHome'],
  ),
  comp(
    'news.latest',
    'LatestNews',
    'list',
    ['/noticias', '/noticias/:slug'],
    'Últimas noticias',
    `${C}news/news-ui.tsx`,
    [
      ...us(
        NEWS,
        SHORT(['id', 'slug', 'title', 'published_at'], '[].'),
        'publicList(12): orden por fecha; slice(0, limit)',
      ),
    ],
    {},
    ['home:newsHome'],
  ),
  comp(
    'news.header',
    'NewsHeader',
    'section',
    ['/noticias/:slug'],
    'Encabezado de la noticia',
    `${C}news/NewsHeader.tsx`,
    [
      ...us(
        NEWS_SLUG,
        [
          'title',
          'summary',
          'image_url',
          'image_caption',
          'published_at',
          'category_id',
          'category_ids[]',
          'template.layout',
          'template.image_size',
          'template.image_ratio',
        ],
        'plantilla de presentación; responsiveImage',
      ),
      u(NEWS_CAT, 'categories[].name', 'nombre de la sección'),
    ],
    {},
    ['home:newsPage'],
  ),
  comp(
    'news.body',
    'NewsPage (cuerpo)',
    'section',
    ['/noticias/:slug'],
    'Cuerpo y galería',
    `${P}NewsPage.tsx`,
    [
      ...us(
        NEWS_SLUG,
        [
          'content',
          'tags[]',
          'media[].kind',
          'media[].url',
          'media[].title',
          'media[].caption',
          'media[].provider',
        ],
        'articleHtml (HTML saneado); galería por kind',
      ),
    ],
    {},
    ['home:newsPage'],
  ),
  comp(
    'news.people',
    'NewsPeople',
    'card',
    ['/noticias/:slug'],
    'Personas relacionadas',
    `${P}NewsPage.tsx`,
    [
      ...us(NEWS_SLUG, ['people[].orcid', 'people[].relationship_type'], 'rol según relationship_type'),
      u(NEWS_CAT, 'relationship_types[].name', 'nombre del rol'),
      u(ORC, 'displayName', 'nombre público; si falla, el ORCID iD'),
    ],
    {},
    ['home:newsPage'],
  ),
  comp(
    'news.share',
    'NewsShare',
    'section',
    ['/noticias/:slug'],
    'Compartir',
    `${C}news/NewsShare.tsx`,
    [u(NEWS_SLUG, 'title', 'texto a compartir'), u(NEWS_SLUG, 'id', 'registro de la compartición')],
    {},
    ['home:newsPage'],
  ),

  // --- Privacidad ---------------------------------------------------------------------------------------------
  comp(
    'privacy.page',
    'PrivacyPage',
    'section',
    ['/privacidad'],
    'Documentos de privacidad',
    `${P}PrivacyPage.tsx`,
    [
      ...us(
        PRIV_POL,
        SHORT(
          [
            'kind',
            'version',
            'title',
            'summary',
            'content',
            'effective_at',
            'versions[].version',
            'versions[].effective_at',
            'versions[].title',
          ],
          '[].',
        ),
        'documento vigente; historial de versiones',
      ),
      ...us(PRIV_VER, ['version', 'title', 'summary', 'content', 'effective_at'], 'versión anterior elegida'),
    ],
    {},
    ['privacy:page'],
  ),
  comp(
    'privacy.center',
    'PrivacyCenter',
    'section',
    ['/privacidad'],
    'Preferencias de cookies',
    `${C}privacy/PrivacyCenter.tsx`,
    [
      ...us(
        PRIV_COOK,
        SHORT(
          [
            'code',
            'name',
            'description',
            'purpose',
            'retention',
            'is_required',
            'is_available',
            'technologies[].name',
            'technologies[].type',
            'technologies[].duration',
            'technologies[].provider',
            'technologies[].purpose',
          ],
          '[].',
        ),
        'bloqueo si is_required o !is_available',
      ),
    ],
    {},
    ['privacy:panel'],
  ),
];

// ---------------------------------------------------------------------------------------------------------------
// Hallazgos de la auditoría del código
// ---------------------------------------------------------------------------------------------------------------
export const FINDINGS: readonly Finding[] = [
  {
    kind: 'unused-endpoint',
    text: '/api/relations/by-year no tiene consumidor: el repositorio y relationQueries.byYear existen, ningún hook ni vista lo usa.',
    refs: [REL_YEAR, 'src/application/relations/relation-queries.ts'],
  },
  {
    kind: 'unused-endpoint',
    text: '/api/investigators/featured no tiene consumidor: authorQueries.featured está definido pero ninguna vista lo monta.',
    refs: [INV_FEATURED, 'src/application/authors/author-queries.ts'],
  },
  {
    kind: 'unused-component',
    text: 'NewsSpotlight y ProjectSpotlight existen en la portada pero no se montan en ninguna vista.',
    refs: ['home.newsSpotlight', 'home.projectSpotlight'],
  },
  {
    kind: 'inconsistency',
    text: 'Países con coautoría: la portada (internationalPartners) excluye Colombia; /relacionamiento la incluye en el mapa y el Top, así las cifras no coinciden.',
    refs: ['home.indicators', 'home.areas', 'relations.top', 'relations.map'],
  },
  {
    kind: 'n-plus-one',
    text: 'La producción de un grupo se arma con N peticiones /api/investigators/{id} (una por integrante con perfil publicado); Metri-K no la expone por grupo.',
    refs: [INV_ID, GRP_MEM, 'production.table', 'src/presentation/pages/group/use-group-production.ts'],
  },
  {
    kind: 'duplicate',
    text: 'Dos paletas para las categorías de grupo: category-tone.ts (escala verde) y TONE en GroupsOverview.tsx (colores propios).',
    refs: ['src/presentation/components/groups/category-tone.ts', 'groups.trajectory', 'groups.list'],
  },
  {
    kind: 'inconsistency',
    text: 'Los proyectos se cruzan con centros y grupos por nombre (slugify), no por id: un cambio de nombre en Metri-K rompe el enlace.',
    refs: [PRJ, 'center.projects', 'projects.list', 'project.related'],
  },
  {
    kind: 'inconsistency',
    text: 'HomeRecent, sin DOI, enlaza a /productos; la tabla de /productos, sin DOI, enlaza a Scopus por EID.',
    refs: ['home.recent', 'products.table', 'src/domain/publications/publication.ts'],
  },
  {
    kind: 'n-plus-one',
    text: 'La portada descarga las listas completas de proyectos, grupos y centros solo para contar (no hay endpoint de conteo).',
    refs: ['home.indicators', 'home.areas', PRJ, GRP, CEN],
  },
  {
    kind: 'unused-endpoint',
    text: 'Propiedades que el BFF envía y ninguna vista usa: publicación countries, correspondenceAuthors, authorsCount, issn y areas; CountryPublication.partners; leader.orcid de grupo.',
    refs: [PUB, REL_PUBS, GRP],
  },
  {
    kind: 'hardcoded',
    text: "Textos fuera de i18n: 'Universidad Simón Bolívar' en AuthorCard.tsx y en GroupOverview.tsx.",
    refs: [
      'src/presentation/components/authors/AuthorCard.tsx',
      'src/presentation/pages/group/GroupOverview.tsx',
    ],
  },
  {
    kind: 'hardcoded',
    text: 'Los pesos de los criterios del ranking de publicaciones y del índice Unisimón viven en código, no en configuración ni datos.',
    refs: [
      'src/presentation/pages/products/ranking-criteria.ts',
      'src/presentation/components/authors/usb-index.ts',
      'products.criteria',
    ],
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Derivados
// ---------------------------------------------------------------------------------------------------------------
/** Opciones configurables (módulo mínimo `options.ts`); se re-exportan aquí para los importadores del catálogo. */
export { CATALOG_OPTIONS };

/** Componentes cuyo `uses` incluye esa propiedad (o un prefijo/hijo de ella). */
export function consumersOf(endpoint: string, path: string): CatalogComponent[] {
  const related = (a: string, b: string) =>
    a === b ||
    a.startsWith(`${b}.`) ||
    a.startsWith(`${b}[`) ||
    b.startsWith(`${a}.`) ||
    b.startsWith(`${a}[`);
  return COMPONENTS.filter((c) => c.uses.some((x) => x.endpoint === endpoint && related(x.path, path)));
}

export function catalogStats(): {
  sources: number;
  endpoints: number;
  views: number;
  components: number;
  properties: number;
  configurable: number;
  staticComponents: number;
} {
  const properties = new Set(COMPONENTS.flatMap((c) => c.uses.map((x) => `${x.endpoint}\u0000${x.path}`)));
  return {
    sources: SOURCES.length,
    endpoints: ENDPOINTS.length,
    views: VIEWS.length,
    components: COMPONENTS.length,
    properties: properties.size,
    configurable: Object.keys(CATALOG_OPTIONS).length,
    staticComponents: COMPONENTS.filter((c) => c.uses.length === 0).length,
  };
}
