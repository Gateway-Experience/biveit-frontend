import { useTranslation } from 'react-i18next';
import { cn } from 'cn';

import { SALE_PERCENT_OFF } from 'src/utils/constants';

// Intentions: while a plan's on sale, its usual price crossed out, put just before the sale price, plus the sale's
// "30% off" tag. Display only: the price beside it is what they pay.
// `price`: the regular price, already formatted.
export default function RegularPrice({ price, className }: { price: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <span data-component='regular-price' className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
      <s className='text-muted-foreground'>{price}</s>
      <span className='rounded-full bg-brand-light px-1.5 py-0.5 text-[0.6875rem] leading-none font-bold text-brand-ink'>
        {t('pricing_sale_percent_off', { percent: SALE_PERCENT_OFF })}
      </span>
    </span>
  );
}
