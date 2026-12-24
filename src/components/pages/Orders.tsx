import _ from 'lodash';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';

import PolicyLinks, { ORDER_POLICIES } from 'src/components/common/PolicyLinks';
import { Spinner } from 'src/components/common/Spinner';
import { Badge } from 'src/components/shadui/badge';
import { Card, CardContent } from 'src/components/shadui/card';
import { ORDERS_QUERY_KEY, getOrders } from 'src/services/orders';
import { formatMoney } from 'src/services/pricing';
import { PATHS } from 'src/utils/constants';
import type { Order } from 'src/types/order';

// Dates and names go into translated text, and i18next's default escaping would turn a "/" in one into "&#x2F;".
const _UNESCAPED = { interpolation: { escapeValue: false } };

const _PERIOD_KEYS = { month: 'pricing_period_month', year: 'pricing_period_year' } as const;

function OrderDetail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className='min-w-0'>
      <dt className='text-xs text-muted-foreground'>{label}</dt>
      <dd className='mt-0.5 text-sm break-words'>{children}</dd>
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  const { t, i18n } = useTranslation();
  const money = (amount: number) => formatMoney(amount, order.currency, i18n.language);
  const toDate = (date: string) => new Date(date).toLocaleDateString(i18n.language, { dateStyle: 'medium' });
  const title = order.product === 'domain'
    ? t('launch_review_domain_line', { domain: order.domain, ..._UNESCAPED })
    : order.product === 'plan'
      ? t('launch_review_plan_line', { plan: t(`launch_plan_${order.plan}`) })
      : t(`launch_plan_${order.plan}`);
  // The old "just the code" (plan one_time) was delivered like the AI design.
  const deliveryKey = order.product !== 'one_time' ? order.product : order.plan === 'specialist' ? 'specialist' : 'ai_design';
  const promotions = _.compact([
    order.regular_price && order.price !== null && order.regular_price > order.price
    && t('orders_promotion_sale', { regular: money(order.regular_price), price: money(order.price), ..._UNESCAPED }),
    order.product === 'domain' && order.trial_ends_at && t('orders_promotion_free_year', { date: toDate(order.trial_ends_at), ..._UNESCAPED }),
  ]);

  return (
    <Card data-order={order.id}>
      <CardContent className='flex flex-col gap-4'>
        <div className='flex flex-wrap items-start justify-between gap-x-4 gap-y-2'>
          <div className='min-w-0'>
            <h2 className='font-heading text-lg font-bold break-words'>{title}</h2>
            {order.project_name && (
              <p className='text-sm text-muted-foreground'>
                {t('orders_project')}{' '}
                {order.is_project_open
                  ? <Link to={`${PATHS.projects}/${order.project_id}`} className='font-medium text-foreground hover:underline'>{order.project_name}</Link>
                  : order.project_name}
              </p>
            )}
          </div>
          <Badge variant={order.status === 'past_due' ? 'destructive' : 'secondary'}>{t(`orders_status_${order.status}`)}</Badge>
        </div>

        <dl className='grid gap-x-6 gap-y-3 sm:grid-cols-2'>
          <OrderDetail label={t('orders_date')}>{toDate(order.ordered_at)}</OrderDetail>
          <OrderDetail label={t('orders_quantity')}>1</OrderDetail>
          {order.price !== null && (
            <OrderDetail label={t('orders_price')}>
              {money(order.price)}{order.interval && ` ${t(_PERIOD_KEYS[order.interval])}`}
            </OrderDetail>
          )}
          <OrderDetail label={t('orders_payment_method')}>{t('orders_method_card')}</OrderDetail>
          {!_.isEmpty(promotions) && <OrderDetail label={t('orders_promotion')}>{_.join(promotions, ' ')}</OrderDetail>}
          {order.status !== 'ended' && order.status !== 'refunded' && (order.ends_at || order.renews_at) && (
            <OrderDetail label={t(order.ends_at ? 'orders_ends' : 'orders_renews')}>{toDate((order.ends_at || order.renews_at)!)}</OrderDetail>
          )}
          <OrderDetail label={t('orders_delivery')}>{t(`orders_delivery_${deliveryKey}`)}</OrderDetail>
          <OrderDetail label={t('orders_number')}><span className='font-mono text-xs break-all'>{order.number}</span></OrderDetail>
        </dl>

        <div className='border-t pt-3 text-sm' data-section='payments'>
          <h3 className='text-xs text-muted-foreground'>{t('orders_payments')}</h3>
          {order.payments === null && <p className='mt-1 text-muted-foreground'>{t('orders_payments_failed')}</p>}
          {order.payments && _.isEmpty(order.payments) && <p className='mt-1 text-muted-foreground'>{t('orders_payments_none')}</p>}
          <ul>
            {_.map(order.payments, (payment, index) => (
              <li key={index} className='mt-1 flex flex-wrap justify-between gap-x-4'>
                <span>{payment.paid_at && toDate(payment.paid_at)}</span>
                <span>
                  {t('orders_payment_line', { price: money(payment.price), tax: money(payment.tax), total: money(payment.total), ..._UNESCAPED })}
                  {payment.refunded > 0 && ` ${t('orders_payment_refunded', { amount: money(payment.refunded), ..._UNESCAPED })}`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className='text-xs text-muted-foreground'>
          {order.terms_version ? t('orders_agreed', { date: toDate(`${order.terms_version}T00:00:00`), ..._UNESCAPED }) : t('orders_policies')}
          {' '}<PolicyLinks policies={ORDER_POLICIES} />
        </p>
      </CardContent>
    </Card>
  );
}

// Original purpose: "Your orders", from the account menu and the profile's Billing section. The e-commerce law
// (122/2025/QH15, article 12.3) wants what a buyer agreed to kept readable in their account: each order's item, price,
// tax, promotion, delivery, payment method and conditions. Changing or cancelling stays with Polar (the Billing section).
export default function Orders() {
  const { t } = useTranslation();
  const { data: orders, isError } = useQuery({ queryKey: [ORDERS_QUERY_KEY], queryFn: getOrders });

  return (
    <div data-page='orders' className='mx-auto flex max-w-3xl flex-col gap-6'>
      <div>
        <h1 className='font-heading text-3xl font-bold tracking-[-0.03em]'>{t('orders_title')}</h1>
        <p className='mt-1 text-muted-foreground'>
          {t('orders_subtitle')}{' '}
          <Link to={PATHS.userProfile} className='font-medium text-foreground underline underline-offset-2'>{t('orders_manage')}</Link>
        </p>
      </div>
      {isError && <p className='py-10 text-center text-muted-foreground'>{t('orders_load_failed')}</p>}
      {!orders && !isError && <div className='flex justify-center py-10'><Spinner /></div>}
      {orders && _.isEmpty(orders) && <p data-section='no-orders' className='py-10 text-center text-muted-foreground'>{t('orders_empty')}</p>}
      {_.map(orders, order => <OrderCard key={order.id} order={order} />)}
    </div>
  );
}
