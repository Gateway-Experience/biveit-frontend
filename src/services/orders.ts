import { callBe } from 'src/utils/request';
import type { Order } from 'src/types/order';

// Kept out of the persisted cache, like the launch status (see main.tsx): what's been paid is always read fresh.
const ORDERS_QUERY_KEY = 'orders';

// Everything the user has bought, newest first.
async function getOrders(): Promise<Order[]> {
  return callBe('/me/orders');
}

export { ORDERS_QUERY_KEY, getOrders };
