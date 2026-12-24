import _ from 'lodash';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Controller, useForm } from 'react-hook-form';

import FormField from 'src/components/common/FormField';
import PolicyLinks, { ORDER_POLICIES } from 'src/components/common/PolicyLinks';
import { Spinner } from 'src/components/common/Spinner';
import { DnsRecordsTable } from 'src/components/pages/projects/launch/LaunchProgress';
import OtherPaymentContacts from 'src/components/pages/projects/launch/OtherPaymentContacts';
import { Button } from 'src/components/shadui/button';
import { Checkbox } from 'src/components/shadui/checkbox';
import { formatMoney, getCurrency, getRegularPrice } from 'src/services/pricing';
import type { DesignKey, DnsRecord, DomainChoice, HostingKey, LaunchPlan, Registrant } from 'src/types/launch';

// Intentions: the last screen before paying -- every line with what it costs today, what renews when and for how
// much, the owner details a domain bought through us is registered with, and the terms to agree to. "Continue to
// payment" hands it all over (onPay); the backend checks everything again, so this is what the user sees, not what
// decides. `design` is null when it's paid for already, `plan` when only a domain is bought (the plan already runs) or
// when they host the site themselves (just the code).

type RegistrantFieldKey = keyof Registrant;

const _REGISTRANT_FIELDS: { key: RegistrantFieldKey; labelKey: string; required: boolean; pattern?: RegExp; wide?: boolean }[] = [
  { key: 'first_name', labelKey: 'launch_field_first_name', required: true },
  { key: 'last_name', labelKey: 'launch_field_last_name', required: true },
  { key: 'company_name', labelKey: 'launch_field_company', required: false, wide: true },
  { key: 'address1', labelKey: 'launch_field_address', required: true, wide: true },
  { key: 'city', labelKey: 'launch_field_city', required: true },
  { key: 'state', labelKey: 'launch_field_state', required: true },
  { key: 'zip', labelKey: 'launch_field_zip', required: true },
  { key: 'country', labelKey: 'launch_field_country', required: true, pattern: /^[A-Za-z]{2}$/ },
  { key: 'email', labelKey: 'launch_field_email', required: true, pattern: /^[^@\s]+@[^@\s]+\.[^@\s]+$/ },
  // E.164 once spaces, dots, dashes and brackets are dropped -- the backend drops them the same way and stores +84901234567.
  { key: 'phone', labelKey: 'launch_field_phone', required: true, pattern: /^\+[1-9][\d\s.\-()]{7,20}$/ },
];

// [Pure] A date a whole number of days from now, the way the user's language writes it.
function formatDateIn(days: number, language: string) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toLocaleDateString(language);
}

