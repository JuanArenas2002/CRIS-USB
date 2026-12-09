import { diffConfig } from '@/domain/ui-config/ui-config';
import { usePortalConfig } from './portal-queries';

/** Aviso del menú: cuántos cambios del borrador faltan por publicar (nada si no hay). */
export function PendingBadge() {
  const { data } = usePortalConfig();
  const pending = data ? diffConfig(data.published, data.draft).length : 0;
  if (pending === 0) return null;
  const label = pending === 1 ? '1 cambio sin publicar' : `${pending} cambios sin publicar`;
  return (
    <span
      title={label}
      className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1.5 text-label-sm font-bold text-white"
    >
      <span aria-hidden="true">{pending}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
