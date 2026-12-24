import type { Currency } from 'src/types/launch';

export type OrderStatus = 'trialing' | 'active' | 'past_due' | 'cancelled' | 'pending' | 'ended' | 'refunded';

// One payment of an order, in whole units of its currency. price: before tax; refunded: tax included.
export type OrderPayment = { paid_at: string | null; price: number; tax: number; total: number; refunded: number };

// What someone bought from us, as the BE gives it (biveit-backend services/orders.to_order, which explains each field).
export type Order = {
  id: number;
  number: string;
  product: 'one_time' | 'plan' | 'domain';
  plan: 'ai_design' | 'specialist' | 'monthly' | 'yearly' | 'one_time' | null;
  domain: string | null;
  project_id: number;
  project_name: string | null;
  is_project_open: boolean;
  ordered_at: string;
  status: OrderStatus;
  currency: Currency;
  price: number | null;
  regular_price: number | null;
  interval: 'month' | 'year' | null;
  renews_at: string | null;
  ends_at: string | null;
  trial_ends_at: string | null;
  terms_version: string | null;
  payments: OrderPayment[] | null;
};
