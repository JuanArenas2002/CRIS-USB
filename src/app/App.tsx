import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@/i18n'; // inicializa i18next una sola vez (cliente, prerender y tests)
import type { AuthorQueries } from '@/application/authors/author-queries';
import type { CenterQueries } from '@/application/centers/center-queries';
import type { GroupQueries } from '@/application/groups/group-queries';
import type { PublicationQueries } from '@/application/publications/publication-queries';
import type { ProjectQueries } from '@/application/projects/project-queries';
import type { RelationQueries } from '@/application/relations/relation-queries';
import { ApiError } from '@/infrastructure/http/api-client';
import { RootLayout } from '@/presentation/components/layout/RootLayout';
import { AuthorQueriesContext } from '@/presentation/hooks/use-authors';
import { CenterQueriesContext } from '@/presentation/hooks/use-centers';
import { GroupQueriesContext } from '@/presentation/hooks/use-groups';
import { PublicationQueriesContext } from '@/presentation/hooks/use-publications';
import { ProjectQueriesContext } from '@/presentation/hooks/use-projects';
import { RelationQueriesContext } from '@/presentation/hooks/use-relations';
import { RelationsPage } from '@/presentation/pages/RelationsPage';
import { ProjectPage } from '@/presentation/pages/ProjectPage';
import { ProjectsPage } from '@/presentation/pages/ProjectsPage';
import { CenterPage } from '@/presentation/pages/CenterPage';
import { CentersPage } from '@/presentation/pages/CentersPage';
import { GroupsPage } from '@/presentation/pages/GroupsPage';
import { GroupPage } from '@/presentation/pages/GroupPage';
import { ProductsPage } from '@/presentation/pages/ProductsPage';
import { HeadCollectorContext } from '@/presentation/hooks/use-document-metadata';
import { AuthorPage } from '@/presentation/pages/AuthorPage';
import { DirectoryPage } from '@/presentation/pages/DirectoryPage';
import { HomePage } from '@/presentation/pages/HomePage';
import { NotFoundPage } from '@/presentation/pages/NotFoundPage';
import { ComingSoonPage } from '@/presentation/pages/ComingSoonPage';
import { NAV_ITEMS } from '@/shared/navigation';
import type { PageMeta } from '@/shared/seo';

// Panel de noticias (incluye el editor TipTap): carga diferida, el portal público no descarga el editor.
const AdminNewsPage = lazy(() =>
  import('@/presentation/pages/AdminNewsPage').then((m) => ({ default: m.AdminNewsPage })),
);

// Vistas que no se prerenderizan (admin ocultas, privacidad, noticias): carga diferida, fuera del bundle de todas las
// páginas públicas. El prerender usa renderToString (no espera Suspense): NO diferir páginas prerenderizadas.
const AdminPortalPage = lazy(() =>
  import('@/presentation/pages/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage })),
);
const AdminCentersPage = lazy(() =>
  import('@/presentation/pages/AdminCentersPage').then((m) => ({ default: m.AdminCentersPage })),
);
const AdminProjectPhotosPage = lazy(() =>
  import('@/presentation/pages/AdminProjectPhotosPage').then((m) => ({ default: m.AdminProjectPhotosPage })),
);
const AdminPhotosPage = lazy(() =>
  import('@/presentation/pages/AdminPhotosPage').then((m) => ({ default: m.AdminPhotosPage })),
);
const AdminRankingPage = lazy(() =>
  import('@/presentation/pages/AdminRankingPage').then((m) => ({ default: m.AdminRankingPage })),
);
const AdminPublicationsPage = lazy(() =>
  import('@/presentation/pages/AdminPublicationsPage').then((m) => ({ default: m.AdminPublicationsPage })),
);
const PrivacyPage = lazy(() =>
  import('@/presentation/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
);

// Noticias (portada y detalle): se piden al backend en el navegador, no se prerenderizan. Fuera del bundle
// inicial, pero se precargan cuando el navegador queda libre: al hacer clic ya están descargadas.
const loadNewsHome = () => import('@/presentation/pages/NewsHomePage');
const loadNews = () => import('@/presentation/pages/NewsPage');
const NewsHomePage = lazy(() => loadNewsHome().then((m) => ({ default: m.NewsHomePage })));
const NewsPage = lazy(() => loadNews().then((m) => ({ default: m.NewsPage })));

function usePrefetchNews() {
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => void Promise.all([loadNewsHome(), loadNews()]).catch(() => undefined));
    return () => cancel(id);
  }, []);
}

