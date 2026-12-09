import type { ReactNode } from 'react';
import { useComponentConfig } from '@/presentation/hooks/use-ui-config';

/** Oculta su contenido si el admin lo ocultó; si no, lo deja tal cual (sin envoltorio DOM). */
export function Configurable({ id, children }: { id: string; children: ReactNode }) {
  return useComponentConfig(id).visible ? <>{children}</> : null;
}
