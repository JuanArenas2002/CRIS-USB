// Opciones configurables de los componentes del portal (visibilidad, ítems, límites), por id de componente.
// Módulo mínimo a propósito: lo carga el sitio público (use-ui-config) y el BFF sin arrastrar el catálogo completo.
// Puro (sin React ni Node). Solo imports relativos con extensión.
import type { ComponentOptions } from './ui-config.ts';

export const CATALOG_OPTIONS: Readonly<Record<string, ComponentOptions>> = {
  'home.hero': { hideable: true },
  'home.indicators': {
    hideable: true,
    items: {
      all: ['projects', 'groups', 'products', 'relations'],
      defaults: ['projects', 'groups', 'products', 'relations'],
    },
  },
  'home.recent': { hideable: true, limit: { min: 1, max: 20, default: 4 } },
  'home.territory': { hideable: true },
  'home.highlights': { hideable: true },
  'authors.table': {
    items: {
      all: ['researcher', 'group', 'category', 'usbIndex', 'rank', 'publications', 'hIndex', 'products'],
      defaults: ['researcher', 'group', 'category', 'usbIndex', 'rank', 'publications', 'hIndex', 'products'],
      required: ['researcher'],
    },
  },
  'production.table': {
    items: {
      all: ['year', 'title', 'type', 'subtype', 'citations', 'link'],
      defaults: ['year', 'title', 'type', 'subtype', 'citations', 'link'],
      required: ['title'],
    },
    limit: { min: 10, max: 100, default: 25 },
  },
  'groups.trajectory': { limit: { min: 2, max: 10, default: 5 } },
  'groups.talent': { limit: { min: 5, max: 50, default: 10 } },
  'group.lines': { limit: { min: 3, max: 30, default: 6 } },
  'project.team': { limit: { min: 3, max: 50, default: 6 } },
  'products.hero': {
    items: { all: ['total', 'q1', 'oa', 'cites'], defaults: ['total', 'q1', 'oa', 'cites'] },
  },
  'products.criteria': { hideable: true },
  'products.chart': {
    hideable: true,
    items: { all: ['nc', 'dc', 'intlNc', 'intlDc'], defaults: ['nc', 'dc', 'intlNc', 'intlDc'] },
  },
  'products.table': {
    items: {
      all: [
        'rank',
        'score',
        'title',
        'year',
        'type',
        'journal',
        'citations',
        'language',
        'openAccess',
        'international',
        'correspondence',
        'link',
      ],
      defaults: [
        'rank',
        'score',
        'title',
        'year',
        'type',
        'journal',
        'citations',
        'language',
        'openAccess',
        'international',
        'correspondence',
        'link',
      ],
      required: ['title'],
    },
    limit: { min: 5, max: 100, default: 20 },
  },
  'relations.top': { limit: { min: 3, max: 30, default: 10 } },
  'relations.countryTable': {
    items: {
      all: ['title', 'year', 'type', 'journal', 'citations', 'link'],
      defaults: ['title', 'year', 'type', 'journal', 'citations', 'link'],
      required: ['title'],
    },
    limit: { min: 10, max: 100, default: 25 },
  },
  'authors.hero': {
    items: {
      all: ['total', 'seniorEmeritus', 'associate', 'junior'],
      defaults: ['total', 'seniorEmeritus', 'associate', 'junior'],
      fixed: true,
    },
  },
  'authors.usbIndex': { hideable: true },
  'authors.card': {
    items: {
      all: ['publications', 'hIndex', 'products', 'category', 'degree', 'usbMeter', 'centers', 'identifiers'],
      defaults: [
        'publications',
        'hIndex',
        'products',
        'category',
        'degree',
        'usbMeter',
        'centers',
        'identifiers',
      ],
      fixed: true,
    },
  },
  'author.hero': {
    items: {
      all: ['degree', 'mainGroup', 'category', 'centerMedal', 'usbIndex', 'groups', 'centers'],
      defaults: ['degree', 'mainGroup', 'category', 'centerMedal', 'usbIndex', 'groups', 'centers'],
      fixed: true,
    },
  },
  'author.aside': {
    hideable: true,
    items: { all: ['profiles', 'ods'], defaults: ['profiles', 'ods'], fixed: true },
  },
  'author.indicators': {
    hideable: true,
    items: {
      all: ['hIndex', 'publications', 'citations'],
      defaults: ['hIndex', 'publications', 'citations'],
      fixed: true,
    },
  },
  'author.typologies': {
    hideable: true,
    items: {
      all: ['total', 'gnc', 'dti', 'asc', 'frh'],
      defaults: ['total', 'gnc', 'dti', 'asc', 'frh'],
      fixed: true,
    },
  },
  'author.byYear': { hideable: true },
  'groups.hero': {
    items: { all: ['active', 'a1', 'a', 'bc'], defaults: ['active', 'a1', 'a', 'bc'], fixed: true },
  },
  'groups.list': {
    items: {
      all: ['leader', 'type', 'lines', 'founded', 'city'],
      defaults: ['leader', 'type', 'lines', 'founded', 'city'],
      fixed: true,
    },
  },
  'groups.cards': {
    items: {
      all: ['type', 'leader', 'centers', 'lines', 'founded', 'city'],
      defaults: ['type', 'leader', 'centers', 'lines', 'founded', 'city'],
      fixed: true,
    },
  },
  'group.header': { items: { all: ['gruplac', 'pdf'], defaults: ['gruplac', 'pdf'], fixed: true } },
  'group.institutional': {
    hideable: true,
    items: {
      all: [
        'code',
        'founded',
        'status',
        'currentClass',
        'convocation',
        'type',
        'endorser',
        'campus',
        'leader',
        'centers',
      ],
      defaults: [
        'code',
        'founded',
        'status',
        'currentClass',
        'convocation',
        'type',
        'endorser',
        'campus',
        'leader',
        'centers',
      ],
      fixed: true,
    },
  },
  'group.indicators': {
    hideable: true,
    items: {
      all: ['members', 'trajectory', 'publications', 'total'],
      defaults: ['members', 'trajectory', 'publications', 'total'],
      fixed: true,
    },
  },
  'group.typologies': {
    hideable: true,
    items: { all: ['gnc', 'dti', 'asc', 'frh'], defaults: ['gnc', 'dti', 'asc', 'frh'], fixed: true },
  },
  'group.ods': { hideable: true },
  'group.timeline': { hideable: true },
  'group.members': {
    hideable: true,
    items: {
      all: ['degree', 'metrics', 'category', 'profiles', 'affiliation', 'profileLink'],
      defaults: ['degree', 'metrics', 'category', 'profiles', 'affiliation', 'profileLink'],
      fixed: true,
    },
  },
  'centers.hero': {
    items: {
      all: ['active', 'campuses', 'lines', 'ods'],
      defaults: ['active', 'campuses', 'lines', 'ods'],
      fixed: true,
    },
  },
  'centers.list': {
    items: {
      all: ['director', 'lines', 'founded', 'city', 'status', 'ods'],
      defaults: ['director', 'lines', 'founded', 'city', 'status', 'ods'],
      fixed: true,
    },
  },
  'center.institutional': {
    hideable: true,
    items: {
      all: [
        'code',
        'acronym',
        'createdAt',
        'status',
        'centerEmail',
        'website',
        'campus',
        'department',
        'dane',
        'director',
        'directorEmail',
        'profiles',
      ],
      defaults: [
        'code',
        'acronym',
        'createdAt',
        'status',
        'centerEmail',
        'website',
        'campus',
        'department',
        'dane',
        'director',
        'directorEmail',
        'profiles',
      ],
      fixed: true,
    },
  },
  'center.linesOds': {
    hideable: true,
    items: { all: ['lines', 'ods'], defaults: ['lines', 'ods'], fixed: true },
  },
  'center.resolutions': {
    hideable: true,
    items: {
      all: ['type', 'date', 'description', 'pdf'],
      defaults: ['type', 'date', 'description', 'pdf'],
      fixed: true,
    },
  },
  'center.groups': {
    hideable: true,
    items: {
      all: ['leader', 'type', 'lines', 'founded', 'city'],
      defaults: ['leader', 'type', 'lines', 'founded', 'city'],
      fixed: true,
    },
  },
  'center.projects': {
    hideable: true,
    items: {
      all: ['photo', 'team', 'center', 'year', 'status'],
      defaults: ['photo', 'team', 'center', 'year', 'status'],
      fixed: true,
    },
  },
  'projects.hero': {
    items: {
      all: ['total', 'running', 'centers', 'products'],
      defaults: ['total', 'running', 'centers', 'products'],
      fixed: true,
    },
  },
  'projects.list': {
    items: {
      all: ['photo', 'team', 'center', 'year', 'status'],
      defaults: ['photo', 'team', 'center', 'year', 'status'],
      fixed: true,
    },
  },
  'project.hero': {
    items: {
      all: ['photo', 'territory', 'status', 'area', 'period', 'progress', 'funder', 'resources'],
      defaults: ['photo', 'territory', 'status', 'area', 'period', 'progress', 'funder', 'resources'],
      fixed: true,
    },
  },
  'project.framework': {
    hideable: true,
    items: {
      all: ['objective', 'problem', 'solution', 'beneficiaries', 'results', 'evidence', 'ods'],
      defaults: ['objective', 'problem', 'solution', 'beneficiaries', 'results', 'evidence', 'ods'],
      fixed: true,
    },
  },
  'project.gallery': { hideable: true },
  'project.related': {
    hideable: true,
    items: {
      all: ['team', 'allies', 'groups', 'centers'],
      defaults: ['team', 'allies', 'groups', 'centers'],
      fixed: true,
    },
  },
  'products.activeFilters': { hideable: true },
  'home.areas': {
    hideable: true,
    items: {
      all: ['centers', 'groups', 'authors', 'projects', 'products', 'relations'],
      defaults: ['centers', 'groups', 'authors', 'projects', 'products', 'relations'],
      fixed: true,
    },
  },
  'news.latest': { hideable: true, limit: { min: 1, max: 12, default: 6 } },
  'news.header': {
    items: {
      all: ['image', 'summary', 'categories', 'publisher', 'date', 'readingTime'],
      defaults: ['image', 'summary', 'categories', 'publisher', 'date', 'readingTime'],
      fixed: true,
    },
  },
  'news.body': { items: { all: ['media', 'tags'], defaults: ['media', 'tags'], fixed: true } },
  'news.people': {
    hideable: true,
    items: { all: ['role', 'affiliation', 'orcid'], defaults: ['role', 'affiliation', 'orcid'], fixed: true },
  },
  'news.share': {
    hideable: true,
    items: {
      all: ['whatsapp', 'facebook', 'email', 'copy'],
      defaults: ['whatsapp', 'facebook', 'email', 'copy'],
      fixed: true,
    },
  },
  // Cabecera: opciones del menú (escritorio y móvil), botón de contacto y selector de idioma.
  'layout.header': {
    items: {
      all: [
        'centers',
        'groups',
        'authors',
        'projects',
        'products',
        'relations',
        'news',
        'iraka',
        'global',
        'contact',
        'language',
      ],
      defaults: [
        'centers',
        'groups',
        'authors',
        'projects',
        'products',
        'relations',
        'news',
        'iraka',
        'global',
        'contact',
        'language',
      ],
      fixed: true,
    },
  },
  'layout.contact': { hideable: true },
};
