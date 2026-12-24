import _ from 'lodash';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { RocketIcon } from 'lucide-react';

import { useNotification } from 'src/components/common/NotificationProvider';
import PlanList from 'src/components/common/PlanList';
import { Spinner } from 'src/components/common/Spinner';
import LaunchSteps from 'src/components/pages/projects/deploy/LaunchSteps';
import SiteShowcase from 'src/components/pages/projects/deploy/SiteShowcase';
import LaunchProgress, { DnsRecordsTable } from 'src/components/pages/projects/launch/LaunchProgress';
import { Button } from 'src/components/shadui/button';
import { DialogDescription, DialogTitle } from 'src/components/shadui/dialog';
import {
  LAUNCH_QUERY_KEY, activateLaunchDomain, checkOwnDomain, downloadCode, getDomainSwitch, redeploySite, removeLaunchDomain, upgradePlan,
} from 'src/services/launch';
import { formatMoney } from 'src/services/pricing';
import type { LaunchStatus, OpenLaunchDialog } from 'src/types/launch';
import { PATHS } from 'src/utils/constants';

// The celebration's blocks come in one after another, once the pop-up itself has risen into place.
// `both` keeps each one hidden during its delay instead of flashing in first.
const _ENTER_CLASS = 'animate-in fade-in-0 slide-in-from-bottom-3 duration-500 ease-out [animation-fill-mode:both]';

// How often a domain switch in progress is asked about.
const _SWITCH_POLL_MS = 3000;

// What to tell the user about a domain whose setup failed, by what failed.
const _SETUP_FAILURE_MESSAGES = {
  dns: 'launch_setup_failed_dns',
  certificate: 'launch_setup_failed',
  release: 'launch_setup_failed_release',
} as const;

// [Pure]
function _getEnterStyle(order: number) {
  return { animationDelay: `${200 + order * 90}ms` };
}

// Original purpose: the project's Launch tab, once the user has signed off the built site (build_approved_at) --
// the offer to launch until something's bought, then where the launch stands (services/launch's status): going
// live, the plan (and moving monthly to yearly), the domains (switching, one that broke), redeploying, downloading
// the code.
// `variant`: 'tab' is the steady tab. 'celebration' is the pop-up at the moment of sign-off: only the offer, roomier,
// headlined "Your site is ready!", and animated in -- and it must sit inside a dialog, since its headline and pitch
// become the dialog's title and description.
// In the tab, the offer fills the pane: their site in a browser window going live (SiteShowcase), the plans, and what
// happens next (LaunchSteps). The pop-up's plan list is as wide as the tab's (its frame is sized for that,
// SiteReadyModal), so the two read the same, row for row. Fills whatever box it's given; scrolls when it's taller.
export default function DeployPanel({ variant = 'tab', projectId, projectName, sitePictureUrl = null, status, onLaunch, className }: {
  variant?: 'tab' | 'celebration';
  projectId: number;
  projectName: string;
  // The site's latest snapshot, for the tab's showcase; null before there is one.
  sitePictureUrl?: string | null;
  // Undefined while loading.
  status?: LaunchStatus;
  onLaunch: OpenLaunchDialog;
  className?: string;
}) {
  const isCelebration = variant === 'celebration';
  const showsOffer = isCelebration || status?.stage === 'not_paid';

  return (
    // A column, so the content can grow to the pane's full height (and still scroll once it's taller).
    <div data-component='deploy-panel' data-variant={variant} data-stage={status?.stage} className={cn('flex min-h-0 flex-col overflow-y-auto', className)}>
      <div className={cn('mx-auto flex w-full shrink-0 grow flex-col', isCelebration ? 'max-w-xl gap-7 px-6 pt-12 pb-10 sm:px-8' : 'max-w-xl gap-5 px-5 py-6')}>
        {!isCelebration && !status && <div className='flex justify-center py-10'><Spinner className='size-5 text-muted-foreground' /></div>}
        {showsOffer && isCelebration && <LaunchOffer isCelebration canLaunch={!!status?.purchases_open} onLaunch={() => onLaunch('new', { source: 'offer_celebration' })} />}
        {/* The tab's offer: the showcase and plans together, what happens next pushed to the bottom. */}
        {showsOffer && !isCelebration && (
          <div className='flex grow flex-col justify-between gap-8'>
            <LaunchOffer
              isCelebration={false}
              showcase={<SiteShowcase projectName={projectName} pictureUrl={sitePictureUrl} className='mx-auto max-w-[16rem] sm:mx-0 sm:w-56 sm:shrink-0' />}
              canLaunch={!!status?.purchases_open}
              onLaunch={() => onLaunch('new', { source: 'offer_tab' })}
            />
            <LaunchSteps />
          </div>
        )}
        {!showsOffer && status && <LaunchState projectId={projectId} projectName={projectName} status={status} onLaunch={onLaunch} />}
      </div>
    </div>
  );
}

