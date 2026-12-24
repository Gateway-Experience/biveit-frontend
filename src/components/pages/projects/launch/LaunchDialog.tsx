import _ from 'lodash';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import Modal from 'src/components/common/Modal';
import { useNotification } from 'src/components/common/NotificationProvider';
import { Spinner } from 'src/components/common/Spinner';
import DesignStep from 'src/components/pages/projects/launch/DesignStep';
import DomainStep from 'src/components/pages/projects/launch/DomainStep';
import LaunchProgress from 'src/components/pages/projects/launch/LaunchProgress';
import PlanStep from 'src/components/pages/projects/launch/PlanStep';
import ReviewStep from 'src/components/pages/projects/launch/ReviewStep';
import { Badge } from 'src/components/shadui/badge';
import { Button } from 'src/components/shadui/button';
import { trackEvent } from 'src/services/analytics';
import { getCurrency } from 'src/services/pricing';
import { LAUNCH_QUERY_KEY, addOwnDomain, chooseSubdomain, downloadCode, getLaunchStatus, startLaunchCheckout } from 'src/services/launch';
import { useStore } from 'src/state-store';
import type { DesignKey, DomainChoice, HostingKey, LaunchStatus, Registrant } from 'src/types/launch';

// Intentions: taking a site live, in one dialog (docs/launchflow.txt in the backend repo): the design, a plan to host
// it, the domain (plans only), review, paying, then watching it go live. `mode`:
//   'new'     a first purchase (or coming back for a plan): design -> plan -> domain -> review. The design step only
//             until it's paid for; the domain step only when the site has no active or servable domain (one it already
//             has gets used; the user switches later).
//   'domain'  a domain for a running plan (none yet, a failed one replaced, or another one): domain -> review.
//             For a site that's live already, the new domain is only ADDED (the site stays where it is until the user
//             switches in the Deploy tab's Your domains), so instead of the go-live progress the dialog closes there.
// The design, the plan and a domain to buy are separate purchases on the backend (the provider has no cart); this dialog
// just asks for all of them in one go, then goes through their payments in that order (`payments`). Each opens the
// provider's checkout in a new tab, and the dialog follows along by polling the launch status; the next one's checkout
// is only made once the one before is paid -- the backend refuses it earlier, and a domain's free year (yearly) is only
// real then. From the second on, the user presses a button for it: a tab opened out of nowhere gets blocked. The
// user's own domain, or a free subdomain of ours, is added right away (nothing to pay). The choices live here only until
// paid: closing the dialog loses the rest, and the status says what's missing.

type Step = 'design' | 'plan' | 'domain' | 'review' | 'paying' | 'progress';

// One payment to go through, and whether it's been made.
type Payment = { key: 'design' | 'plan' | 'domain'; label: string; isPaid: boolean };

// Quick while paying and building (the user watches); slower while waiting on the user's DNS.
const _STATUS_POLL_MS = 3000;
const _WAITING_DNS_POLL_MS = 30000;

// [Pure] Whether a plan bought now needs a domain picked with it: not when the site already has one it can use (the
// active one, or a servable one fulfilment will set up).
function _needsDomain(status: LaunchStatus): boolean {
  return !status.domain && !_.some(status.site_domains, 'servable');
}

// [Pure] Where the dialog opens: past the design once that's paid for.
function _getFirstStep(mode: 'new' | 'domain', needsDesign: boolean): Step {
  if (mode === 'domain') {
    return 'domain';
  }
  return needsDesign ? 'design' : 'plan';
}

