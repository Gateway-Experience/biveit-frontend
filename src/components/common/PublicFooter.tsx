import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cn } from 'cn';

import MutaCredit from 'src/components/common/MutaCredit';
import TextWithBlanks from 'src/components/common/TextWithBlanks';
import { POLICIES } from 'src/components/pages/policies/policies';
import { getCompanyTextValues } from 'src/services/company';
import { APP_NAME, ARE_POLICIES_SHOWN, PATHS, SUPPORT_EMAIL } from 'src/utils/constants';

const _WIDTH_CLASS = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const _FOOTER_LINK_CLASS = 'text-sm leading-relaxed text-muted-foreground transition-colors hover:text-brand-strong';

function FooterColumn({ titleKey, className, children }: { titleKey: string; className?: string; children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className={cn('flex min-w-0 flex-col items-start gap-2.5', className)}>
      <h2 className='mb-1 text-[0.8125rem] font-bold tracking-[0.1em] text-heading uppercase'>{t(titleKey)}</h2>
      {children}
    </div>
  );
}

// Original purpose: the footer of the pages visitors see without signing in (PublicLayout), the same as the landing
// site's (biveit-landing's Footer). Signed in, it's the small AppFooter.
export default function PublicFooter() {
  const { t, i18n } = useTranslation();
  const companyValues = getCompanyTextValues(t, i18n.resolvedLanguage);

  return (
    <footer className='relative bg-linear-to-b from-background to-(--footer-end) before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-linear-to-r before:from-transparent before:via-brand-deep before:to-transparent'>
      <div className={cn(_WIDTH_CLASS, 'pt-12 sm:pt-16')}>
        <div className='grid grid-cols-[1.2fr_1fr] gap-x-4 gap-y-10 lg:grid-cols-[1.4fr_1.1fr_0.8fr_1.4fr] lg:gap-x-6'>
          <FooterColumn titleKey='footer_company_heading' className='max-lg:col-span-2'>
            <div className='flex flex-col gap-1.5 text-sm leading-relaxed text-muted-foreground' data-component='company-details'>
              <p className='font-semibold text-foreground'><TextWithBlanks>{companyValues.companyName}</TextWithBlanks></p>
              <p><TextWithBlanks>{companyValues.companyAddress}</TextWithBlanks></p>
              <p><TextWithBlanks>{t('footer_representative', companyValues)}</TextWithBlanks></p>
              <p><TextWithBlanks>{t('footer_tax_code', companyValues)}</TextWithBlanks></p>
              <p><TextWithBlanks>{t('footer_registration', companyValues)}</TextWithBlanks></p>
            </div>
          </FooterColumn>
          <FooterColumn titleKey='footer_contact_heading'>
            <a href={`mailto:${SUPPORT_EMAIL}`} className={cn(_FOOTER_LINK_CLASS, 'max-w-full break-words')}>{SUPPORT_EMAIL}</a>
            <span className='text-sm text-muted-foreground'><TextWithBlanks>{companyValues.companyPhone}</TextWithBlanks></span>
            <Link to={PATHS.contact} className={_FOOTER_LINK_CLASS}>{t('footer_send_message')}</Link>
          </FooterColumn>
          <FooterColumn titleKey='footer_explore_heading'>
            <Link to='/' className={_FOOTER_LINK_CLASS}>{APP_NAME}</Link>
            <Link to={PATHS.pricing} className={_FOOTER_LINK_CLASS}>{t('pricing_nav')}</Link>
            <Link to={PATHS.projects} className={_FOOTER_LINK_CLASS}>{t('landing_nav_start')}</Link>
          </FooterColumn>
          <FooterColumn titleKey='footer_policies_heading' className='max-lg:col-span-2'>
            <Link to={PATHS.termsOfService} className={_FOOTER_LINK_CLASS}>{t('terms_title')}</Link>
            <Link to={PATHS.privacyPolicy} className={_FOOTER_LINK_CLASS}>{t('landing_footer_privacy')}</Link>
            <Link to={PATHS.cookiePolicy} className={_FOOTER_LINK_CLASS}>{t('cookie_policy_title')}</Link>
            {ARE_POLICIES_SHOWN && POLICIES.map(policy => (
              <Link key={policy.id} to={policy.path} className={_FOOTER_LINK_CLASS}>{t(`policy_${policy.id}_title`)}</Link>
            ))}
          </FooterColumn>
        </div>
      </div>
      <div className='mt-12 border-t sm:mt-16'>
        <div className={cn(_WIDTH_CLASS, 'flex flex-col gap-1 py-5 text-sm text-muted-foreground sm:flex-row sm:justify-between')}>
          <div className='flex items-center gap-4'>
            <span>© {new Date().getFullYear()} {APP_NAME}</span>
            <MutaCredit />
          </div>
          <span>{t('landing_footer_tagline')}</span>
        </div>
      </div>
    </footer>
  );
}
