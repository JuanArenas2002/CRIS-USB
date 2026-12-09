import { Suspense, lazy, type ReactNode } from 'react';
import { Loading } from '../news-admin/ui';
import { ComponentDetailView } from './ComponentDetailView';
import { ComponentsView } from './ComponentsView';
import { PortalAuditView } from './PortalAuditView';
import { PORTAL_ROOT } from './portal-queries';
import { PublishView } from './PublishView';
import { SourcesView } from './SourcesView';
import { SummaryView } from './SummaryView';

// Arrastra todos los esquemas Zod de los endpoints: carga diferida para no frenar la carga del panel.
const StructuresView = lazy(() => import('./StructuresView').then((m) => ({ default: m.StructuresView })));
// Arrastra el catálogo i18n completo (es): también diferida.
const ContentView = lazy(() => import('./ContentView').then((m) => ({ default: m.ContentView })));

/**
 * Vistas del portal (rutas relativas a /admin/portal). Para añadir una vista: una entrada aquí
 * (con su ítem de menú) y, si el permiso difiere, el filtro correspondiente.
 */
export const PORTAL_VIEWS: {
  path: string;
  label: string;
  icon: string;
  element: ReactNode;
  /** Sin ítem de menú (rutas de detalle). */
  hidden?: boolean;
}[] = [
  { path: '', label: 'Resumen', icon: 'insights', element: <SummaryView /> },
  { path: 'fuentes', label: 'Fuentes', icon: 'public', element: <SourcesView /> },
  {
    path: 'estructuras',
    label: 'Estructuras JSON',
    icon: 'grid_view',
    element: (
      <Suspense fallback={<Loading />}>
        <StructuresView />
      </Suspense>
    ),
  },
  { path: 'componentes', label: 'Componentes', icon: 'analytics', element: <ComponentsView /> },
  {
    path: 'componentes/:id',
    label: 'Detalle del componente',
    icon: 'analytics',
    element: <ComponentDetailView />,
    hidden: true,
  },
  {
    path: 'contenido',
    label: 'Contenido',
    icon: 'edit_note',
    element: (
      <Suspense fallback={<Loading />}>
        <ContentView />
      </Suspense>
    ),
  },
  { path: 'publicacion', label: 'Publicación', icon: 'upload', element: <PublishView /> },
  { path: 'auditoria', label: 'Auditoría del portal', icon: 'history', element: <PortalAuditView /> },
];

/** Ítems del menú lateral del grupo «Portal» (el Resumen es el índice y solo se activa en su ruta exacta). */
export const PORTAL_NAV = PORTAL_VIEWS.filter((v) => !v.hidden).map((v) => ({
  to: v.path ? `${PORTAL_ROOT}/${v.path}` : PORTAL_ROOT,
  label: v.label,
  icon: v.icon,
  end: v.path === '',
}));
