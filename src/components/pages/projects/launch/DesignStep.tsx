import _ from 'lodash';
import { useTranslation } from 'react-i18next';
import { CheckIcon } from 'lucide-react';

import RegularPrice from 'src/components/common/RegularPrice';
import { Button } from 'src/components/shadui/button';
import { formatMoney, getCurrency, getRegularPrice, PLAN_GROUPS } from 'src/services/pricing';
import type { DesignKey, LaunchPlan } from 'src/types/launch';

// Intentions: the launch dialog's first question, until the design's been paid for: the AI's design as it is, or worked
// on with a specialist. Paid once, and it comes with the code. The prices come from the backend's plans (what's really
// charged); the wording is the Pricing page's (PLAN_GROUPS).

const _DESIGNS = _.find(PLAN_GROUPS, { id: 'design' })!.plans;

export default function DesignStep({ plans, onChoose }: { plans: LaunchPlan[]; onChoose: (design: DesignKey) => void }) {
  const { t, i18n } = useTranslation();
  const currency = getCurrency();

  return (
    <div className='flex flex-col gap-5' data-component='launch-design-step'>
      <div className='grid gap-3 sm:grid-cols-2'>
        {_.map(_DESIGNS, design => {
          const price = _.find(plans, { key: design.id })?.prices[currency];
          return price && (
            <div key={design.id} data-plan={design.id} className='flex flex-col gap-3 rounded-2xl border bg-card p-4'>
              <div>
                <p className='font-heading font-bold'>{t(design.nameKey)}</p>
                <p className='mt-0.5 text-sm text-muted-foreground'>{t(design.taglineKey)}</p>
              </div>
              <div>
                <RegularPrice price={formatMoney(getRegularPrice(design.id, currency), currency, i18n.language)} className='text-sm' />
                <p>
                  <span className='text-xl font-bold whitespace-nowrap'>{formatMoney(price, currency, i18n.language)}</span>
                  {' '}
                  <span className='text-sm text-muted-foreground'>{t(design.periodKey)}</span>
                </p>
              </div>
              <ul className='flex flex-1 flex-col gap-1.5 text-sm'>
                {_.map(design.featureKeys, key => (
                  <li key={key} className='flex items-start gap-2'>
                    <CheckIcon className='mt-0.5 size-4 shrink-0 text-ring' />
                    {t(key)}
                  </li>
                ))}
              </ul>
              <Button variant='outline' onClick={() => onChoose(design.id as DesignKey)} data-action='choose-design'>
                {t('launch_plan_choose')}
              </Button>
            </div>
          );
        })}
      </div>
      <p className='text-xs text-muted-foreground'>{t('pricing_tax_note')}</p>
    </div>
  );
}
