// Servidor de producción propio (sin Vercel ni nginx obligatorio): `npm run build && npm start`.
// Sirve las páginas prerenderizadas de dist/ y el BFF (/api) en un solo proceso Node.
// Todo se configura con variables de entorno (.env, ver .env.example):
//   HOST, PORT, CRIS_STATIC_DIR, CRIS_METRIK_URL, CRIS_COLLAB_URL, CRIS_ADMIN_TOKEN, CRIS_PHOTOS_DIR,
//   BLOB_* (opcional, Vercel Blob en vez de disco).
// Detrás de nginx/IIS/Apache también funciona: basta con hacer proxy de todo al PORT.
import fs from 'node:fs';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import { createPublicApi } from './public-api.ts';
import { storeOptionsFromEnv } from './stores.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
const COMPRESSIBLE = /\.(html|js|css|json|xml|txt|svg)$/;

// Compresión hecha UNA vez por archivo y guardada en memoria: Brotli (≈20 % menos que gzip en JS/CSS/HTML)
// y gzip para navegadores sin br. dist/ no cambia mientras corre el proceso; si cambia (build nuevo), la
// fecha del archivo invalida la entrada. Mientras no está lista, se responde con gzip al vuelo (como antes).
const brotli = promisify(zlib.brotliCompress);
const gzipAsync = promisify(zlib.gzip);
const packed = new Map<string, { mtime: number; br: Buffer; gz: Buffer }>();
const packing = new Set<string>();

function pack(file: string, mtime: number) {
  if (packing.has(file)) return;
  packing.add(file);
  void fs.promises
    .readFile(file)
    .then(async (raw) => {
      const [br, gz] = await Promise.all([
        brotli(raw, {
          params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
            [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
          },
        }),
        gzipAsync(raw, { level: 9 }),
      ]);
      packed.set(file, { mtime, br, gz });
    })
    .catch(() => undefined) // sin caché: se sigue sirviendo con gzip al vuelo
    .finally(() => packing.delete(file));
}

/** Carga .env si existe (las variables del sistema tienen prioridad). */
function loadDotEnv(file = '.env') {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || line.trimStart().startsWith('#')) continue;
    const value = m[2]!.replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]!] === undefined) process.env[m[1]!] = value;
  }
}

/**
 * /news-api/* -> backend de noticias (/api/*): mismo origen para el navegador, así la cookie de sesión
 * (HttpOnly, SameSite=Lax) funciona sin CORS. Se reenvían método, cuerpo y cabeceras (incl. Cookie y CSRF).
 */
function proxyNews(req: IncomingMessage, res: ServerResponse) {
  const base = (process.env.CRIS_NEWS_API_URL || 'http://localhost:8005').replace(/\/+$/, '');
  const target = new URL(base + (req.url ?? '').replace(/^\/news-api/, '/api'));
  const upstream = (target.protocol === 'https:' ? https : http).request(
    target,
    {
      method: req.method,
      // IP real del lector para el backend (límite de intentos y visitantes únicos de la analítica).
      // El backend solo la cree si se inicia con --proxy-headers --forwarded-allow-ips=<IP de este proceso>.
      headers: {
        ...req.headers,
        host: target.host,
        'x-forwarded-for': [req.headers['x-forwarded-for'], req.socket.remoteAddress]
          .filter(Boolean)
          .join(', '),
      },
    },
    (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    },
  );
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ detail: 'El servidor de noticias no responde.' }));
  });
  req.pipe(upstream);
}

/** Equivale a `try_files $uri $uri/index.html $uri.html` de nginx, sin salir de la carpeta. */
function resolveStatic(root: string, urlPath: string): string | null {
  let rel: string;
  try {
    rel = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const base = path.resolve(root, '.' + path.posix.normalize(rel));
  if (base !== root && !base.startsWith(root + path.sep)) return null; // ../ fuera de dist
  for (const candidate of [base, path.join(base, 'index.html'), base + '.html']) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      /* siguiente */
    }
  }
  return null;
}

