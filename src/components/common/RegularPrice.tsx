import { useTranslation } from 'react-i18next';
import { cn } from 'cn';

import { PRICING } from 'src/utils/constants';

// Intentions: while a plan's on sale, its usual price crossed out, put just before the sale price, plus the sale's
// "30% off" tag. Renders nothing when there's no regular price (no sale, or a plan that's never on sale), so it can
// sit beside every price. Display only: the price beside it is what's charged.
// `price`: the regular price, already formatted ('' or null for none). `hasTag`: show the "30% off" tag too (off
// where it's too tight, or where the tag already shows nearby).
export default function RegularPrice({ price, hasTag = true, className }: {
  price: string | null | undefined;
  hasTag?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  if (!price) {
    return null;
  }
  return (
    <span data-component='regular-price' className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
      <s className='text-muted-foreground'>{price}</s>
      {hasTag && PRICING.salePercentOff && (
        <span className='rounded-full bg-brand-light px-1.5 py-0.5 text-[0.6875rem] leading-none font-bold text-brand-ink'>
          {t('pricing_sale_percent_off', { percent: PRICING.salePercentOff })}
        </span>
      )}
    </span>
  );
}
