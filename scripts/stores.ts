// Elige dónde viven fotos, logos, páginas oficiales de centros, ranking y publicaciones: Vercel Blob si el store está conectado (token o BLOB_STORE_ID, que
// Vercel inyecta al conectarlo); si no, disco (local o servidor propio). En Vercel no hay disco.
import fs from 'node:fs';
import path from 'node:path';
import {
  createBlobDocStore,
  createBlobMapStore,
  createBlobPhotoStore,
  type BlobAccess,
} from './blob-store.ts';
import {
  createDiskMapStore,
  normalizeFlag,
  normalizePublication,
  normalizeRanking,
  normalizeWebsite,
  type MapStore,
} from './ods-store.ts';
import { createDiskPhotoStore, type PhotoStore } from './photo-store.ts';
import { normalizePasswordHash } from './center-password.ts';
import type { AuthorRanking, RankingTier } from '../src/domain/authors/author.ts';
import type { StoredPublication } from '../src/domain/publications/publication.ts';

export const DEFAULT_PHOTOS_DIR = 'data/photos';
export const DEFAULT_LOGOS_DIR = 'data/logos';
export const DEFAULT_PROJECT_PHOTOS_DIR = 'data/project-photos';
export const DEFAULT_SITES_FILE = 'data/center-sites.json';
export const DEFAULT_CENTER_PASSWORDS_FILE = 'data/center-passwords.json';
export const DEFAULT_RANKING_FILE = 'data/ranking.json';
export const DEFAULT_RANKING_HIDDEN_FILE = 'data/ranking-hidden.json';
export const DEFAULT_PUBLICATIONS_FILE = 'data/publications.json';
export const DEFAULT_UI_CONFIG_FILE = 'data/ui-config.json';

/** Un documento JSON completo (no un mapa por id): la configuración de UI del portal administrativo. */
export interface DocStore {
  /** `null` si aún no existe. */
  read(): Promise<unknown>;
  write(doc: unknown): Promise<void>;
}

/** JSON en disco con escritura atómica (.tmp + rename), como los almacenes de ods-store.ts. */
export function createDiskDocStore(file: string): DocStore {
  return {
    async read() {
      try {
        return JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
      } catch {
        return null; // sin archivo o ilegible: documento vacío
      }
    },
    async write(doc) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(doc, null, 2));
      fs.renameSync(tmp, file); // reemplazo atómico
    },
  };
}

export interface StoreOptions {
  photosDir?: string;
  logosDir?: string;
  /** Foto principal y galería de proyectos (/admin/proyectos/fotos). */
  projectPhotosDir?: string;
  sitesFile?: string;
  /** Contraseñas (hash) de centro para las fotos de proyectos. */
  centerPasswordsFile?: string;
  /** Ranking general; los de Top 12 / Top 60 van al lado (`ranking-top12.json`, `ranking-top60.json`). */
  rankingFile?: string;
  /** Investigadores del ranking ocultos en /admin/ranking (sobrevive a cargar otro Excel). */
  rankingHiddenFile?: string;
  /** Ranking de publicaciones Scopus de /admin/produccion, por puesto. */
  publicationsFile?: string;
  /** Configuración de UI del portal administrativo (documento único). */
  uiConfigFile?: string;
  /** BLOB_READ_WRITE_TOKEN. */
  blobToken?: string;
  /** BLOB_STORE_ID (store conectado por OIDC). */
  blobStoreId?: string;
  /** Tipo del store de Blob ('private' por defecto). */
  blobAccess?: string;
}

/** En Vercel sin Blob: se leen vacíos y guardar explica qué falta (no hay disco donde escribir). */
const NO_BLOB =
  'Falta conectar Vercel Blob al proyecto (Storage → Blob → Connect) y volver a desplegar: ' +
  'en Vercel no hay disco donde guardar fotos, logos ni el ranking.';
const unconfigured = (): {
  photos: PhotoStore;
  logos: PhotoStore;
  projectPhotos: PhotoStore;
  sites: MapStore<string>;
  centerPasswords: MapStore<string>;
  ranking: MapStore<AuthorRanking>;
  rankingHidden: MapStore<true>;
  rankingTiers: Record<RankingTier, MapStore<AuthorRanking>>;
  publications: MapStore<StoredPublication>;
  uiConfig: DocStore;
} => {
  const fail = async (): Promise<never> => {
    throw new Error(NO_BLOB);
  };
  const images: PhotoStore = {
    versions: async () => new Map(),
    read: async () => null,
    save: fail,
    remove: fail,
  };
  return {
    photos: images,
    logos: images,
    projectPhotos: images,
    sites: { all: async () => ({}), set: fail, replace: fail },
    centerPasswords: { all: async () => ({}), set: fail, replace: fail },
    ranking: { all: async () => ({}), set: fail, replace: fail },
    rankingHidden: { all: async () => ({}), set: fail, replace: fail },
    rankingTiers: {
      top12: { all: async () => ({}), set: fail, replace: fail },
      top60: { all: async () => ({}), set: fail, replace: fail },
    },
    publications: { all: async () => ({}), set: fail, replace: fail },
    uiConfig: { read: async () => null, write: fail },
  };
};

