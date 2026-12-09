import { createContext, useContext, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CATALOG_OPTIONS } from '@/domain/ui-config/options';
import { resolveComponent, type ResolvedComponent, type UiConfig } from '@/domain/ui-config/ui-config';
import { applyTextOverrides } from '@/i18n';

/** Quién entrega la config publicada. */
type UiConfigSource = (signal?: AbortSignal) => Promise<UiConfig>;

/**
 * null (por defecto) = no consultar nada: siempre valores originales. Así el prerender y las pruebas no
 * cambian; solo el navegador (entry-client) provee la fuente HTTP, después de hidratar.
 */
export const UiConfigSourceContext = createContext<UiConfigSource | null>(null);

/** Config publicada, o undefined si no hay fuente, aún no llega o falló (un error se ignora: valores originales). */
export function usePublishedUiConfig(): UiConfig | undefined {
  const source = useContext(UiConfigSourceContext);
  const { data } = useQuery({
    queryKey: ['ui-config'],
    queryFn: ({ signal }) => source!(signal),
    enabled: source !== null,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  return data;
}

export function useComponentConfig(id: string): ResolvedComponent {
  const config = usePublishedUiConfig();
  return resolveComponent(CATALOG_OPTIONS[id], config?.components[id]);
}

/** Consulta si un dato (clave de items) está activo; con items fixed el admin puede apagarlos todos. */
export function useShown(id: string): (key: string) => boolean {
  const { items } = useComponentConfig(id);
  return (k) => items.includes(k);
}

/** Aplica los reemplazos de texto publicados. Llamar una vez, en el layout del portal público. */
export function useTextOverrides() {
  const texts = usePublishedUiConfig()?.texts;
  useEffect(() => {
    if (texts) applyTextOverrides(texts);
  }, [texts]);
}
