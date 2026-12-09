import { useState, type ReactNode } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router';
import { BASE } from '@/shared/base';
import { Icon } from '@/presentation/components/ui/Icon';
import { errorText } from '@/infrastructure/news/news-http';
import type { NewsPermissions } from '@/infrastructure/news/news-auth';
import { useDocumentMetadata } from '@/presentation/hooks/use-document-metadata';
import { useNewsSession } from '@/presentation/hooks/use-news-session';
import {
  AcceptInvitationView,
  FirstPasswordView,
  ForgotView,
  LinkMicrosoftView,
  LoginForm,
  ResetView,
  VerifyEmailView,
} from '../news-admin/AuthViews';
// ponytail: las piezas visuales compartidas (Button, contexto de sesión) siguen viviendo en news-admin/ui.tsx.
import { AdminSessionContext, Button, useAdminSession } from '../news-admin/ui';

export type NavItem = {
  to: string;
  label: string;
  icon: string;
  show: boolean;
  end?: boolean;
  /** Aviso a la derecha del ítem (p. ej. un contador); null = sin aviso. */
  badge?: ReactNode;
};
export type NavGroup = { label: string; items: NavItem[] };

export interface AdminAppProps {
  /** Ruta base del panel (p. ej. '/admin/noticias'). */
  root: string;
  /** Marca: nombre del producto y subtítulo. */
  brandTitle: string;
  brandSubtitle: string;
  /** Título (h1) de las pantallas sin sesión. */
  frameTitle: string;
  /** Metadatos del documento (siempre noindex). */
  metaTitle: string;
  metaDescription: string;
  /** Grupos del menú lateral; se filtran los ítems con `show: false` y los grupos vacíos. */
  navGroups: (can: (code: string) => boolean, permissions: NewsPermissions) => NavGroup[];
  /** Rutas internas (se montan dentro del armazón, ya con sesión). */
  routes: ReactNode;
  /** Monta los enlaces de un solo uso (olvidé, restablecer…): solo el panel al que apuntan los correos. */
  oneTimeLinks?: boolean;
}

/** Enlaces de un solo uso (llegan por correo): se ven con el título del panel, no con la pantalla de login. */
const ONE_TIME_VIEWS = [
  'olvide',
  'restablecer',
  'aceptar-invitacion',
  'verificar-correo',
  'vincular-microsoft',
];

/**
 * Panel de administración genérico: gating de sesión (login, primer cambio de contraseña, estados) y armazón
 * (barra superior + navegación lateral). Autenticación y permisos los decide el backend (IAM de noticias).
 */
export function AdminApp(props: AdminAppProps) {
  const { root, frameTitle, navGroups, routes, oneTimeLinks = false } = props;
  useDocumentMetadata({
    title: props.metaTitle,
    description: props.metaDescription,
    path: root,
    noindex: true,
  });
  const { user, permissions, providers, login, logout } = useNewsSession();
  const microsoft = !!providers.data?.microsoft;
  const { pathname } = useLocation();
  const isLoginPath = !oneTimeLinks || !ONE_TIME_VIEWS.some((v) => pathname.startsWith(`${root}/${v}`));
  // El login trae su propia presentación; el resto de pantallas sin sesión llevan el título del panel.
  const titled = user.isPending || !!user.data || user.isError || !isLoginPath;
  const brand = <Brand root={root} title={props.brandTitle} subtitle={props.brandSubtitle} />;
  const frame = (children: ReactNode) => (
    <PublicFrame brand={brand} title={frameTitle} titled={titled}>
      {children}
    </PublicFrame>
  );

  return (
    <Routes>
      {oneTimeLinks && (
        <>
          {/* Enlaces de un solo uso que llegan por correo: no requieren sesión. */}
          <Route path="olvide" element={frame(<ForgotView />)} />
          <Route path="restablecer" element={frame(<ResetView />)} />
          <Route path="aceptar-invitacion" element={frame(<AcceptInvitationView microsoft={microsoft} />)} />
          <Route path="verificar-correo" element={frame(<VerifyEmailView />)} />
          <Route path="vincular-microsoft" element={frame(<LinkMicrosoftView microsoft={microsoft} />)} />
        </>
      )}
      <Route
        path="*"
        element={
          user.data && !user.data.must_change_password && permissions.data ? (
            <AdminSessionContext.Provider value={{ user: user.data, permissions: permissions.data }}>
              <Shell
                root={root}
                brand={brand}
                navGroups={navGroups}
                routes={routes}
                onLogout={() => logout.mutate()}
                loggingOut={logout.isPending}
              />
            </AdminSessionContext.Provider>
          ) : (
            frame(
              user.isPending ? (
                <p className="text-body-md text-neutral-muted" role="status">
                  Verificando sesión…
                </p>
              ) : user.isError ? (
                <p className="text-body-md text-error" role="alert">
                  {errorText(user.error)}
                </p>
              ) : !user.data ? (
                <LoginForm
                  microsoft={microsoft}
                  pending={login.isPending}
                  error={login.isError ? errorText(login.error) : undefined}
                  onSubmit={(email, password) => login.mutate({ email, password })}
                />
              ) : user.data.must_change_password ? (
                <FirstPasswordView onDone={() => void user.refetch()} onLogout={() => logout.mutate()} />
              ) : (
                <p className="text-body-md text-neutral-muted" role="status">
                  Cargando permisos…
                </p>
              ),
            )
          )
        }
      />
    </Routes>
  );
}