// What it costs (PlanList), then on to the launch dialog, which asks for the choice. `canLaunch`: false while purchases
// are closed -- the button then says "Coming soon" and does nothing.
// `showcase` (the tab only): the picture of their site going live, beside the headline where there's room, above it
// otherwise.
function LaunchOffer({ isCelebration, showcase, canLaunch, onLaunch }: {
  isCelebration: boolean;
  showcase?: React.ReactNode;
  canLaunch: boolean;
  onLaunch: () => void;
}) {
  const { t } = useTranslation();
  // Each block's entrance, only when celebrating.
  const enter = (order: number) => (isCelebration ? { className: _ENTER_CLASS, style: _getEnterStyle(order) } : {});
  const Title = isCelebration ? DialogTitle : 'h2';
  const Description = isCelebration ? DialogDescription : 'p';

  return (
    <>
      <div className={cn('text-center', showcase && 'flex flex-col items-center gap-4 sm:flex-row sm:gap-6 sm:text-left')}>
        {showcase}
        {/* The pop-up's rocket; in the tab, the showcase does that job. */}
        {isCelebration && (
          <div className='mx-auto mb-5 flex size-16 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-lg animate-in fade-in-0 zoom-in-50 spin-in-12 duration-500 ease-out [animation-fill-mode:both] [animation-delay:150ms]'>
            <RocketIcon className='size-8' />
          </div>
        )}
        <div {...enter(1)}>
          <Title className={cn('font-heading font-bold tracking-[-0.02em]', isCelebration ? 'text-3xl' : 'text-xl')}>
            {t(isCelebration ? 'deploy_ready_title' : 'deploy_title')}
          </Title>
          <Description className={cn('text-muted-foreground', isCelebration ? 'mt-3 text-base' : 'mt-1.5 text-sm')}>
            {t('deploy_body')}
          </Description>
        </div>
      </div>
      <div {...enter(2)}>
        <div className='rounded-2xl border bg-card p-5'>
          <PlanList />
          <Button size='lg' className='mt-5 w-full' disabled={!canLaunch} onClick={onLaunch} data-action='launch'>
            {t(canLaunch ? 'launch_cta' : 'pricing_coming_soon')}
          </Button>
          {/* A new tab: this sits in the project workspace (or its celebration pop-up), which shouldn't be left. */}
          <Link to={PATHS.pricing} target='_blank' className='mt-3 block text-center text-xs text-muted-foreground hover:text-foreground hover:underline'>
            {t('pricing_see_details')}
          </Link>
        </div>
      </div>
    </>
  );
}