const deferred = (page: ReactNode) => (
  <Suspense fallback={<p className="container-page py-10 text-body-md text-neutral-muted">Cargando…</p>}>
    {page}
  </Suspense>
);

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // ponytail: una petición por consulta; el admin invalida al cambiar datos y la hidratación refresca.
        staleTime: 10 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        // 4xx no se arregla reintentando; red/5xx sí, hasta 2 veces.
        retry: (count, err) =>
          !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
      },
    },
  });
}

interface ProvidersProps {
  queryClient: QueryClient;
  queries: AuthorQueries;
  groups: GroupQueries;
  centers: CenterQueries;
  publications: PublicationQueries;
  projects: ProjectQueries;
  relations: RelationQueries;
  /** Solo en prerender: recibe los metadatos de la página renderizada. */
  onHead?: (meta: PageMeta) => void;
  children: ReactNode;
}

export function AppProviders({
  queryClient,
  queries,
  groups,
  centers,
  publications,
  projects,
  relations,
  onHead,
  children,
}: ProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthorQueriesContext.Provider value={queries}>
        <GroupQueriesContext.Provider value={groups}>
          <CenterQueriesContext.Provider value={centers}>
            <PublicationQueriesContext.Provider value={publications}>
              <ProjectQueriesContext.Provider value={projects}>
                <RelationQueriesContext.Provider value={relations}>
                  <HeadCollectorContext.Provider value={onHead ?? null}>
                    {children}
                  </HeadCollectorContext.Provider>
                </RelationQueriesContext.Provider>
              </ProjectQueriesContext.Provider>
            </PublicationQueriesContext.Provider>
          </CenterQueriesContext.Provider>
        </GroupQueriesContext.Provider>
      </AuthorQueriesContext.Provider>
    </QueryClientProvider>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Con llaves: en Chrome reciente scrollTo devuelve una Promise y React la tomaría como cleanup.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  usePrefetchNews();
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<RootLayout />}>
          <Route index element={<HomePage />} />
          <Route path="investigadores" element={<DirectoryPage />} />
          <Route path="investigadores/:slug" element={<AuthorPage />} />
          <Route path="grupos" element={<GroupsPage />} />
          <Route path="grupos/:slug" element={<GroupPage />} />
          <Route path="centros" element={<CentersPage />} />
          <Route path="centros/:slug" element={<CenterPage />} />
          <Route path="proyectos" element={<ProjectsPage />} />
          <Route path="proyectos/:slug" element={<ProjectPage />} />
          <Route path="productos" element={<ProductsPage />} />
          <Route path="relacionamiento" element={<RelationsPage />} />
          <Route path="noticias" element={deferred(<NewsHomePage />)} />
          <Route path="noticias/:slug" element={deferred(<NewsPage />)} />
          <Route path="privacidad" element={deferred(<PrivacyPage />)} />
          {/* Vista oculta: fuera del menú, noindex y bloqueada en robots.txt. */}
          <Route path="admin/fotos" element={deferred(<AdminPhotosPage />)} />
          <Route path="admin/centros" element={deferred(<AdminCentersPage />)} />
          <Route path="admin/proyectos/fotos" element={deferred(<AdminProjectPhotosPage />)} />
          <Route path="admin/ranking" element={deferred(<AdminRankingPage />)} />
          <Route path="admin/produccion" element={deferred(<AdminPublicationsPage />)} />
          {NAV_ITEMS.filter((i) => !i.ready).map((i) => (
            <Route key={i.to} path={i.to} element={<ComingSoonPage item={i} />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        {/* Administración del proyecto: armazón propio, mismo login (IAM de noticias). Sin prerender. */}
        <Route path="admin/portal/*" element={deferred(<AdminPortalPage />)} />
        {/* Panel de noticias: aplicación con su propio armazón (barra superior + navegación lateral). */}
        <Route
          path="admin/noticias/*"
          element={
            <Suspense
              fallback={<p className="container-page py-10 text-body-md text-neutral-muted">Cargando…</p>}
            >
              <AdminNewsPage />
            </Suspense>
          }
        />
      </Routes>
    </>
  );
}