/** Marca del panel: logo + nombre del producto. */
function Brand({ root, title, subtitle }: { root: string; title: string; subtitle: string }) {
  return (
    <Link to={root} className="flex min-w-0 items-center gap-3">
      <img
        src={`${BASE}/assets/unisimon-logo.png`}
        alt="Universidad Simón Bolívar"
        className="h-7 w-auto shrink-0"
      />
      <span aria-hidden="true" className="hidden h-6 w-px bg-border-subtle sm:block" />
      <span className="hidden min-w-0 sm:block">
        <span className="block truncate text-label-md font-bold text-primary">{title}</span>
        <span className="block truncate text-label-sm text-neutral-muted">{subtitle}</span>
      </span>
    </Link>
  );
}

function PortalLink({ className = '' }: { className?: string }) {
  return (
    <Link
      to="/noticias"
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-label-md font-semibold text-on-surface-variant hover:bg-surface-cream-alt ${className}`}
    >
      <Icon name="public" className="text-[18px]" /> Ver portal
    </Link>
  );
}

/** Pantallas sin sesión (login, enlaces de un solo uso): barra simple y contenido centrado. */
function PublicFrame({
  brand,
  title,
  titled,
  children,
}: {
  brand: ReactNode;
  title: string;
  titled: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas-cream">
      <header className="flex h-admin-topbar items-center justify-between gap-4 border-b border-border-subtle bg-surface-container-lowest px-4 sm:px-6">
        {brand}
        <PortalLink />
      </header>
      <main id="contenido" className="w-full flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <div className="mx-auto w-full max-w-5xl">
          {titled && <h1 className="mb-6 text-title-lg font-bold tracking-tight text-on-surface">{title}</h1>}
          {children}
        </div>
      </main>
    </div>
  );
}

/**
 * Armazón del panel (app shell, patrón de Fluent 2 / Atlassian): barra superior fija, navegación lateral
 * agrupada por módulo (fija desde 1024 px; por debajo, panel desplegable) y área de trabajo con ancho máximo.
 */
function Shell({
  root,
  brand,
  navGroups,
  routes,
  onLogout,
  loggingOut,
}: {
  root: string;
  brand: ReactNode;
  navGroups: AdminAppProps['navGroups'];
  routes: ReactNode;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const { user, permissions, can } = useAdminSession();
  const [open, setOpen] = useState(false);
  const groups = navGroups(can, permissions)
    .map((g) => ({ ...g, items: g.items.filter((i) => i.show) }))
    .filter((g) => g.items.length);
  const initials = `${user.first_name[0] ?? ''}${user.last_name[0] ?? ''}`.toUpperCase();

  return (
    <div className="min-h-screen bg-canvas-cream">
      <a
        href="#contenido-panel"
        className="sr-only z-[60] rounded-lg bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <header className="fixed inset-x-0 top-0 z-40 flex h-admin-topbar print:hidden items-center gap-2 border-b border-border-subtle bg-surface-container-lowest px-2 sm:px-4 lg:px-6">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="panel-nav"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface hover:bg-surface-cream-alt lg:hidden"
        >
          <Icon name={open ? 'close' : 'menu'} className="text-[22px]" />
        </button>
        {brand}
        <div className="ml-auto flex items-center gap-2">
          <PortalLink className="max-sm:hidden" />
          <Link
            to={`${root}/mi-cuenta`}
            aria-label="Mi cuenta"
            title={`${user.first_name} ${user.last_name}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-container text-label-md font-bold text-on-primary hover:bg-secondary"
          >
            {initials}
          </Link>
        </div>
      </header>

      {open && (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 top-admin-topbar z-30 bg-surface-dark-forest/40 lg:hidden"
        />
      )}
      <aside
        id="panel-nav"
        className={`fixed top-admin-topbar bottom-0 left-0 z-30 flex w-admin-sidebar print:hidden flex-col border-r border-border-subtle bg-surface-container-lowest transition-transform duration-200 lg:visible lg:translate-x-0 ${
          open ? 'translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <nav aria-label="Secciones del panel" className="flex-1 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g.label} className="mb-5 last:mb-0">
              <p className="px-3 pb-1.5 text-label-sm font-bold tracking-wider text-neutral-muted uppercase">
                {g.label}
              </p>
              <ul className="flex flex-col gap-0.5">
                {g.items.map((t) => (
                  <li key={t.to}>
                    <NavLink
                      to={t.to}
                      end={t.end}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        `relative flex h-10 items-center gap-3 rounded-lg px-3 text-body-sm font-semibold transition-colors ${
                          isActive
                            ? 'bg-cta-sage text-primary before:absolute before:top-2 before:bottom-2 before:left-0 before:w-1 before:rounded-full before:bg-secondary'
                            : 'text-on-surface-variant hover:bg-surface-cream-alt hover:text-on-surface'
                        }`
                      }
                    >
                      <Icon name={t.icon} className="text-[20px]" />
                      {t.label}
                      {t.badge}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-border-subtle p-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cta-sage text-label-md font-bold text-primary"
            >
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label-md font-semibold text-on-surface">
                {user.first_name} {user.last_name}
              </span>
              <span className="block truncate text-label-sm text-neutral-muted">{user.email}</span>
            </span>
          </div>
          <Button onClick={onLogout} disabled={loggingOut} className="mt-3 w-full">
            {loggingOut ? 'Cerrando…' : 'Cerrar sesión'}
          </Button>
        </div>
      </aside>

      <main id="contenido-panel" tabIndex={-1} className="pt-admin-topbar lg:pl-admin-sidebar print:p-0">
        <div className="w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{routes}</div>
      </main>
    </div>
  );
}
