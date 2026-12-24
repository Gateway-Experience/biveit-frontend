import _ from 'lodash';
import { useTranslation } from 'react-i18next';
import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon, GlobeIcon } from 'lucide-react';

import LinkButton from 'src/components/common/LinkButton';
import PriceTagBadge from 'src/components/common/PriceTagBadge';
import RegularPrice from 'src/components/common/RegularPrice';
import { getCurrency, getPriceLabels, PLAN_GROUPS } from 'src/services/pricing';
import { useShowPrices } from 'src/services/systemConfig';
import { PATHS, SUPPORT_EMAIL } from 'src/utils/constants';

// `hasAmounts`: the answer quotes prices, so it's left out while they're hidden.
const _FAQS = [
  { id: 'how', questionKey: 'pricing_faq_how_q', answerKey: 'pricing_faq_how_a', hasAmounts: true },
  { id: 'when', questionKey: 'pricing_faq_when_q', answerKey: 'pricing_faq_when_a' },
  { id: 'difference', questionKey: 'pricing_faq_difference_q', answerKey: 'pricing_faq_difference_a' },
  { id: 'domain', questionKey: 'pricing_faq_domain_q', answerKey: 'pricing_faq_domain_a', hasAmounts: true },
  { id: 'own-domain', questionKey: 'pricing_faq_own_domain_q', answerKey: 'pricing_faq_own_domain_a' },
  { id: 'payment', questionKey: 'pricing_faq_payment_q', answerKey: 'pricing_faq_payment_a' },
  { id: 'human', questionKey: 'pricing_faq_human_q', answerKey: 'pricing_faq_human_a' },
];

