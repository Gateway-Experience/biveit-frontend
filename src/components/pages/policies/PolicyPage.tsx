import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

import TextWithBlanks from 'src/components/common/TextWithBlanks';
import type { Policy } from 'src/components/pages/policies/policies';
import { getCompanyTextValues } from 'src/services/company';
import { ARE_POLICIES_FINAL } from 'src/utils/constants';

// Bump this whenever one of the policies changes. A fixed date (not "today") so the page doesn't claim a fresh update on
// every visit. Month is 0-based.
const LAST_UPDATED = new Date(2026, 11, 19);

// Original purpose: one of POLICIES as a page, laid out like the Terms and the Privacy Policy.
export default function PolicyPage({ policy }: { policy: Policy }) {
  const { t, i18n } = useTranslation();
  const textValues = { ...getCompanyTextValues(t, i18n.resolvedLanguage), date: LAST_UPDATED.toLocaleDateString(i18n.resolvedLanguage) };
  const keyPrefix = `policy_${policy.id}`;

  return (
    <div data-page={`policy-${policy.id}`} className='mx-auto max-w-3xl py-4'>
      {!ARE_POLICIES_FINAL && (
        <p className='mb-6 rounded-xl border border-dashed p-3 text-sm' data-component='policy-draft-note'>{t('policy_draft_note')}</p>
      )}
      <h1 className='mb-4 font-heading text-3xl font-bold tracking-[-0.03em]'>{t(`${keyPrefix}_title`)}</h1>
      <p className='mb-6 text-muted-foreground'>{t('privacy_policy_last_update', textValues)}</p>
      <p className='mb-6'>{t(`${keyPrefix}_intro`, textValues)}</p>
      {policy.sections.map(section => (
        <section key={section.id} data-sectionid={section.id} className='mb-6'>
          <h2 className='mb-2 text-xl font-semibold'>{t(`${keyPrefix}_${section.id}_title`)}</h2>
          <p className='whitespace-pre-line'><TextWithBlanks>{t(`${keyPrefix}_${section.id}_body`, textValues)}</TextWithBlanks></p>
          {section.link && (
            <Link to={section.link.to} className='mt-2 inline-block font-medium text-brand-strong underline underline-offset-3'>
              {t(section.link.labelKey)}
            </Link>
          )}
        </section>
      ))}
    </div>
  );
}
