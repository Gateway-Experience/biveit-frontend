import _ from 'lodash';
import { useTranslation } from 'react-i18next';
import { cn } from 'cn';

import PriceTagBadge from 'src/components/common/PriceTagBadge';
import RegularPrice from 'src/components/common/RegularPrice';
import { getCurrency, getPriceLabels, PLAN_GROUPS } from 'src/services/pricing';
import { useShowPrices } from 'src/services/systemConfig';

// Intentions: what there is to pay for in brief (the design, then a plan to host it), one row each, for places too
// tight for the Pricing page's full cards — the Deploy tab. A summary, not a choice: that's the launch dialog's.
// While prices are hidden (useShowPrices), each row says "Coming soon" instead of its amount.
export default function PlanList({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const hasPrices = useShowPrices();
  const prices = getPriceLabels(getCurrency(), i18n.language);

  return (
    <div data-component='plan-list' className={cn('flex flex-col gap-4', className)}>
      {_.map(PLAN_GROUPS, group => (
        <div key={group.id} data-plangroup={group.id}>
          <p className='mb-2 text-sm font-semibold'>{t(group.titleKey)}</p>
          <ul className='flex flex-col gap-2'>
            {_.map(group.plans, plan => (
              <li
                key={plan.id}
                data-plan={plan.id}
                className={cn('flex w-full items-center gap-3 rounded-xl border px-4 py-3', plan.isBestValue && 'border-primary bg-primary/5')}
              >
                <div className='min-w-0 flex-1'>
                  <p className='flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold'>
                    {t(plan.nameKey)}
                    {plan.isBestValue && <PriceTagBadge>{t('pricing_best_value')}</PriceTagBadge>}
                  </p>
                  <p className='mt-0.5 text-xs text-muted-foreground'>{t(plan.taglineKey)}</p>
                </div>
                {hasPrices
                  ? (
                    <div className='shrink-0 text-right'>
                      <RegularPrice price={prices[plan.regularPriceParam]} className='text-xs' />
                      <p className='whitespace-nowrap'>
                        <span className='font-heading text-lg font-bold'>{prices[plan.priceParam]}</span>
                        <span className='ml-1 text-xs text-muted-foreground'>{t(plan.periodKey)}</span>
                      </p>
                      {plan.noteKey && <p className='text-xs font-medium text-ring'>{t(plan.noteKey, prices)}</p>}
                    </div>
                  )
                  : <p className='shrink-0 text-sm font-semibold text-muted-foreground'>{t('pricing_coming_soon')}</p>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {hasPrices && <p className='text-xs text-muted-foreground'>{t('pricing_tax_note')}</p>}
    </div>
  );
}
