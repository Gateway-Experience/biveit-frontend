import { Fragment } from 'react';
import _ from 'lodash';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

import { ARE_POLICIES_SHOWN, PATHS } from 'src/utils/constants';

type PolicyLink = { path: string; labelKey: string };

// What someone agrees to before they have an account: who we are, privacy, both sides' rights and duties (in the
// Terms) and how complaints work (e-commerce law 122/2025/QH15, article 11.1 and 11.4).
const SIGN_UP_POLICIES: PolicyLink[] = [
  { path: PATHS.termsOfService, labelKey: 'terms_title' },
  { path: PATHS.privacyPolicy, labelKey: 'privacy_policy_title' },
  ...(ARE_POLICIES_SHOWN
    ? [
      { path: PATHS.companyInfo, labelKey: 'policy_company_title' },
      { path: PATHS.complaints, labelKey: 'policy_complaints_title' },
    ]
    : []),
];

// What a buyer agrees to with each order: the conditions of sale (article 11.3 and 12.1).
const ORDER_POLICIES: PolicyLink[] = [
  { path: PATHS.termsOfService, labelKey: 'terms_title' },
  ...(ARE_POLICIES_SHOWN
    ? [
      { path: PATHS.pricePolicy, labelKey: 'policy_pricing_title' },
      { path: PATHS.paymentPolicy, labelKey: 'policy_payment_title' },
      { path: PATHS.servicePolicy, labelKey: 'policy_service_title' },
      { path: PATHS.refundPolicy, labelKey: 'policy_refund_title' },
    ]
    : []),
];

// Links to policies as a list in a sentence ("A, B and C", the way the language writes one). Each opens in a new tab,
// so a half-filled form isn't lost.
export default function PolicyLinks({ policies }: { policies: PolicyLink[] }) {
  const { t, i18n } = useTranslation();
  const listParts = new Intl.ListFormat(i18n.resolvedLanguage).formatToParts(_.map(policies, 'path'));

  return _.map(listParts, (part, index) => {
    const policy = part.type === 'element' && _.find(policies, { path: part.value });
    return policy
      ? <Link key={index} to={policy.path} target='_blank' className='font-medium text-foreground underline underline-offset-2'>{t(policy.labelKey)}</Link>
      : <Fragment key={index}>{part.value}</Fragment>;
  });
}

export { ORDER_POLICIES, SIGN_UP_POLICIES };