export default function ReviewStep({ projectId, projectName, design, plan, plans, domain, ownDomainRecords, isDiscounted, defaultEmail, isPaying, onPay, onBack }: {
  projectId: number;
  projectName: string;
  design: DesignKey | null;
  plan: HostingKey | null;
  plans: LaunchPlan[];
  domain: DomainChoice | null;
  ownDomainRecords: DnsRecord[] | null;
  isDiscounted: boolean;
  defaultEmail: string;
  isPaying: boolean;
  onPay: (registrant: Registrant | null) => void;
  onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [hasAgreed, setHasAgreed] = useState(false);
  const isBuyingDomain = domain?.kind === 'buy';
  const { control, handleSubmit } = useForm<Registrant>({
    defaultValues: { ..._.mapValues(_.keyBy(_REGISTRANT_FIELDS, 'key'), () => ''), email: defaultEmail } as Registrant,
  });
  const currency = getCurrency();
  const money = (amount: number) => formatMoney(amount, currency, i18n.language);
  const designInfo = design && _.find(plans, { key: design });
  const planInfo = plan && _.find(plans, { key: plan });
  const domainPrice = isBuyingDomain ? domain.prices[currency] : 0;
  const domainToday = isDiscounted ? 0 : domainPrice;
  const dueToday = (designInfo?.prices[currency] || 0) + (planInfo?.prices[currency] || 0) + domainToday;
  const isCodeOnly = !!design && !plan;
  const planRenewsInDays = plan === 'yearly' ? 365 : 30;
  const lines = _.compact([
    // The usual price crossed out while it's on sale (display only: today's price is what's charged).
    design && designInfo && { key: 'design', label: t(`launch_plan_${design}`), today: designInfo.prices[currency], regular: getRegularPrice(design, currency) },
    plan && planInfo && { key: 'plan', label: t('launch_review_plan_line', { plan: t(`launch_plan_${plan}`) }), today: planInfo.prices[currency], regular: getRegularPrice(plan, currency) },
    isBuyingDomain && {
      key: 'domain',
      label: t('launch_review_domain_line', { domain: domain.name }),
      today: domainToday,
      regular: isDiscounted ? domainPrice : null,
    },
    domain?.kind === 'own' && { key: 'domain', label: `${t('launch_review_domain_line', { domain: domain.name })}: ${t('launch_review_own_domain')}`, today: 0, regular: null },
    domain?.kind === 'subdomain' && { key: 'domain', label: `${t('launch_review_domain_line', { domain: domain.name })}: ${t('launch_review_subdomain')}`, today: 0, regular: null },
  ]);
  // One payment each, in this order (the provider has no cart). A free first year still goes through its checkout.
  const paymentLines = _.filter(lines, line => line.key !== 'domain' || isBuyingDomain);
  const deliveries = _.map(paymentLines, line => ({
    key: line.key,
    label: line.label,
    text: t(`orders_delivery_${line.key === 'design' ? design : line.key}`),
  }));
  const submit = handleSubmit(registrant => onPay(isBuyingDomain ? registrant : null));

  return (
    <form className='flex flex-col gap-4' onSubmit={event => { event.preventDefault(); submit(); }} data-component='launch-review-step'>
      <div className='rounded-2xl border bg-card p-4 text-sm'>
        {_.map(lines, line => (
          <div key={line.key} className='flex justify-between gap-3 py-1.5' data-line={line.key}>
            <span>{t('launch_review_quantity', { item: line.label, interpolation: { escapeValue: false } })}</span>
            <span className='shrink-0'>
              {line.regular !== null && <s className='mr-1.5 text-muted-foreground'>{money(line.regular)}</s>}
              {money(line.today)}
            </span>
          </div>
        ))}
        <div className='flex justify-between gap-3 py-1.5 text-muted-foreground' data-line='tax'>
          <span>{t('launch_review_tax')}</span>
          <span>{t('launch_review_tax_later')}</span>
        </div>
        <div className='mt-2 flex justify-between gap-3 border-t pt-2 font-bold'>
          <span>{t('launch_review_due_today')}</span>
          <span data-total={dueToday}>{money(dueToday)}</span>
        </div>
        <p className='mt-1 text-xs text-muted-foreground'>{t('pricing_tax_note')}</p>
      </div>

      {/* How and when each is delivered, and how it's paid: shown before ordering, as the e-commerce law asks (122/2025/QH15,
          article 12.1), in the same words as on the order afterwards (Orders). Paying in VND isn't built yet. */}
      <dl className='grid gap-3 text-xs' data-component='order-terms'>
        <div>
          <dt className='text-muted-foreground'>{t('orders_delivery')}</dt>
          {_.map(deliveries, delivery => <dd key={delivery.key} className='mt-0.5'>{delivery.label}: {delivery.text}</dd>)}
        </div>
        {currency === 'usd' && (
          <div>
            <dt className='text-muted-foreground'>{t('orders_payment_method')}</dt>
            <dd className='mt-0.5'>{t('orders_method_card')}</dd>
          </div>
        )}
      </dl>

      <div className='text-xs text-muted-foreground'>
        {isCodeOnly && <p>{t('launch_review_one_time_note', { date: formatDateIn(designInfo?.edit_days || 30, i18n.language), interpolation: { escapeValue: false } })}</p>}
        {!isCodeOnly && (plan || isBuyingDomain) && (
          <>
            <p>{t('launch_review_renews')}</p>
            <ul className='mt-1 list-disc pl-5'>
              {planInfo && (
                <li>{t('launch_review_renews_plan', { plan: t(`launch_plan_${planInfo.key}`), price: money(planInfo.prices[currency]), date: formatDateIn(planRenewsInDays, i18n.language), interpolation: { escapeValue: false } })}</li>
              )}
              {isBuyingDomain && (
                <li>{t('launch_review_renews_domain', { domain: domain.name, price: money(domainPrice), date: formatDateIn(365, i18n.language), interpolation: { escapeValue: false } })}</li>
              )}
            </ul>
            <p className='mt-1'>{t('launch_review_cancel_anytime')}</p>
          </>
        )}
        {paymentLines.length > 1 && (
          <div className='mt-2' data-component='payment-steps'>
            <p>{t('launch_review_steps', { total: paymentLines.length })}</p>
            <ol className='mt-1 list-decimal pl-5'>
              {_.map(paymentLines, line => <li key={line.key}>{line.label}</li>)}
            </ol>
          </div>
        )}
      </div>

      {domain?.kind === 'own' && ownDomainRecords && !_.every(_.reject(ownDomainRecords, { action: 'optional' }), 'found') && (
        <div className='rounded-xl border p-3'>
          <p className='mb-2 text-xs text-muted-foreground'>{t('launch_own_not_ready_warning', { domain: domain.name })}</p>
          <DnsRecordsTable records={ownDomainRecords} />
        </div>
      )}

      {isBuyingDomain && (
        <div className='flex flex-col gap-3'>
          <div>
            <h3 className='font-heading font-bold'>{t('launch_registrant_title')}</h3>
            <p className='text-xs text-muted-foreground'>{t('launch_registrant_info')}</p>
          </div>
          <div className='grid gap-3 sm:grid-cols-2'>
            {_.map(_REGISTRANT_FIELDS, field => (
              <Controller
                key={field.key}
                name={field.key}
                control={control}
                rules={{ required: field.required, pattern: field.pattern }}
                render={({ field: input, fieldState }) => (
                  <FormField
                    {...input}
                    label={t(field.labelKey)}
                    error={!!fieldState.error}
                    helperText={fieldState.error && t(fieldState.error.type === 'required' ? 'launch_field_required' : 'launch_field_invalid')}
                    className={field.wide ? 'sm:col-span-2' : undefined}
                    data-field={field.key}
                  />
                )}
              />
            ))}
          </div>
        </div>
      )}

      <label className='flex items-start gap-2.5 text-sm'>
        <Checkbox checked={hasAgreed} onCheckedChange={checked => setHasAgreed(!!checked)} className='mt-0.5' data-input='terms' />
        <span>{t('launch_terms_agree')} {t('launch_policies_agree')} <PolicyLinks policies={ORDER_POLICIES} /></span>
      </label>

      <div className='flex justify-between gap-2'>
        <Button type='button' variant='ghost' onClick={onBack} disabled={isPaying}>{t('launch_back')}</Button>
        <Button type='submit' disabled={!hasAgreed || isPaying} data-action='pay'>
          {isPaying && <Spinner data-icon='inline-start' />}
          {t('launch_pay')}
        </Button>
      </div>
      <OtherPaymentContacts projectId={projectId} projectName={projectName} />
    </form>
  );
}
