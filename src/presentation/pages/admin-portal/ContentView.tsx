import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { COMPONENTS } from '@/domain/ui-config/catalog';
import { LANGS, MAX_TEXT_LENGTH, textKeysOf, type Lang } from '@/domain/ui-config/ui-config';
import es from '@/i18n/locales/es';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Loading,
  PageHeader,
  Pager,
  Select,
  TextArea,
} from '../news-admin/ui';
import { componentPath } from './ComponentsView';
import { WriteFeedback } from './ComponentDetailView';
import { flattenTexts, missingVariables, setText } from './draft-edit';
import { PORTAL_ROOT, canDo, norm, portalErrorText, usePortalConfig, useSaveDraft } from './portal-queries';

const PAGE = 25;
const LANG_NAME: Record<Lang, string> = { es: 'español', en: 'inglés', pt: 'portugués' };
const ES_TEXTS = flattenTexts(es);
const KEYS = [...textKeysOf(es)];
const NAMESPACES = [...new Set(KEYS.map((k) => k.slice(0, k.indexOf(':'))))];

/** Catálogos en/pt: se cargan bajo demanda (no pesan en el panel hasta que se abre Contenido). */
function useLocaleTexts(lang: 'en' | 'pt') {
  return useQuery({
    queryKey: ['portal-locale', lang],
    queryFn: async () => {
      const mod = lang === 'en' ? await import('@/i18n/locales/en') : await import('@/i18n/locales/pt');
      return flattenTexts(mod.default);
    },
    staleTime: Infinity,
    retry: false,
  });
}

const componentsUsing = (key: string) => COMPONENTS.filter((c) => c.texts?.some((p) => key.startsWith(p)));

type Originals = Record<Lang, { text: string | undefined; loading: boolean; error: boolean }>;

/** Contenido administrable: textos del sitio y su reemplazo por idioma en el borrador. */
export function ContentView() {
  const config = usePortalConfig();
  const en = useLocaleTexts('en');
  const pt = useLocaleTexts('pt');
  const [params, setParams] = useSearchParams();
  const prefix = params.get('prefijo') ?? '';
  const [q, setQ] = useState('');
  const [ns, setNs] = useState('');
  const [onlyReplaced, setOnlyReplaced] = useState(false);
  const [offset, setOffset] = useState(0);
  const canEdit = canDo(config.data, 'portal.edit');

  const draftTexts = config.data?.draft.texts;
  const replaced = (key: string) => LANGS.some((l) => draftTexts?.[l]?.[key] !== undefined);
  const needle = norm(q.trim());
  const filtered = useMemo(
    () =>
      KEYS.filter(
        (k) =>
          (!prefix || k.startsWith(prefix)) &&
          (!ns || k.startsWith(`${ns}:`)) &&
          (!onlyReplaced || LANGS.some((l) => draftTexts?.[l]?.[k] !== undefined)) &&
          (!needle || norm(`${k} ${ES_TEXTS[k] ?? ''} ${draftTexts?.es?.[k] ?? ''}`).includes(needle)),
      ),
    [prefix, ns, onlyReplaced, needle, draftTexts],
  );
  const page = filtered.slice(offset, offset + PAGE);
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setOffset(0);
    };
  const originalsOf = (key: string): Originals => ({
    es: { text: ES_TEXTS[key], loading: false, error: false },
    en: { text: en.data?.[key], loading: en.isPending, error: en.isError },
    pt: { text: pt.data?.[key], loading: pt.isPending, error: pt.isError },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: 'Portal', to: PORTAL_ROOT }]}
        title="Contenido"
        description="Textos del sitio público. Un reemplazo sustituye al original en ese idioma; sin reemplazo se usa el original del código."
        meta={<Badge tone="warn">Contenido administrable</Badge>}
      />
      {config.isError && (
        <p role="alert" className="text-body-md text-error">
          {portalErrorText(config.error)}
        </p>
      )}
      <Card title="Filtros">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Buscar por clave o texto">
            <Input type="search" value={q} onChange={(e) => reset(setQ)(e.target.value)} />
          </Field>
          <Field label="Namespace">
            <Select
              value={ns}
              empty="Todos"
              onChange={(e) => reset(setNs)(e.target.value)}
              options={NAMESPACES.map((n) => ({ value: n, label: n }))}
            />
          </Field>
          <label className="flex items-end gap-2 pb-2 text-body-sm">
            <input
              type="checkbox"
              checked={onlyReplaced}
              onChange={(e) => reset(setOnlyReplaced)(e.target.checked)}
            />
            Solo reemplazados
          </label>
        </div>
        {prefix && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-body-sm">
            Prefijo: <code>{prefix}</code>
            <Button
              onClick={() => {
                setParams({});
                setOffset(0);
              }}
            >
              Quitar prefijo
            </Button>
          </p>
        )}
      </Card>

      <p role="status" className="text-label-md text-neutral-muted">
        {filtered.length} de {KEYS.length} textos
      </p>
      {config.isPending && <Loading />}
      {filtered.length === 0 && !config.isPending && (
        <p className="text-body-sm text-neutral-muted">Ningún texto coincide con los filtros.</p>
      )}
      <ul className="flex flex-col gap-4">
        {page.map((key) => (
          <TextRow
            key={key}
            textKey={key}
            originals={originalsOf(key)}
            draft={draftTexts}
            replaced={replaced(key)}
            canEdit={canEdit && !config.isPending}
          />
        ))}
      </ul>
      <Pager total={filtered.length} limit={PAGE} offset={offset} onChange={setOffset} />
    </div>
  );
}