export function createSiteServer({
  staticDir,
  api,
  basePath = '',
}: {
  staticDir: string;
  api: (req: IncomingMessage, res: ServerResponse, next?: () => void) => unknown;
  /** Subruta (CRIS_BASE_PATH, p. ej. /investigacion): se acepta con o sin ella, quite o no el proxy el prefijo. */
  basePath?: string;
}) {
  const base = basePath.replace(/^\/*/, '/').replace(/\/+$/, '');
  const root = path.resolve(staticDir);
  if (!fs.existsSync(path.join(root, 'index.html')))
    throw new Error(`No existe ${root}/index.html: ejecuta primero "npm run build".`);
  // Precompresión en segundo plano (hilos de zlib, no bloquea): la primera visita ya recibe Brotli.
  for (const rel of fs.readdirSync(root, { recursive: true }) as string[]) {
    const file = path.join(root, rel);
    if (COMPRESSIBLE.test(file)) pack(file, fs.statSync(file).mtimeMs);
  }

  function sendFile(req: IncomingMessage, res: ServerResponse, file: string, status = 200) {
    const ext = path.extname(file).toLowerCase();
    res.statusCode = status;
    res.setHeader('Content-Type', TYPES[ext] ?? 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    // Archivos con hash de Vite: inmutables. HTML y demás: se revalidan en cada visita.
    const hashed = /[\\/]assets[\\/][^\\/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(file);
    res.setHeader('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'no-cache');
    if (req.method === 'HEAD') return res.end();
    const accept = String(req.headers['accept-encoding'] ?? '');
    if (COMPRESSIBLE.test(ext)) {
      res.setHeader('Vary', 'Accept-Encoding');
      const mtime = fs.statSync(file).mtimeMs;
      const hit = packed.get(file);
      const wantsBr = /\bbr\b/.test(accept);
      if (hit?.mtime === mtime && (wantsBr || /\bgzip\b/.test(accept))) {
        const body = wantsBr ? hit.br : hit.gz;
        res.setHeader('Content-Encoding', wantsBr ? 'br' : 'gzip');
        res.setHeader('Content-Length', body.length);
        return res.end(body);
      }
      pack(file, mtime);
    }
    const gzip = COMPRESSIBLE.test(ext) && /\bgzip\b/.test(accept);
    if (gzip) {
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      fs.createReadStream(file).pipe(zlib.createGzip()).pipe(res);
    } else fs.createReadStream(file).pipe(res);
  }

  return http.createServer((req, res) => {
    if (
      base &&
      req.url &&
      (req.url === base || req.url.startsWith(`${base}/`) || req.url.startsWith(`${base}?`))
    )
      req.url = req.url.slice(base.length) || '/';
    const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (pathname.startsWith('/api/')) return void api(req, res);
    if (pathname.startsWith('/news-api/')) return void proxyNews(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      return res.end();
    }
    const file = resolveStatic(root, pathname);
    if (file) return sendFile(req, res, file);
    // Vistas que no se prerenderizan (admin, noticias): la app las resuelve en el navegador.
    if (/^\/(admin|noticias)(\/|$)/.test(pathname)) return sendFile(req, res, path.join(root, 'index.html'));
    const notFound = path.join(root, '404.html');
    return sendFile(req, res, fs.existsSync(notFound) ? notFound : path.join(root, 'index.html'), 404);
  });
}

if (import.meta.main) {
  loadDotEnv();
  const env = process.env;
  const host = env.HOST || '0.0.0.0';
  const port = Number(env.PORT) || 8080;
  const api = createPublicApi({
    compress: true,
    metrikUrl: env.CRIS_METRIK_URL || undefined,
    collabUrl: env.CRIS_COLLAB_URL || undefined,
    orcidUrl: env.CRIS_ORCID_URL || undefined,
    newsApiUrl: env.CRIS_NEWS_API_URL || undefined,
    adminToken: env.CRIS_ADMIN_TOKEN || undefined,
    ...storeOptionsFromEnv(env),
  });
  createSiteServer({ staticDir: env.CRIS_STATIC_DIR || 'dist', api, basePath: env.CRIS_BASE_PATH }).listen(
    port,
    host,
    () => {
      console.log(`CRIS Unisimón en http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
      console.log(`  Datos: ${env.CRIS_METRIK_URL || 'Metri-K (por defecto)'}`);
      console.log(
        `  Fotos: ${env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID ? 'Vercel Blob' : env.CRIS_PHOTOS_DIR || 'data/photos'}`,
      );
      if (!env.CRIS_ADMIN_TOKEN) console.log('  Aviso: sin CRIS_ADMIN_TOKEN, /admin no puede guardar.');
    },
  );
}