function LaunchState({ projectId, projectName, status, onLaunch }: {
  projectId: number;
  projectName: string;
  status: LaunchStatus;
  onLaunch: OpenLaunchDialog;
}) {
  const { t, i18n } = useTranslation();
  const notify = useNotification();
  const formatDate = (date: string) => new Date(date).toLocaleDateString(i18n.language);
  // Dates go into translations unescaped: React escapes what it renders, and i18next's own escaping would show
  // their slashes as &#x2F;.
  const unescaped = { interpolation: { escapeValue: false } };
  const { mutate: redeploy, isPending: isRedeploying } = useMutation({
    mutationFn: () => redeploySite(projectId),
    onSuccess: () => notify('success', t('launch_redeploy_started')),
    onError: error => {
      const until = _.get(error, 'data.until');
      notify('error', until ? t('launch_redeploy_cooldown', { time: new Date(until).toLocaleTimeString(i18n.language), ...unescaped }) : t('launch_error_generic'));
    },
  });
  const { mutate: download, isPending: isDownloading } = useMutation({
    mutationFn: () => downloadCode(projectId, projectName),
    onError: () => notify('error', t('launch_error_generic')),
  });
  const queryClient = useQueryClient();
  // The one domain whose DNS records are showing (opened by hand, or by a switch refused for missing records).
  const [recordsDomain, setRecordsDomain] = useState<string | null>(null);
  // The switch the user started from here (its operation id), followed until it's done -- only to tell them how it went.
  const [switchOperationId, setSwitchOperationId] = useState<string | null>(null);
  // The domain whose Remove is asking "are you sure?" (one at a time).
  const [confirmingRemoval, setConfirmingRemoval] = useState<string | null>(null);
  const { mutate: removeDomain, isPending: isRemoving } = useMutation({
    mutationFn: (domain: string) => removeLaunchDomain(projectId, domain),
    onSuccess: (_result, domain) => {
      notify('success', t('launch_domain_removed', { domain }));
      setConfirmingRemoval(null);
      queryClient.invalidateQueries({ queryKey: [LAUNCH_QUERY_KEY, projectId] });
    },
    onError: (error, domain) => {
      const code: string = _.get(error, 'data.detail') || '';
      notify('error', t(`launch_error_${code}`, { domain, defaultValue: t('launch_error_generic') }));
    },
  });
  const { mutate: activateDomain, isPending: isActivating, variables: activatingDomain } = useMutation({
    mutationFn: (domain: string) => activateLaunchDomain(projectId, domain),
    onSuccess: (result, domain) => {
      notify('success', t('launch_domain_switching', { domain }));
      setSwitchOperationId(result.operation_id);
      queryClient.invalidateQueries({ queryKey: [LAUNCH_QUERY_KEY, projectId] });
    },
    onError: (error, domain) => {
      const code: string = _.get(error, 'data.detail') || '';
      notify('error', t(`launch_error_${code}`, { domain, defaultValue: t('launch_error_generic') }));
      if (code === 'DOMAIN_NOT_VERIFIED') {
        setRecordsDomain(domain);
      }
    },
  });
  const { data: domainSwitch } = useQuery({
    queryKey: [LAUNCH_QUERY_KEY, projectId, 'switch', switchOperationId],
    queryFn: () => getDomainSwitch(projectId, switchOperationId as string),
    enabled: !!switchOperationId,
    refetchInterval: query => (query.state.data && query.state.data.state !== 'running' ? false : _SWITCH_POLL_MS),
  });
  // Done: the status shows the new active domain (or still the old one).
  useEffect(() => {
    if (domainSwitch && domainSwitch.state !== 'running') {
      queryClient.invalidateQueries({ queryKey: [LAUNCH_QUERY_KEY, projectId, 'status'] });
      if (domainSwitch.state === 'succeeded') {
        notify('success', t('launch_domain_switched', { domain: domainSwitch.domain }));
      }
    }
  }, [domainSwitch?.state]); // eslint-disable-line react-hooks/exhaustive-deps -- once per outcome
  const failedSwitch = domainSwitch && (domainSwitch.state === 'failed' || domainSwitch.state === 'interrupted') ? domainSwitch : null;
  const [isConfirmingUpgrade, setIsConfirmingUpgrade] = useState(false);
  const { mutate: upgrade, isPending: isUpgrading } = useMutation({
    mutationFn: () => upgradePlan(projectId),
    onSuccess: () => {
      notify('success', t('launch_upgraded'));
      setIsConfirmingUpgrade(false);
      queryClient.invalidateQueries({ queryKey: [LAUNCH_QUERY_KEY, projectId] });
    },
    onError: error => {
      const code: string = _.get(error, 'data.detail') || '';
      notify('error', t(`launch_error_${code}`, { defaultValue: t('launch_error_generic') }));
    },
  });
  const isGoingLive = _.includes(['registering_domain', 'waiting_dns', 'deploying', 'failed', 'live'], status.stage);
  const canRedeploy = status.access.can_host && !!status.domain && !status.deployment.deploying;
  const planName = status.plan ? t(`launch_plan_${status.plan.plan}`) : '';
  // A running monthly plan that isn't cancelled can move to yearly (while anything can be bought).
  const canUpgrade = status.purchases_open && status.plan?.plan === 'monthly' && !status.plan.ends_at;
  // In the currency they already pay in, whatever this device would be shown.
  const yearlyPrice = status.plan && _.find(status.plans, { key: 'yearly' })?.prices[status.plan.currency];
  const setupFailure = status.setup_failure;

  return (
    <div className='flex flex-col gap-5' data-component='launch-state'>
      {isGoingLive && <LaunchProgress status={status} />}
      {status.stage === 'choose_domain' && (
        <div className='flex flex-col gap-3'>
          <p className='text-sm'>
            {status.registration_failure
              ? t('launch_domain_failed', { domain: status.registration_failure.domain })
              : t('launch_choose_domain_body')}
          </p>
          <Button className='self-start' onClick={() => onLaunch('domain', { source: 'choose_domain' })} data-action='choose-domain'>{t('launch_choose_domain')}</Button>
        </div>
      )}
      {status.stage === 'not_servable' && status.domain && (
        <div className='flex flex-col gap-3 rounded-xl border border-destructive/40 p-3' data-component='domain-not-servable'>
          <p className='text-sm text-destructive'>{t('launch_domain_not_servable', { domain: status.domain.domain })}</p>
          {status.domain.check && <DnsRecordsTable records={status.domain.check.records} />}
        </div>
      )}
      {setupFailure && !status.setting_up && (
        <div className='flex flex-col gap-2' data-component='setup-failure' data-cause={setupFailure.cause}>
          <p className='text-sm text-destructive'>{t(_SETUP_FAILURE_MESSAGES[setupFailure.cause], { domain: setupFailure.domain })}</p>
          {/* Only an automatic first attempt happens: from here on, trying again is the user's (refused while a user's
              own domain still lacks its records). */}
          <Button variant='outline' size='sm' className='self-start' disabled={isActivating} onClick={() => activateDomain(setupFailure.domain)} data-action='retry-setup'>
            {isActivating && <Spinner data-icon='inline-start' />}
            {t('launch_setup_retry')}
          </Button>
        </div>
      )}
      {failedSwitch && (
        <div className='flex flex-col gap-2' data-component='switch-failure' data-cause={failedSwitch.cause}>
          <p className='text-sm text-destructive'>
            {failedSwitch.cause
              ? t(_SETUP_FAILURE_MESSAGES[failedSwitch.cause], { domain: failedSwitch.domain })
              : t('launch_error_generic')}
          </p>
          <Button variant='outline' size='sm' className='self-start' disabled={isActivating} onClick={() => activateDomain(failedSwitch.domain)} data-action='retry-switch'>
            {isActivating && <Spinner data-icon='inline-start' />}
            {t('launch_setup_retry')}
          </Button>
        </div>
      )}
      {(status.stage === 'code_only' || status.stage === 'ended') && (
        <div className='flex flex-col gap-3'>
          <p className='text-sm'>{t(status.stage === 'ended' ? 'launch_ended_body' : 'launch_owned_code_note')}</p>
          <Button className='self-start' disabled={!status.purchases_open} onClick={() => onLaunch('new', { source: 'host_it' })} data-action='host-it'>
            {t(status.purchases_open ? 'launch_cta' : 'pricing_coming_soon')}
          </Button>
        </div>
      )}

      <dl className='grid grid-cols-[minmax(6rem,max-content)_1fr] gap-x-4 gap-y-1.5 text-sm'>
        {status.plan && (
          <>
            <dt className='text-muted-foreground'>{t('launch_review_plan_line', { plan: planName })}</dt>
            <dd>
              {status.plan.ends_at
                ? t('launch_plan_ends', { date: formatDate(status.plan.ends_at), ...unescaped })
                : status.plan.renews_at && t('launch_plan_renews', { date: formatDate(status.plan.renews_at), ...unescaped })}
              {canUpgrade && !isConfirmingUpgrade && (
                <Button variant='link' size='sm' className='ml-2 h-auto px-0' onClick={() => setIsConfirmingUpgrade(true)} data-action='upgrade-plan'>
                  {t('launch_upgrade_yearly')}
                </Button>
              )}
            </dd>
          </>
        )}
        {status.access.edit_until && (
          <>
            <dt className='text-muted-foreground'>{t(`launch_plan_${status.one_time?.plan || 'one_time'}`)}</dt>
            <dd>{t('launch_edits_until', { date: formatDate(status.access.edit_until), ...unescaped })}</dd>
          </>
        )}
      </dl>
      {isConfirmingUpgrade && (
        <div className='flex flex-col gap-2 rounded-xl border p-3 text-sm' data-component='upgrade-confirm'>
          <p>{t('launch_upgrade_confirm_body', { price: status.plan && yearlyPrice ? formatMoney(yearlyPrice, status.plan.currency, i18n.language) : '', ...unescaped })}</p>
          <div className='flex gap-2'>
            <Button size='sm' disabled={isUpgrading} onClick={() => upgrade()} data-action='confirm-upgrade'>
              {isUpgrading && <Spinner data-icon='inline-start' />}
              {t('launch_upgrade_confirm')}
            </Button>
            <Button size='sm' variant='ghost' disabled={isUpgrading} onClick={() => setIsConfirmingUpgrade(false)}>{t('project_action_cancel')}</Button>
          </div>
        </div>
      )}

      {status.access.can_host && !_.isEmpty(status.site_domains) && (
        <div className='flex flex-col gap-2' data-component='launch-domains'>
          <h3 className='text-sm font-medium text-muted-foreground'>{t('launch_domains_title')}</h3>
          {_.map(status.site_domains, row => (
            <div key={row.domain} className='flex flex-col gap-2 rounded-xl border px-3 py-2 text-sm' data-domain={row.domain} data-active={row.active}>
              <div className='flex items-center justify-between gap-3'>
                <span className='min-w-0 break-all'>{row.domain}</span>
                {row.active && <span className='shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-brand-strong'>{t('launch_domain_active')}</span>}
                {!row.active && status.setting_up === row.domain && (
                  <span className='flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground'><Spinner className='size-3.5' />{t('launch_domain_setting_up')}</span>
                )}
                {!row.active && status.setting_up !== row.domain && (
                  <span className='flex shrink-0 items-center gap-1'>
                    {row.kind === 'external' && !row.servable && <span className='text-xs text-muted-foreground'>{t('launch_domain_records_missing')}</span>}
                    {row.kind === 'external' && (
                      <Button variant='ghost' size='sm' onClick={() => setRecordsDomain(recordsDomain === row.domain ? null : row.domain)} data-action='toggle-records'>
                        {t(recordsDomain === row.domain ? 'launch_domain_hide_records' : 'launch_domain_show_records')}
                      </Button>
                    )}
                    {/* A bought domain the site doesn't have yet: on its way (public DNS catching up), set up on its own. */}
                    {!status.domain && row.kind === 'purchased' && status.stage === 'waiting_dns' && (
                      <span className='flex items-center gap-1.5 text-xs text-muted-foreground'><Spinner className='size-3.5' />{t('launch_domain_connecting')}</span>
                    )}
                    {/* Only for moving a live site to another domain: with no active domain yet, the first one is set up by
                        itself once it's ready (backend fulfilment), and starting it early would just fail. */}
                    {row.servable && status.domain && (
                      <Button variant='ghost' size='sm' disabled={isActivating || !!status.setting_up} onClick={() => activateDomain(row.domain)} data-action='use-domain'>
                        {isActivating && activatingDomain === row.domain && <Spinner data-icon='inline-start' />}
                        {t('launch_domain_use')}
                      </Button>
                    )}
                    {/* One bought through us stays (still billed); the BE refuses it anyway. */}
                    {row.kind !== 'purchased' && confirmingRemoval !== row.domain && (
                      <Button variant='ghost' size='sm' className='text-muted-foreground' disabled={isRemoving} onClick={() => setConfirmingRemoval(row.domain)} data-action='remove-domain'>
                        {t('launch_domain_remove')}
                      </Button>
                    )}
                  </span>
                )}
              </div>
              {confirmingRemoval === row.domain && !row.active && (
                <div className='flex flex-wrap items-center gap-2' data-component='remove-domain-confirm'>
                  <span className='text-muted-foreground'>{t('launch_domain_remove_confirm', { domain: row.domain })}</span>
                  <Button size='sm' variant='destructive' disabled={isRemoving} onClick={() => removeDomain(row.domain)} data-action='confirm-remove-domain'>
                    {isRemoving && <Spinner data-icon='inline-start' />}
                    {t('launch_domain_remove')}
                  </Button>
                  <Button size='sm' variant='ghost' disabled={isRemoving} onClick={() => setConfirmingRemoval(null)}>{t('project_action_cancel')}</Button>
                </div>
              )}
              {recordsDomain === row.domain && !row.active && (
                <OwnDomainRecords projectId={projectId} domain={row.domain} />
              )}
            </div>
          ))}
          {/* Always there: adding one never moves a live site onto it -- switching ("Use this domain") is its own step. */}
          <Button variant='link' size='sm' className='self-start px-0' onClick={() => onLaunch('domain', { source: 'add_domain' })} data-action='add-domain'>
            {t('launch_domain_add')}
          </Button>
        </div>
      )}

      <div className='flex flex-wrap gap-2'>
        {status.access.can_host && status.domain && (
          <Button variant='outline' disabled={!canRedeploy || isRedeploying} onClick={() => redeploy()} data-action='redeploy'>
            {isRedeploying && <Spinner data-icon='inline-start' />}
            {t('launch_redeploy')}
          </Button>
        )}
        {status.access.can_download && (
          <Button variant='outline' disabled={isDownloading} onClick={() => download()} data-action='download-code'>
            {isDownloading && <Spinner data-icon='inline-start' />}
            {t('launch_download_code')}
          </Button>
        )}
      </div>
    </div>
  );
}

// The DNS records an attached domain of the user's own still needs before the site can move to it, re-checked
// while they're showing. Original purpose: the Launch tab's domain list, for a domain that isn't the active one --
// the site moves to it with "Use this domain" once they're found.
const _RECORDS_RECHECK_MS = 30000;

function OwnDomainRecords({ projectId, domain }: { projectId: number; domain: string }) {
  const { t } = useTranslation();
  const { data: check } = useQuery({
    queryKey: [LAUNCH_QUERY_KEY, projectId, 'own-domain', domain],
    queryFn: () => checkOwnDomain(projectId, domain),
    refetchInterval: query => (query.state.data?.verified ? false : _RECORDS_RECHECK_MS),
  });
  if (!check) {
    return <Spinner className='size-4 text-muted-foreground' />;
  }
  return (
    <div className='flex flex-col gap-2' data-component='own-domain-records'>
      <p className='text-xs text-muted-foreground'>{t('launch_own_records_intro')}</p>
      <DnsRecordsTable records={check.records} />
      <p className={cn('text-xs', check.verified ? 'text-brand-strong' : 'text-muted-foreground')}>
        {t(check.verified ? 'launch_own_ready' : 'launch_domain_records_pending_switch')}
      </p>
    </div>
  );
}