function TextRow({
  textKey,
  originals,
  draft,
  replaced,
  canEdit,
}: {
  textKey: string;
  originals: Originals;
  draft: Partial<Record<Lang, Record<string, string>>> | undefined;
  replaced: boolean;
  canEdit: boolean;
}) {
  const saved = (l: Lang) => draft?.[l]?.[textKey] ?? '';
  const [vals, setVals] = useState<Record<Lang, string>>({
    es: saved('es'),
    en: saved('en'),
    pt: saved('pt'),
  });
  const w = useSaveDraft();
  const users = componentsUsing(textKey);
  const dirty = LANGS.filter((l) => vals[l] !== saved(l));

  return (
    <li>
      <article
        aria-label={textKey}
        className="rounded-xl border border-border-subtle bg-surface-container-lowest p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-label-md font-semibold">
            <code>{textKey}</code>
          </h2>
          {replaced && <Badge tone="warn">Reemplazado en borrador</Badge>}
        </div>
        {users.length > 0 && (
          <p className="mt-1 text-label-sm text-neutral-muted">
            Lo usan:{' '}
            {users.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ', '}
                <Link to={componentPath(c.id)} className="text-secondary hover:underline">
                  {c.name}
                </Link>
              </span>
            ))}
          </p>
        )}
        <div className="mt-3 grid gap-4 lg:grid-cols-3">
          {LANGS.map((l) => {
            const o = originals[l];
            const missing = vals[l].trim() && o.text ? missingVariables(o.text, vals[l]) : [];
            return (
              <div key={l} className="flex min-w-0 flex-col gap-2">
                <div>
                  <p className="text-label-md text-neutral-muted">Original ({l})</p>
                  <p className="text-body-sm">
                    {o.loading ? 'Cargando…' : o.error ? 'No se pudo cargar el original.' : (o.text ?? '—')}
                  </p>
                </div>
                {canEdit ? (
                  <Field label={`Reemplazo en ${LANG_NAME[l]}`} hint="Vacío = sin reemplazo">
                    <TextArea
                      value={vals[l]}
                      maxLength={MAX_TEXT_LENGTH}
                      onChange={(e) => setVals({ ...vals, [l]: e.target.value })}
                    />
                  </Field>
                ) : (
                  saved(l) && (
                    <p className="text-body-sm">
                      <span className="text-label-md text-neutral-muted">Reemplazo en borrador ({l}): </span>
                      {saved(l)}
                    </p>
                  )
                )}
                {missing.length > 0 && (
                  <p className="text-label-sm text-primary">
                    Aviso: el reemplazo omite {missing.map((v) => `{{${v}}}`).join(', ')} del original.
                  </p>
                )}
              </div>
            );
          })}
        </div>
        {canEdit && (
          <div className="mt-3 flex flex-col gap-2">
            <div>
              <Button
                variant="primary"
                disabled={w.busy || dirty.length === 0}
                onClick={() =>
                  void w.save((d) => dirty.reduce((acc, l) => setText(acc, l, textKey, vals[l]), d))
                }
              >
                Guardar en borrador
              </Button>
            </div>
            <WriteFeedback status={w.status} />
          </div>
        )}
      </article>
    </li>
  );
}
