import { isLikelyInVietnam } from 'src/utils/common';
import { PRICING } from 'src/utils/constants';
import type { Currency, PlanKey } from 'src/types/launch';

// Yearly spread over 12 months is rounded up to this, so it never promises less than what's paid.
const _PER_MONTH_STEPS: Record<Currency, number> = { usd: 0.01, vnd: 1000 };

// [Pure-ish] The currency this visitor pays in: by where their device seems to be, whatever language they read.
function getCurrency(): Currency {
  return isLikelyInVietnam() ? 'vnd' : 'usd';
}

// [Pure] An amount the way the user's language writes money ("$19", "19 US$", "990.000 ₫"...), without cents when
// there are none.
function formatMoney(amount: number, currency: Currency, language?: string) {
  return new Intl.NumberFormat(language, {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

// [Pure] A yearly price spread over 12 months.
function getPricePerMonth(yearlyPrice: number, currency: Currency) {
  const step = _PER_MONTH_STEPS[currency];
  return Math.ceil(yearlyPrice / 12 / step) * step;
}

// [Pure] A plan's price outside the sale, to cross out beside the one the backend charges.
function getRegularPrice(planKey: PlanKey, currency: Currency) {
  const pricing = PRICING[currency];
  return {
    ai_design: pricing.aiDesign,
    specialist: pricing.specialist,
    monthly: pricing.monthly,
    yearly: pricing.yearly,
  }[planKey].regularPrice;
}

// [Pure] The prices ready to show, as i18n params — every price text takes the same ones:
//   aiDesignPrice, specialistDesignPrice  the design, paid once
//   monthlyPrice, yearlyPrice             the subscriptions
//   ...RegularPrice  the same four outside the sale, crossed out beside them
//   yearlyPerMonth   the yearly one spread over 12 months ("$29.09")
//   yearlySaving     how much yearly saves over 12 monthly payments ("25%")
//   domainFromPrice  the cheapest domain, per year
//   freeDomainMaxPrice  on yearly, the dearest domain whose first year is free
function getPriceLabels(currency: Currency, language?: string) {
  const pricing = PRICING[currency];
  const money = (amount: number) => formatMoney(amount, currency, language);
  const yearlySaving = 1 - pricing.yearly.price / (pricing.monthly.price * 12);
  return {
    aiDesignPrice: money(pricing.aiDesign.price),
    aiDesignRegularPrice: money(pricing.aiDesign.regularPrice),
    specialistDesignPrice: money(pricing.specialist.price),
    specialistDesignRegularPrice: money(pricing.specialist.regularPrice),
    monthlyPrice: money(pricing.monthly.price),
    monthlyRegularPrice: money(pricing.monthly.regularPrice),
    yearlyPrice: money(pricing.yearly.price),
    yearlyRegularPrice: money(pricing.yearly.regularPrice),
    yearlyPerMonth: money(getPricePerMonth(pricing.yearly.price, currency)),
    yearlySaving: new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0 }).format(yearlySaving),
    domainFromPrice: money(pricing.domainFromPrice),
    freeDomainMaxPrice: money(pricing.yearlyFreeDomainMaxPrice),
  };
}

// What there is to pay for, as both the Pricing page (full cards) and the Deploy tab (compact rows) show it, in two
// steps: the design once, then a plan on top to have us host it. Text is i18n keys taking getPriceLabels' params:
//   priceParam, regularPriceParam  which of getPriceLabels' prices is the plan's, and its price outside the sale
//   noteKey     an extra line under the price (yearly's per-month and saving)
//   featureKeys, priceFeatureKeys  the benefits; the second ones mention an amount (left out while prices are hidden)
//   domainKey   what the domain costs on this plan — for the subscriptions, a separate item on top of the plan
//   isBestValue highlighted, with a "Best value" badge
const PLAN_GROUPS = [
  {
    id: 'design',
    titleKey: 'pricing_group_design_title',
    bodyKey: 'pricing_group_design_body',
    plans: [
      {
        id: 'ai_design',
        nameKey: 'pricing_plan_ai_design_name',
        taglineKey: 'pricing_plan_ai_design_tagline',
        priceParam: 'aiDesignPrice',
        regularPriceParam: 'aiDesignRegularPrice',
        periodKey: 'pricing_period_once',
        noteKey: null,
        featureKeys: ['pricing_feature_download', 'pricing_feature_ai_month'],
        priceFeatureKeys: [],
        domainKey: null,
        isBestValue: false,
      },
      {
        id: 'specialist',
        nameKey: 'pricing_plan_specialist_design_name',
        taglineKey: 'pricing_plan_specialist_design_tagline',
        priceParam: 'specialistDesignPrice',
        regularPriceParam: 'specialistDesignRegularPrice',
        periodKey: 'pricing_period_once',
        noteKey: null,
        featureKeys: ['pricing_feature_everything_ai_design', 'pricing_feature_specialist'],
        priceFeatureKeys: [],
        domainKey: null,
        isBestValue: false,
      },
    ],
  },
  {
    id: 'hosting',
    titleKey: 'pricing_group_hosting_title',
    bodyKey: 'pricing_group_hosting_body',
    plans: [
      {
        id: 'monthly',
        nameKey: 'pricing_plan_monthly_name',
        taglineKey: 'pricing_plan_monthly_tagline',
        priceParam: 'monthlyPrice',
        regularPriceParam: 'monthlyRegularPrice',
        periodKey: 'pricing_period_month',
        noteKey: null,
        featureKeys: ['pricing_feature_hosting', 'pricing_feature_domain_help', 'pricing_feature_ai_always'],
        priceFeatureKeys: [],
        domainKey: 'pricing_domain_extra',
        isBestValue: false,
      },
      {
        id: 'yearly',
        nameKey: 'pricing_plan_yearly_name',
        taglineKey: 'pricing_plan_yearly_tagline',
        priceParam: 'yearlyPrice',
        regularPriceParam: 'yearlyRegularPrice',
        periodKey: 'pricing_period_year',
        noteKey: 'pricing_yearly_note',
        featureKeys: ['pricing_feature_everything_monthly'],
        priceFeatureKeys: ['pricing_feature_free_domain'],
        domainKey: 'pricing_domain_extra_yearly',
        isBestValue: true,
      },
    ],
  },
] as const;

export {
  formatMoney,
  getCurrency,
  getPriceLabels,
  getPricePerMonth,
  getRegularPrice,
  PLAN_GROUPS,
};
