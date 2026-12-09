import { Navigate, Route, Routes } from 'react-router';
import { hasNewsAccess, type NewsPermissions } from '@/infrastructure/news/news-auth';
import { AdminApp, type NavGroup } from './admin-shell/AdminApp';
import { AccountView } from './news-admin/AccountView';
import { AnalyticsView, NewsAnalyticsView } from './news-admin/AnalyticsView';
import { AuditView } from './news-admin/AuditView';
import { NewsEditorView } from './news-admin/NewsEditorView';
import { NewsListView } from './news-admin/NewsListView';
import { OrganizationView } from './news-admin/OrganizationView';
import { PermissionsView } from './news-admin/PermissionsView';
import { RolesView } from './news-admin/RolesView';
import { UserDetailView } from './news-admin/UserDetailView';
import { TemplatesView } from './news-admin/TemplatesView';
import { UsersView } from './news-admin/UsersView';
import { ROOT, useAdminSession } from './news-admin/ui';

/**
 * Vista oculta (fuera del menú, noindex, bloqueada en robots.txt): panel del módulo de noticias.
 * Autenticación y permisos los decide el backend (sesión por cookie HttpOnly + CSRF; RBAC con alcance);
 * la UI solo oculta lo que el usuario no puede usar.
 */
export function AdminNewsPage() {
  return (
    <AdminApp
      root={ROOT}
      brandTitle="Noticias científicas"
      brandSubtitle="Panel de administración"
      frameTitle="Panel de noticias"
      metaTitle="Noticias"
      metaDescription="Administración interna de noticias institucionales."
      navGroups={newsNav}
      routes={<NewsRoutes />}
      oneTimeLinks
    />
  );
}

const newsNav = (can: (code: string) => boolean, permissions: NewsPermissions): NavGroup[] => {
  const news = hasNewsAccess(permissions);
  return [
    {
      label: 'Contenido',
      items: [
        { to: ROOT, label: 'Noticias', icon: 'newspaper', show: news, end: true },
        { to: `${ROOT}/estadisticas`, label: 'Estadísticas', icon: 'insights', show: can('news.analytics') },
        { to: `${ROOT}/dependencias`, label: 'Dependencias', icon: 'apartment', show: true },
        {
          to: `${ROOT}/plantillas`,
          label: 'Plantillas',
          icon: 'grid_view',
          show: can('news.manage_templates'),
        },
      ],
    },
    {
      label: 'Administración',
      items: [
        { to: `${ROOT}/usuarios`, label: 'Usuarios', icon: 'group', show: can('users.view') },
        {
          to: `${ROOT}/roles`,
          label: 'Roles',
          icon: 'badge',
          show: can('roles.view') || can('users.manage_roles'),
        },
        {
          to: `${ROOT}/permisos`,
          label: 'Permisos',
          icon: 'verified_user',
          show: can('permissions.view') || can('roles.manage'),
        },
        { to: `${ROOT}/auditoria`, label: 'Auditoría', icon: 'history', show: can('audit.view') },
      ],
    },
    {
      label: 'Cuenta',
      items: [{ to: `${ROOT}/mi-cuenta`, label: 'Mi cuenta', icon: 'person', show: true }],
    },
  ];
};

/** Rutas internas del panel (ya con sesión). */
function NewsRoutes() {
  const { permissions, can } = useAdminSession();
  const news = hasNewsAccess(permissions);
  return (
    <Routes>
      <Route index element={news ? <NewsListView /> : <NoNewsAccess />} />
      <Route path="nueva" element={news ? <NewsEditorView /> : <NoNewsAccess />} />
      <Route path=":newsId" element={news ? <NewsEditorView /> : <NoNewsAccess />} />
      <Route
        path="estadisticas"
        element={can('news.analytics') ? <AnalyticsView /> : <NoAnalyticsAccess />}
      />
      <Route
        path=":newsId/estadisticas"
        element={can('news.analytics') ? <NewsAnalyticsView /> : <NoAnalyticsAccess />}
      />
      <Route path="dependencias" element={<OrganizationView />} />
      <Route path="plantillas" element={<TemplatesView />} />
      <Route path="usuarios" element={<UsersView />} />
      <Route path="usuarios/:userId" element={<UserDetailView />} />
      <Route path="roles" element={<RolesView />} />
      <Route path="permisos" element={<PermissionsView />} />
      <Route path="auditoria" element={<AuditView />} />
      <Route path="mi-cuenta" element={<AccountView />} />
      <Route path="*" element={<Navigate to={ROOT} replace />} />
    </Routes>
  );
}

function NoAnalyticsAccess() {
  return (
    <p
      className="rounded-xl border border-border-subtle bg-surface-container-lowest p-6 text-body-md text-on-surface"
      role="alert"
    >
      Tu cuenta no tiene el permiso para ver estadísticas de noticias (news.analytics).
    </p>
  );
}

function NoNewsAccess() {
  return (
    <p
      className="rounded-xl border border-border-subtle bg-surface-container-lowest p-6 text-body-md text-on-surface"
      role="alert"
    >
      Tu cuenta no tiene permisos en el módulo de noticias. Pide a un administrador que te asigne un rol.
    </p>
  );
}
