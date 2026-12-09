import { useTranslation } from 'react-i18next';
import { CONTACT_EMAIL } from '@/shared/contact';
import { Icon } from '@/presentation/components/ui/Icon';
import { useComponentConfig } from '@/presentation/hooks/use-ui-config';

export function ContactCta() {
  const { t } = useTranslation();
  const { visible } = useComponentConfig('layout.contact');
  if (!visible) return null;
  return (
    <section aria-labelledby="cta-title" className="w-full bg-cta-sage py-10 text-primary-container">
      <div className="container-page flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex max-w-2xl items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary">
            <Icon name="handshake" className="text-[26px]" />
          </span>
          <div>
            <h2 id="cta-title" className="text-headline-sm font-bold text-primary">
              {t('cta.title')}
            </h2>
            <p className="mt-0.5 text-body-md text-badge-sage-text">{t('cta.body')}</p>
          </div>
        </div>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-secondary px-6 text-label-md font-bold tracking-wide text-surface-container-lowest hover:bg-primary"
        >
          <Icon name="mail" className="text-[18px]" /> {t('cta.button')}
        </a>
      </div>
    </section>
  );
}
