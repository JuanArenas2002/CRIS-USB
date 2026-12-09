import { Navigate, Route, Routes } from 'react-router';
import { AdminApp, type NavGroup } from './admin-shell/AdminApp';
import { PendingBadge } from './admin-portal/PendingBadge';
import { PORTAL_NAV, PORTAL_VIEWS } from './admin-portal/PortalRoutes';
import { PORTAL_ROOT } from './admin-portal/portal-queries';
import { AccountView } from './news-admin/AccountView';
import { useAdminSession } from './news-admin/ui';

/**
 * Panel de administración del proyecto (vista oculta, noindex): mismo login que el panel de noticias (IAM y
 * cookie compartidos). Las herramientas enlazan a páginas /admin que tienen su propia autenticación.
 */
const TOOLS = [
  { to: '/admin/fotos', label: 'Fotos de investigadores', icon: 'add_photo_alternate' },
  { to: '/admin/centros', label: 'Centros', icon: 'corporate_fare' },
  { to: '/admin/proyectos/fotos', label: 'Fotos de proyectos', icon: 'image' },
  { to: '/admin/ranking', label: 'Ranking', icon: 'military_tech' },
  { to: '/admin/produccion', label: 'Producción', icon: 'description' },
  { to: '/admin/noticias', label: 'Panel de noticias', icon: 'newspaper' },
];

const portalNav = (can: (code: string) => boolean): NavGroup[] => [
  {
    label: 'Portal',
    items: PORTAL_NAV.map((i) => ({
      ...i,
      show: can('portal.view'),
      badge: i.to === `${PORTAL_ROOT}/publicacion` ? <PendingBadge /> : null,
    })),
  },
  { label: 'Herramientas', items: TOOLS.map((t) => ({ ...t, show: true })) },
  {
    label: 'Cuenta',
    items: [{ to: `${PORTAL_ROOT}/mi-cuenta`, label: 'Mi cuenta', icon: 'person', show: true }],
  },
];

export function AdminPortalPage() {
  return (
    <AdminApp
      root={PORTAL_ROOT}
      brandTitle="Administración del proyecto"
      brandSubtitle="CRIS Unisimón"
      frameTitle="Administración del proyecto"
      metaTitle="Administración del proyecto"
      metaDescription="Administración interna del proyecto CRIS Unisimón."
      navGroups={portalNav}
      routes={<PortalAppRoutes />}
    />
  );
}

function PortalAppRoutes() {
  const { can } = useAdminSession();
  const allowed = can('portal.view');
  return (
    <Routes>
      <Route path="mi-cuenta" element={<AccountView />} />
      {PORTAL_VIEWS.map((v) =>
        v.path ? (
          <Route key={v.path} path={v.path} element={allowed ? v.element : <NoPortalAccess />} />
        ) : (
          <Route key="index" index element={allowed ? v.element : <NoPortalAccess />} />
        ),
      )}
      <Route path="*" element={<Navigate to={PORTAL_ROOT} replace />} />
    </Routes>
  );
}

function NoPortalAccess() {
  return (
    <p
      className="rounded-xl border border-border-subtle bg-surface-container-lowest p-6 text-body-md text-on-surface"
      role="alert"
    >
      Tu cuenta no tiene el permiso portal.view, necesario para consultar y administrar el portal. Las
      herramientas del menú siguen disponibles; pide a un administrador que te asigne un rol con ese permiso.
    </p>
  );
}
