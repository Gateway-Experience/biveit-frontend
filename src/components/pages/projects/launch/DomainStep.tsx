import _ from 'lodash';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { CheckIcon, SearchIcon, SparklesIcon } from 'lucide-react';

import Info from 'src/components/common/Info';
import { Spinner } from 'src/components/common/Spinner';
import { DnsRecordsTable } from 'src/components/pages/projects/launch/LaunchProgress';
import { Button } from 'src/components/shadui/button';
import { Input } from 'src/components/shadui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from 'src/components/shadui/tabs';
import { LAUNCH_QUERY_KEY, checkOwnDomain, getSubdomainSuggestion, searchLaunchDomains } from 'src/services/launch';
import { formatMoney, getCurrency } from 'src/services/pricing';
import type { DomainChoice, DomainOffer } from 'src/types/launch';

// Intentions: the launch dialog's domain question -- a hosted site needs one: buy it through us, use the user's own,
// or take a free subdomain of ours (<slug>.biveitapp.com, the name suggested from the site; only when the server
// offers them, `subdomainParent`). Buying: at first, ideas around the project's name; then whatever they search for
// (on the Search button or Enter -- not as they type: each search asks the registrar, and half-typed names aren't
// worth it). Each shows its price, struck through to free for the first year when the plan is yearly. Own: the two DNS records to add and
// whether they're found yet (re-checked every few seconds) -- not ready yet is a warning, not a stop.
// `canBuy`: false while purchases are closed, which leaves just the ways that cost nothing.
// `hasDiscount`: whether discountable domains get the domain discount this time (yearly plan; today, the first year
// free); `onSwitchToYearly` offers that switch
// from the monthly plan (absent when it doesn't apply).

const _OWN_RECHECK_MS = 30000;

const _TAB_TRIGGER_CLASS = 'h-auto min-h-9 min-w-0 flex-1 py-1.5 leading-tight whitespace-normal';

type DomainTab ='buy' | 'own' | 'subdomain';