export function createStores({
  photosDir,
  logosDir,
  projectPhotosDir,
  sitesFile,
  centerPasswordsFile,
  rankingFile,
  rankingHiddenFile,
  publicationsFile,
  uiConfigFile,
  blobToken,
  blobStoreId,
  blobAccess,
  onVercel = false,
}: StoreOptions & { onVercel?: boolean } = {}) {
  if (blobToken || blobStoreId) {
    const cfg = {
      token: blobToken || undefined,
      storeId: blobStoreId || undefined,
      access: (blobAccess === 'public' ? 'public' : 'private') as BlobAccess,
    };
    return {
      kind: 'blob' as const,
      photos: createBlobPhotoStore(cfg),
      logos: createBlobPhotoStore(cfg, 'cris/logos/'),
      projectPhotos: createBlobPhotoStore(cfg, 'cris/project-photos/'),
      sites: createBlobMapStore(cfg, 'cris/center-sites.json', normalizeWebsite),
      centerPasswords: createBlobMapStore(cfg, 'cris/center-passwords.json', normalizePasswordHash),
      ranking: createBlobMapStore(cfg, 'cris/ranking.json', normalizeRanking),
      rankingHidden: createBlobMapStore(cfg, 'cris/ranking-hidden.json', normalizeFlag),
      rankingTiers: {
        top12: createBlobMapStore(cfg, 'cris/ranking-top12.json', normalizeRanking),
        top60: createBlobMapStore(cfg, 'cris/ranking-top60.json', normalizeRanking),
      },
      publications: createBlobMapStore(cfg, 'cris/publications.json', normalizePublication),
      uiConfig: createBlobDocStore(cfg, 'cris/ui-config.json'),
    };
  }
  if (onVercel) return { kind: 'none' as const, ...unconfigured() };
  const besideRanking = (tier: RankingTier) =>
    (rankingFile || DEFAULT_RANKING_FILE).replace(/(\.json)?$/, `-${tier}.json`);
  return {
    kind: 'disk' as const,
    photos: createDiskPhotoStore(photosDir || DEFAULT_PHOTOS_DIR),
    logos: createDiskPhotoStore(logosDir || DEFAULT_LOGOS_DIR),
    projectPhotos: createDiskPhotoStore(projectPhotosDir || DEFAULT_PROJECT_PHOTOS_DIR),
    sites: createDiskMapStore(sitesFile || DEFAULT_SITES_FILE, normalizeWebsite),
    centerPasswords: createDiskMapStore(
      centerPasswordsFile || DEFAULT_CENTER_PASSWORDS_FILE,
      normalizePasswordHash,
    ),
    ranking: createDiskMapStore(rankingFile || DEFAULT_RANKING_FILE, normalizeRanking),
    rankingHidden: createDiskMapStore(rankingHiddenFile || DEFAULT_RANKING_HIDDEN_FILE, normalizeFlag),
    rankingTiers: {
      top12: createDiskMapStore(besideRanking('top12'), normalizeRanking),
      top60: createDiskMapStore(besideRanking('top60'), normalizeRanking),
    },
    publications: createDiskMapStore(publicationsFile || DEFAULT_PUBLICATIONS_FILE, normalizePublication),
    uiConfig: createDiskDocStore(uiConfigFile || DEFAULT_UI_CONFIG_FILE),
  };
}

/**
 * Al conectar el store, Vercel deja elegir un prefijo para sus variables (`BLOB` por defecto):
 * se aceptan `{PREFIJO}_READ_WRITE_TOKEN` / `{PREFIJO}_STORE_ID`, reconocidos por su valor.
 */
const byPrefix = (env: Record<string, string | undefined>, suffix: string, valuePrefix: string) =>
  Object.entries(env).find(([k, v]) => k.endsWith(suffix) && v?.startsWith(valuePrefix))?.[1];

/** Lee la configuración de almacenamiento de un objeto de entorno (process.env o loadEnv). */
export const storeOptionsFromEnv = (env: Record<string, string | undefined>): StoreOptions => ({
  photosDir: env.CRIS_PHOTOS_DIR,
  logosDir: env.CRIS_LOGOS_DIR,
  projectPhotosDir: env.CRIS_PROJECT_PHOTOS_DIR,
  sitesFile: env.CRIS_CENTER_SITES_FILE,
  centerPasswordsFile: env.CRIS_CENTER_PASSWORDS_FILE,
  rankingFile: env.CRIS_RANKING_FILE,
  rankingHiddenFile: env.CRIS_RANKING_HIDDEN_FILE,
  publicationsFile: env.CRIS_PUBLICATIONS_FILE,
  uiConfigFile: env.CRIS_UI_CONFIG_FILE,
  blobToken: env.BLOB_READ_WRITE_TOKEN || byPrefix(env, '_READ_WRITE_TOKEN', 'vercel_blob_rw_'),
  blobStoreId: env.BLOB_STORE_ID || byPrefix(env, '_STORE_ID', 'store_'),
  blobAccess: env.CRIS_BLOB_ACCESS,
});