export default function LaunchDialog({ projectId, projectName, open, mode, status, onClose, onUnderWay }: {
  projectId: number;
  projectName: string;
  open: boolean;
  mode: 'new' | 'domain';
  status: LaunchStatus;
  onClose: () => void;
  // The launch is under way: paid for (or nothing to pay), and the dialog moved on to watching it go live. The page
  // opens its Deploy tab then, so that's where they are once they close the dialog.
  onUnderWay?: () => void;
}) {
  const { t } = useTranslation();
  const notify = useNotification();
  const setStore = useStore(state => state.set);
  const user = useStore(state => state.user);
  // Read when the dialog opens, not live: a status refresh mid-way (a domain turning servable) mustn't restart it.
  const [needsDomain, setNeedsDomain] = useState(() => _needsDomain(status));
  // Read on opening too: whether the design is still to be paid for (paying for it here mustn't drop it from the steps).
  const [needsDesign, setNeedsDesign] = useState(() => mode === 'new' && !status.access.can_download);
  // Read on opening too: whether this is adding a domain to a live site (see 'domain' above).
  const [isAddingToLiveSite, setIsAddingToLiveSite] = useState(() => mode === 'domain' && !!status.domain);
  const [step, setStep] = useState<Step>(_getFirstStep(mode, needsDesign));
  const [design, setDesign] = useState<DesignKey | null>(null);
  // null: not picked yet, or they host the site themselves (just the code).
  const [plan, setPlan] = useState<HostingKey | null>(null);
  const [domain, setDomain] = useState<DomainChoice | null>(null);
  // The checkouts opened so far, to open again.
  const [checkoutUrls, setCheckoutUrls] = useState<Partial<Record<Payment['key'], string>>>({});

  // A fresh start each time it opens (in the mode it's opened with).
  useEffect(() => {
    if (open) {
      const needsDesignNow = mode === 'new' && !status.access.can_download;
      setNeedsDomain(_needsDomain(status));
      setNeedsDesign(needsDesignNow);
      setIsAddingToLiveSite(mode === 'domain' && !!status.domain);
      setStep(_getFirstStep(mode, needsDesignNow));
      setDesign(null);
      setPlan(null);
      setDomain(null);
      setCheckoutUrls({});
    }
    // Only on opening: `status` is read then, not followed (see needsDomain).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  // While paying and going live, follow the status (it also moves the launch along on the server).
  const isFollowing = open && (step === 'paying' || step === 'progress');
  const { data: liveStatus } = useQuery({
    queryKey: [LAUNCH_QUERY_KEY, projectId, 'status'],
    queryFn: () => getLaunchStatus(projectId),
    enabled: isFollowing,
    refetchInterval: query => (isFollowing ? (query.state.data?.stage === 'waiting_dns' ? _WAITING_DNS_POLL_MS : _STATUS_POLL_MS) : false),
  });
  const currentStatus = liveStatus || status;

  // In 'domain' mode the plan was paid before.
  const hasPaidPlan = mode === 'domain' || !!currentStatus.plan;
  // A yearly plan's first domain is free; with the plan running, the backend says whether one still is.
  const hasDomainDiscount = hasPaidPlan ? currentStatus.has_domain_discount : plan === 'yearly';
  const isDiscounted = hasDomainDiscount && domain?.kind === 'buy' && domain.discountable;
  const payments: Payment[] = _.compact([
    needsDesign && design && { key: 'design' as const, label: t(`launch_plan_${design}`), isPaid: currentStatus.access.can_download },
    mode === 'new' && plan && { key: 'plan' as const, label: t('launch_review_plan_line', { plan: t(`launch_plan_${plan}`) }), isPaid: hasPaidPlan },
    domain?.kind === 'buy' && { key: 'domain' as const, label: t('launch_review_domain_line', { domain: domain.name }), isPaid: !!currentStatus.domain_subscription },
  ]);
  const nextPayment = _.find(payments, { isPaid: false });

  // Paying for what's next (nextPayment), adding the user's own domain or free subdomain before the first one. Resolves
  // to the checkout opened, or null when there was nothing to pay (just adding a domain).
  const { mutate: pay, isPending: isStartingCheckout, variables: registrant } = useMutation({
    mutationFn: async (chosenRegistrant: Registrant | null) => {
      const isFirstPayment = !_.some(payments, 'isPaid');
      if (domain?.kind === 'own' && isFirstPayment) {
        await addOwnDomain(projectId, domain.name);
      }
      if (domain?.kind === 'subdomain' && isFirstPayment) {
        await chooseSubdomain(projectId, domain.slug);
      }
      if (!nextPayment) {
        return null;
      }
      const planToPay = nextPayment.key === 'design' ? design : nextPayment.key === 'plan' ? plan : null;
      if (planToPay) {
        return { ...await startLaunchCheckout(projectId, getCurrency(), { plan: planToPay }), key: nextPayment.key };
      }
      if (domain?.kind === 'buy' && chosenRegistrant) {
        return { ...await startLaunchCheckout(projectId, getCurrency(), { domain: { name: domain.name, price_per_year: domain.price_per_year }, registrant: chosenRegistrant }), key: nextPayment.key };
      }
      return null;
    },
    onSuccess: checkout => {
      if (!checkout) {
        setStep('progress');
        return;
      }
      trackEvent('checkout_started', {
        project_id: projectId,
        product: checkout.product,
        ..._.omitBy({ plan: checkout.key === 'design' ? design : checkout.key === 'plan' ? plan : null }, _.isNull),
        ...(domain ? { domain_kind: domain.kind } : {}),
      });
      setCheckoutUrls(urls => ({ ...urls, [checkout.key]: checkout.url }));
      window.open(checkout.url, '_blank');
      setStep('paying');
    },
    onError: error => {
      const code: string = _.get(error, 'data.detail') || '';
      trackEvent('launch_error_shown', { project_id: projectId, code: code || 'UNKNOWN' });
      const pricePerYear = _.get(error, 'data.price_per_year');
      if (code === 'PRICE_CHANGED' && domain?.kind === 'buy' && pricePerYear) {
        // Its price in the other currency isn't in the answer: have them pick it again, from fresh prices.
        setStep('domain');
      }
      if (_.includes(['DOMAIN_UNAVAILABLE', 'DOMAIN_TAKEN', 'DOMAIN_NOT_SOLD', 'DOMAIN_OURS', 'DOMAIN_INVALID'], code) || _.startsWith(code, 'SUBDOMAIN_')) {
        setStep('domain');
      }
      // A refusal with its own message, else the generic one.
      notify('error', t(`launch_error_${code}`, { defaultValue: t('launch_error_generic') }));
    },
  });

  useEffect(() => {
    if (open && step === 'progress' && isAddingToLiveSite) {
      notify('success', t('launch_domain_added', { domain: domain?.name || '' }));
      onClose();
      return;
    }
    if (open && step === 'progress') {
      onUnderWay?.();
    }
    // Once per arrival at the progress step; the page's callback is remade every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step]);

  // Everything's paid for: on to watching it go live.
  useEffect(() => {
    if (step === 'paying' && !nextPayment) {
      setStep('progress');
    }
  }, [step, nextPayment]);

  const askAgent = () => {
    setStore({ chatPrefill: t('launch_domain_agent_prompt') });
    onClose();
  };
  const chooseDomain = (choice: DomainChoice) => {
    trackEvent('launch_option_selected', { project_id: projectId, step: 'domain', domain_kind: choice.kind, is_preselected: false });
    setDomain(choice);
    setStep('review');
  };

  const title = {
    design: t('launch_design_title'),
    plan: t('launch_plan_title'),
    domain: t('launch_domain_title'),
    review: t('launch_review_title'),
    paying: t('launch_paying_title'),
    progress: null,
  }[step];

  return (
    <Modal open={open} onClose={onClose} title={title} size='xl' fullScreenMobile={false}>
      <div data-component='launch-dialog' data-step={step} data-projectid={projectId}>
        {/* Intentions: a test purchase must never pass for a real one (or the other way round). */}
        {currentStatus.payment_provider === 'polar_sandbox' && (
          <Badge variant='outline' className='mb-3 h-auto max-w-full whitespace-normal' data-badge='sandbox-payments'>{t('launch_sandbox_payments')}</Badge>
        )}
        {step === 'design' && (
          <DesignStep
            plans={currentStatus.plans}
            onChoose={chosen => {
              trackEvent('launch_option_selected', { project_id: projectId, step: 'design', plan: chosen, is_preselected: false });
              setDesign(chosen);
              setStep('plan');
            }}
          />
        )}
        {step === 'plan' && (
          <PlanStep
            plans={currentStatus.plans}
            hideCodeOnly={!needsDesign}
            onBack={needsDesign ? () => setStep('design') : undefined}
            onChoose={chosen => {
              trackEvent('launch_option_selected', { project_id: projectId, step: 'plan', plan: chosen, is_preselected: false });
              setPlan(chosen === 'code_only' ? null : chosen);
              setDomain(null);
              setStep(chosen !== 'code_only' && needsDomain ? 'domain' : 'review');
            }}
          />
        )}
        {step === 'domain' && (
          <DomainStep
            projectId={projectId}
            canBuy={currentStatus.purchases_open}
            hasDiscount={hasDomainDiscount}
            subdomainParent={currentStatus.subdomain_parent}
            onSwitchToYearly={mode === 'new' && plan === 'monthly'
              ? () => {
                trackEvent('launch_option_selected', { project_id: projectId, step: 'plan', plan: 'yearly', is_preselected: false });
                setPlan('yearly');
              }
              : undefined}
            onAskAgent={askAgent}
            onChoose={chooseDomain}
            onBack={mode === 'new' ? () => setStep('plan') : undefined}
          />
        )}
        {step === 'review' && (
          <ReviewStep
            projectId={projectId}
            projectName={projectName}
            design={needsDesign ? design : null}
            plan={mode === 'domain' ? null : plan}
            plans={currentStatus.plans}
            domain={domain}
            ownDomainRecords={domain?.kind === 'own' ? domain.records : null}
            isDiscounted={!!isDiscounted}
            defaultEmail={user?.username || ''}
            isPaying={isStartingCheckout}
            onPay={pay}
            onBack={() => setStep(domain ? 'domain' : 'plan')}
          />
        )}
        {step === 'paying' && (
          <div className='flex flex-col gap-4 text-sm'>
            {payments.length > 1 && (
              <ol className='flex flex-col gap-1.5' data-component='payment-steps'>
                {_.map(payments, (payment, index) => (
                  <li key={payment.key} data-payment={payment.key} data-paid={payment.isPaid} className={cn(payment === nextPayment ? 'font-heading font-bold' : 'text-muted-foreground')}>
                    {t('launch_pay_step', { step: index + 1, total: payments.length, item: payment.label, interpolation: { escapeValue: false } })}
                    {payment.isPaid && ' ✓'}
                  </li>
                ))}
              </ol>
            )}
            {nextPayment && (checkoutUrls[nextPayment.key]
              ? (
                <>
                  <p>{t('launch_paying_body')}</p>
                  <div className='flex items-center gap-2 text-muted-foreground'><Spinner className='size-4' />{t('launch_confirming_payment')}</div>
                  <Button variant='outline' className='self-start' onClick={() => window.open(checkoutUrls[nextPayment.key], '_blank')}>
                    {t('launch_pay_open_again')}
                  </Button>
                </>
              )
              : (
                <Button className='self-start' disabled={isStartingCheckout} onClick={() => pay(registrant ?? null)} data-action='pay-next'>
                  {isStartingCheckout && <Spinner data-icon='inline-start' />}
                  {t('launch_pay_next')}
                </Button>
              ))}
          </div>
        )}
        {step === 'progress' && (
          currentStatus.stage === 'code_only'
            ? (
              <div className='flex flex-col gap-4'>
                <h3 className='font-heading text-lg font-bold'>{t('launch_code_thanks')}</h3>
                <Button className='self-start' onClick={() => downloadCode(projectId, projectName).catch(() => notify('error', t('launch_error_generic')))} data-action='download-code'>
                  {t('launch_download_code')}
                </Button>
              </div>
            )
            : (
              <div className='flex flex-col gap-4'>
                <LaunchProgress status={currentStatus} />
                {currentStatus.stage !== 'live' && <p className='text-xs text-muted-foreground'>{t('launch_close_hint')}</p>}
              </div>
            )
        )}
      </div>
    </Modal>
  );
}