// Original purpose: the public /pricing page, linked from the landing page, the app's footer, the
// signed-out sidebar and the Deploy tab.
// Intentions: what there is to pay for, in the two steps it's paid in (PLAN_GROUPS, services/pricing): the design once,
// then a monthly or yearly subscription on top where we put the site online. A subscription's domain is its own item
// too, so each subscription card says what the domain costs on it. All amounts come from PRICING (utils/constants), so
// changing a price never means touching this page. While prices are hidden (useShowPrices), the cards say "Coming soon"
// and everything that mentions an amount is left out.
export default function Pricing() {
  const { t, i18n } = useTranslation();
  const hasPrices = useShowPrices();
  const prices = getPriceLabels(getCurrency(), i18n.language);
  const faqValues = { ...prices, email: SUPPORT_EMAIL };

  return (
    <div data-page='pricing' className='flex flex-col gap-10'>
      <div className='text-center'>
        <span className='mb-2 block text-[0.8125rem] font-semibold tracking-[0.14em] text-brand-strong uppercase'>
          {t('pricing_eyebrow')}
        </span>
        <h1 className='font-heading text-4xl font-bold tracking-[-0.01em] text-heading'>{t('pricing_title')}</h1>
        <p className='mx-auto mt-3 max-w-xl text-muted-foreground'>{t('pricing_subtitle')}</p>
      </div>

      {_.map(PLAN_GROUPS, group => (
        <section key={group.id} data-plangroup={group.id} className='flex flex-col gap-5'>
          <div>
            <h2 className='font-heading text-xl font-bold'>{t(group.titleKey)}</h2>
            <p className='mt-1 text-sm text-muted-foreground'>{t(group.bodyKey)}</p>
          </div>
          {/* The cards share one grid's rows (subgrid): name, tagline, price, note, benefits and domain each line up
              across the cards, however much text one of them wraps onto. No row gap: the spacing is each part's own
              margin, so the rows a card leaves empty (no note, no domain) stay flush. */}
          <div className='grid grid-cols-1 gap-x-4 md:grid-cols-2'>
            {_.map(group.plans, plan => (
              <div
                key={plan.id}
                data-plan={plan.id}
                className={cn(
                  'relative row-span-6 grid grid-rows-subgrid overflow-hidden rounded-surface glass-surface p-6 max-md:mb-4',
                  // Best value glows in the logo's pink.
                  // `!`: over glass-surface's own edge and shadow.
                  plan.isBestValue && 'shadow-[inset_0_0_0_1px_var(--brand-deep),0_0_44px_-8px_var(--brand-deep)]!',
                )}
              >
                {plan.isBestValue && (
                  <>
                    <span aria-hidden='true' className='pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-violet/25 blur-3xl' />
                    <PriceTagBadge className='absolute top-5 right-5'>{t('pricing_best_value')}</PriceTagBadge>
                  </>
                )}
                <p className='relative font-heading text-lg font-semibold'>{t(plan.nameKey)}</p>
                <p className='relative mt-1 text-sm text-muted-foreground'>{t(plan.taglineKey)}</p>
                <div className='relative mt-5'>
                  {hasPrices
                    ? (
                      <>
                        {/* The usual price crossed out, with the sale tag, on a line of its own above the price. */}
                        <div className='flex h-7 items-center text-lg'>
                          <RegularPrice price={prices[plan.regularPriceParam]} />
                        </div>
                        <div className='flex flex-wrap items-baseline gap-x-1.5'>
                          <span className='font-heading text-4xl font-bold tracking-[-0.03em]'>{prices[plan.priceParam]}</span>
                          <span className='text-sm text-muted-foreground'>{t(plan.periodKey)}</span>
                        </div>
                      </>
                    )
                    : <p data-price='hidden' className='font-heading text-2xl font-bold text-muted-foreground'>{t('pricing_coming_soon')}</p>}
                </div>
                {/* Rendered even when empty, as are the list and the domain: each card fills all six rows. */}
                <p className='relative mt-1 text-sm font-medium text-ring'>{hasPrices && plan.noteKey && t(plan.noteKey, prices)}</p>
                <ul className='relative mt-5 flex flex-col gap-3 text-sm'>
                  {_.map([...plan.featureKeys, ...(hasPrices ? plan.priceFeatureKeys : [])], key => (
                    <li key={key} className='flex items-start gap-2.5'>
                      <CheckIcon className='mt-0.5 size-4 shrink-0 text-ring' />
                      {t(key, prices)}
                    </li>
                  ))}
                </ul>
                {hasPrices && plan.domainKey ? (
                  <p data-plan-domain className='relative mt-5 flex items-start gap-2.5 rounded-xl bg-muted px-3 py-2.5 text-sm text-muted-foreground'>
                    <GlobeIcon className='mt-0.5 size-4 shrink-0' />
                    {t(plan.domainKey, prices)}
                  </p>
                ) : <div />}
              </div>
            ))}
          </div>
        </section>
      ))}
      {hasPrices && <p data-note='tax' className='-mt-4 text-center text-sm text-muted-foreground'>{t('pricing_tax_note')}</p>}

      {/* To the projects page, like the landing page's start buttons: after logging in, people land on their list. */}
      <div className='mx-auto flex w-full max-w-sm flex-col items-center'>
        <LinkButton href={PATHS.projects} size='lg' className='w-full'>{t('pricing_cta')}</LinkButton>
        <p className='mt-3 text-center text-xs text-muted-foreground'>{t('pricing_cta_note')}</p>
      </div>

      <div className='flex flex-col gap-3'>
        <h2 className='font-heading text-xl font-bold'>{t('pricing_faq_title')}</h2>
        {_.map(_.reject(_FAQS, faq => !hasPrices && !!faq.hasAmounts), faq => (
          <details key={faq.id} data-faqid={faq.id} className='group rounded-2xl border bg-card px-5 py-4 open:shadow-sm'>
            <summary className='flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden'>
              {t(faq.questionKey, faqValues)}
              <ChevronDownIcon className='size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180' />
            </summary>
            <p className='mt-2 text-sm text-muted-foreground'>{t(faq.answerKey, faqValues)}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
