import _ from 'lodash';
import { useTranslation } from 'react-i18next';
import { cn } from 'cn';
import { CheckIcon, MinusIcon } from 'lucide-react';

import PriceTagBadge from 'src/components/common/PriceTagBadge';
import RegularPrice from 'src/components/common/RegularPrice';
import { Button } from 'src/components/shadui/button';
import { formatMoney, getCurrency, getPricePerMonth, getRegularPrice } from 'src/services/pricing';
import type { HostingKey, LaunchPlan } from 'src/types/launch';

// Intentions: the launch dialog's second question, on top of the design -- how the user wants their site: hosted by us,
// monthly or yearly (highlighted: the best value, with a free first-year domain), or just the code, which the design
// already includes ('code_only', nothing more to pay). The prices come from the backend's plans (services/launch's
// status), never from here. `hideCodeOnly`: someone who already has the code only sees the plans that put it online.

type PlanChoice = HostingKey | 'code_only';

const _PLAN_ORDER: PlanChoice[] = ['monthly', 'yearly', 'code_only'];

// [Pure] The yearly plan's saving against twelve months, in whole percent.
function getYearlySavingPercent(monthlyPrice: number, yearlyPrice: number) {
  return Math.round((1 - yearlyPrice / (monthlyPrice * 12)) * 100);
}

export default function PlanStep({ plans, hideCodeOnly, onChoose, onBack }: {
  plans: LaunchPlan[];
  hideCodeOnly: boolean;
  onChoose: (plan: PlanChoice) => void;
  onBack?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const byKey = _.keyBy(plans, 'key');
  const shownKeys = _.filter(_PLAN_ORDER, key => (key === 'code_only' ? !hideCodeOnly : !!byKey[key]));
  const currency = getCurrency();
  const money = (amount: number) => formatMoney(amount, currency, i18n.language);
  const editDays = byKey.ai_design?.edit_days || 30;

  const features: Record<PlanChoice, { text: string; included: boolean }[]> = {
    monthly: [
      { text: t('launch_feature_online'), included: true },
      { text: t('launch_feature_edits_plan'), included: true },
      { text: t('launch_feature_download'), included: true },
    ],
    yearly: [
      { text: t('launch_feature_online'), included: true },
      { text: t('launch_feature_edits_plan'), included: true },
      { text: t('launch_feature_download'), included: true },
      { text: t('launch_feature_free_domain'), included: true },
    ],
    code_only: [
      { text: t('launch_feature_self_host'), included: false },
      { text: t('launch_feature_edits_days', { days: editDays }), included: true },
      { text: t('launch_feature_download'), included: true },
    ],
  };

  return (
    <div className='flex flex-col gap-5' data-component='launch-plan-step'>
      {hideCodeOnly && <p className='text-sm text-muted-foreground'>{t('launch_owned_code_note')}</p>}
      {/* Two columns, not three: a price in VND doesn't fit in a third of the dialog. Just the code goes below. */}
      <div className='grid gap-3 sm:grid-cols-2'>
        {_.map(shownKeys, key => {
          const price = key === 'code_only' ? null : byKey[key].prices[currency];
          const isYearly = key === 'yearly';
          return (
            <div
              key={key}
              data-plan={key}
              // Best value gets a soft orange glow to draw the eye, not the tint of a selection, and the
              // same outlined button as the rest: a tinted card or a filled button reads as "already picked", and
              // nothing's picked until they press Choose.
              className={cn(
                'flex flex-col gap-3 rounded-2xl border bg-card p-4',
                key === 'code_only' && 'sm:col-span-2',
                isYearly && 'border-brand-light shadow-[0_0_0_1px_var(--brand-light),0_0_16px_2px_color-mix(in_oklab,var(--brand-light)_55%,transparent)]',
              )}
            >
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <span className='font-heading font-bold'>{t(key === 'code_only' ? 'launch_plan_one_time' : `launch_plan_${key}`)}</span>
                {isYearly && <PriceTagBadge>{t('launch_best_value')}</PriceTagBadge>}
              </div>
              <div>
                {key === 'code_only' || price === null
                  ? <div className='text-sm font-semibold text-muted-foreground'>{t('launch_code_included')}</div>
                  : (
                    <>
                      <RegularPrice price={money(getRegularPrice(key, currency))} className='text-sm' />
                      <div className='text-xl font-bold'>{t(isYearly ? 'launch_per_year' : 'launch_per_month', { price: money(price) })}</div>
                    </>
                  )}
                {isYearly && price !== null && byKey.monthly && (
                  <div className='text-xs text-muted-foreground'>
                    {t('launch_yearly_saving', { price: money(getPricePerMonth(price, currency)), percent: getYearlySavingPercent(byKey.monthly.prices[currency], price) })}
                  </div>
                )}
              </div>
              <ul className='flex flex-1 flex-col gap-1.5 text-sm'>
                {_.map(features[key], feature => (
                  <li key={feature.text} className={cn('flex items-start gap-2', !feature.included && 'text-muted-foreground')}>
                    {feature.included ? <CheckIcon className='mt-0.5 size-4 shrink-0 text-ring' /> : <MinusIcon className='mt-0.5 size-4 shrink-0' />}
                    {feature.text}
                  </li>
                ))}
              </ul>
              <Button variant='outline' onClick={() => onChoose(key)} data-action='choose-plan'>
                {t('launch_plan_choose')}
              </Button>
            </div>
          );
        })}
      </div>
      <p className='text-xs text-muted-foreground'>{t('pricing_tax_note')} {t('launch_fair_use_note')}</p>
      {onBack && <Button variant='ghost' className='self-start' onClick={onBack}>{t('launch_back')}</Button>}
    </div>
  );
}