export default function DomainStep({ projectId, canBuy, hasDiscount, subdomainParent, onSwitchToYearly, onAskAgent, onChoose, onBack }: {
  projectId: number;
  canBuy: boolean;
  hasDiscount: boolean;
  subdomainParent: string | null;
  onSwitchToYearly?: () => void;
  onAskAgent: () => void;
  onChoose: (domain: DomainChoice) => void;
  onBack?: () => void;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<DomainTab>(canBuy ? 'buy' : 'own');

  return (
    <div className='flex flex-col gap-4' data-component='launch-domain-step'>
      <Tabs value={tab} onValueChange={value => setTab(value as DomainTab)}>
        {/* Three labels side by side don't fit a phone in some languages (Vietnamese), so they wrap onto two lines
            and the bar grows taller, rather than staying on one line and overflowing the dialog. */}
        <TabsList className='w-full group-data-horizontal/tabs:h-auto'>
          {canBuy && <TabsTrigger value='buy' className={_TAB_TRIGGER_CLASS}>{t('launch_domain_tab_buy')}</TabsTrigger>}
          <TabsTrigger value='own' className={_TAB_TRIGGER_CLASS}>{t('launch_domain_tab_own')}</TabsTrigger>
          {subdomainParent && <TabsTrigger value='subdomain' className={_TAB_TRIGGER_CLASS}>{t('launch_domain_tab_subdomain')}</TabsTrigger>}
        </TabsList>
        {canBuy && (
          <TabsContent value='buy' className='pt-3'>
            <BuyDomain projectId={projectId} hasDiscount={hasDiscount} onSwitchToYearly={onSwitchToYearly} onChoose={onChoose} />
          </TabsContent>
        )}
        <TabsContent value='own' className='pt-3'>
          <OwnDomain projectId={projectId} onChoose={onChoose} />
        </TabsContent>
        {subdomainParent && (
          <TabsContent value='subdomain' className='pt-3'>
            <FreeSubdomain projectId={projectId} parent={subdomainParent} onChoose={onChoose} />
          </TabsContent>
        )}
      </Tabs>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        {onBack ? <Button variant='ghost' onClick={onBack}>{t('launch_back')}</Button> : <span />}
        <Button variant='link' size='sm' className='text-muted-foreground' onClick={onAskAgent} data-action='ask-agent'>
          <SparklesIcon data-icon='inline-start' />
          {t('launch_domain_ask_agent')}
        </Button>
      </div>
    </div>
  );
}

// The exact domain a search was for, the way the BE reads one (lower-cased; scheme, www., any path and characters a
// domain can't have dropped), or
// null for a bare name ("bikes" has no single exact domain).
const _toSearchedDomain = (query: string) => {
  const host = _.head(_.split(_.toLower(_.trim(query)).replace(/^https?:\/\//, '').replace(/^www\./, ''), '/')) ?? '';
  const domain = host.replace(/[^a-z0-9.-]/g, '');
  return _.includes(domain, '.') ? domain : null;
};

function BuyDomain({ projectId, hasDiscount, onSwitchToYearly, onChoose }: {
  projectId: number;
  hasDiscount: boolean;
  onSwitchToYearly?: () => void;
  onChoose: (domain: DomainChoice) => void;
}) {
  const { t, i18n } = useTranslation();
  // `query`: what's in the box; `searchedQuery`: what the results are for (set on Search -- empty brings the ideas back).
  const [query, setQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');
  const [selected, setSelected] = useState<DomainOffer | null>(null);
  const { data: offers, isFetching, isError } = useQuery({
    queryKey: [LAUNCH_QUERY_KEY, projectId, 'domains', searchedQuery],
    queryFn: () => searchLaunchDomains(projectId, searchedQuery),
    staleTime: 60 * 1000,
    // REGISTRAR_BUSY: the registrar is rate-limiting us, and retrying straight away only keeps it that way.
    retry: (failureCount, error) => _.get(error, 'data.detail') !== 'REGISTRAR_BUSY' && failureCount < 3,
  });
  const currency = getCurrency();
  const money = (amount: number) => formatMoney(amount, currency, i18n.language);
  // Only what can be bought here -- except the exact domain they searched for, whatever it is, so they get an answer
  // about it (taken, or not sold here). The BE sends everything, flags and all: the agent uses the same answer.
  const searchedDomain = _toSearchedDomain(searchedQuery);
  const shownOffers = _.filter(offers, offer => offer.sold || offer.domain === searchedDomain);

  return (
    <div className='flex flex-col gap-3'>
      <form
        className='flex gap-2'
        onSubmit={event => {
          event.preventDefault();
          setSearchedQuery(_.trim(query));
        }}
      >
        <div className='relative flex-1'>
          <SearchIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('launch_domain_search_placeholder')} className='pl-9' data-input='domain-search' />
        </div>
        <Button type='submit' variant='outline' disabled={isFetching} data-action='domain-search'>
          {isFetching && <Spinner data-icon='inline-start' />}
          {t('launch_domain_search_button')}
        </Button>
      </form>
      {!searchedQuery && <p className='text-xs font-medium text-muted-foreground'>{t('launch_domain_suggestions')}</p>}
      {isFetching && !offers && <div className='flex justify-center py-6'><Spinner className='size-5 text-muted-foreground' /></div>}
      {isError && <p className='text-sm text-destructive'>{t('launch_error_generic')}</p>}
      {offers && _.isEmpty(shownOffers) && <p className='text-sm text-muted-foreground'>{t('launch_domain_none_found')}</p>}
      <div className={cn('flex max-h-72 flex-col gap-1.5 overflow-y-auto', isFetching && 'opacity-60')}>
        {_.map(shownOffers, offer => {
          const isFree = hasDiscount && offer.discountable;
          const isSelected = selected?.domain === offer.domain;
          return (
            <button
              key={offer.domain}
              type='button'
              disabled={!offer.sold}
              onClick={() => setSelected(offer)}
              data-domain={offer.domain}
              className={cn(
                'flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
                offer.sold ? 'hover:bg-muted/50' : 'cursor-not-allowed opacity-60',
                isSelected && 'border-primary bg-muted',
              )}
            >
              <span className='flex min-w-0 items-center gap-2'>
                {isSelected && <CheckIcon className='size-4 shrink-0 text-brand-strong' />}
                <span className='truncate font-medium'>{offer.domain}</span>
              </span>
              <span className='shrink-0 text-right text-xs'>
                {!offer.available && <span className='text-muted-foreground'>{t('launch_domain_taken')}</span>}
                {offer.available && !offer.sold && <span className='text-muted-foreground'>{t('launch_domain_not_sold')}</span>}
                {offer.sold && offer.prices && (isFree
                  ? (
                    <span>
                      <s className='text-muted-foreground'>{money(offer.prices[currency])}</s>
                      {' '}<strong>{money(0)}</strong> {t('launch_domain_first_year')}
                      <Info text={t('launch_domain_free_info', { price: money(offer.prices[currency]) })} leftSpacing='0.25rem' />
                    </span>
                  )
                  : <strong>{t('launch_domain_per_year', { price: money(offer.prices[currency]) })}</strong>)}
                {offer.sold && !hasDiscount && offer.discountable && onSwitchToYearly && (
                  <span className='block text-muted-foreground'>{t('launch_domain_free_with_yearly')}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {selected && !hasDiscount && selected.discountable && onSwitchToYearly && (
        <Button variant='outline' size='sm' className='self-start' onClick={onSwitchToYearly} data-action='switch-yearly'>
          {t('launch_domain_switch_yearly')}
        </Button>
      )}
      <Button
        disabled={!selected}
        onClick={() => selected && selected.price_per_year !== null && selected.prices && onChoose({
          kind: 'buy', name: selected.domain, price_per_year: selected.price_per_year, prices: selected.prices, discountable: selected.discountable,
        })}
        data-action='choose-domain'
      >
        {t('launch_continue')}
      </Button>
    </div>
  );
}

function OwnDomain({ projectId, onChoose }: { projectId: number; onChoose: (domain: DomainChoice) => void }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const [checkedDomain, setCheckedDomain] = useState<string | null>(null);
  const { data: check, isFetching } = useQuery({
    queryKey: [LAUNCH_QUERY_KEY, projectId, 'own-domain', checkedDomain],
    queryFn: () => checkOwnDomain(projectId, checkedDomain as string),
    enabled: !!checkedDomain,
    // Keep looking while they add the records; done once both are found or it can't be used at all.
    refetchInterval: query => (query.state.data && (query.state.data.verified || query.state.data.blocked) ? false : _OWN_RECHECK_MS),
  });

  return (
    <div className='flex flex-col gap-3'>
      <form className='flex gap-2' onSubmit={event => { event.preventDefault(); setCheckedDomain(_.trim(typed) || null); }}>
        <Input value={typed} onChange={event => setTyped(event.target.value)} placeholder={t('launch_own_placeholder')} data-input='own-domain' />
        <Button type='submit' variant='outline' disabled={!_.trim(typed) || isFetching} data-action='check-own-domain'>
          {isFetching && <Spinner data-icon='inline-start' />}
          {t('launch_own_check')}
        </Button>
      </form>
      {check?.blocked && <p className='text-sm text-destructive'>{t(`launch_own_blocked_${check.blocked}`)}</p>}
      {check && !check.blocked && (
        <>
          <p className='text-sm'>{t('launch_own_records_intro')}</p>
          <div className='rounded-xl border p-3'><DnsRecordsTable records={check.records} /></div>
          {check.verified
            ? <p className='text-sm text-brand-strong'>{t('launch_own_ready')}</p>
            : <p className='text-sm text-muted-foreground'>{t('launch_own_not_ready_warning', { domain: check.domain })}</p>}
          <Button onClick={() => onChoose({ kind: 'own', name: check.domain, records: check.records })} data-action='choose-own-domain'>
            {t('launch_continue')}
          </Button>
        </>
      )}
    </div>
  );
}

// A free subdomain: the suggested name ready to take, or edited into one the user likes better. Taken and reserved
// names are refused when it's picked (at review), sending the user back here.
function FreeSubdomain({ projectId, parent, onChoose }: { projectId: number; parent: string; onChoose: (domain: DomainChoice) => void }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState<string | null>(null);
  const { data: suggestion, isFetching, isError } = useQuery({
    queryKey: [LAUNCH_QUERY_KEY, projectId, 'subdomain-suggestion'],
    queryFn: () => getSubdomainSuggestion(projectId),
    staleTime: Infinity,
  });
  // The suggestion fills the box until the user types their own. Read the way the backend reads it (lower case, no
  // spaces around); whether it's free or allowed is the backend's to say, when it's picked.
  const slug = _.toLower(_.trim(typed ?? suggestion?.slug ?? ''));
  const isWellFormed = /^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])$/.test(slug);

  return (
    <div className='flex flex-col gap-3' data-component='free-subdomain'>
      <p className='text-sm text-muted-foreground'>{t('launch_subdomain_intro')}</p>
      {isFetching && !suggestion && <div className='flex justify-center py-4'><Spinner className='size-5 text-muted-foreground' /></div>}
      {isError && <p className='text-sm text-destructive'>{t('launch_error_generic')}</p>}
      {(suggestion || isError) && (
        <div className='flex items-center gap-2'>
          <Input value={typed ?? suggestion?.slug ?? ''} onChange={event => setTyped(event.target.value)} className='flex-1' data-input='subdomain-slug' />
          <span className='shrink-0 text-sm text-muted-foreground'>.{parent}</span>
        </div>
      )}
      {slug && !isWellFormed && <p className='text-xs text-destructive'>{t('launch_error_SUBDOMAIN_INVALID')}</p>}
      <p className='text-xs text-muted-foreground'>{t('launch_subdomain_disclaimer')}</p>
      <Button
        disabled={!isWellFormed}
        onClick={() => onChoose({ kind: 'subdomain', name: `${slug}.${parent}`, slug })}
        data-action='choose-subdomain'
      >
        {t('launch_continue')}
      </Button>
    </div>
  );
}
