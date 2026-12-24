import { PATHS } from 'src/utils/constants';

// The policies Vietnam's e-commerce decree (248/2026/ND-CP, chapter II) wants published, one page each; the article each
// covers is noted. All drawn by PolicyPage. Their text is i18n keys named after `id`: policy_<id>_title, _intro, and
// per section policy_<id>_<section>_title / _body. Vietnamese and English only: the other languages get the English.
// Keep them in step with how things really work: prices (PRICING), what's sold and the order of payments (biveit-backend
// services/launch/checkouts), the days a site stays up after its plan (GRACE_DAYS), the times promised on /contact.

export type PolicySection = { id: string; link?: { to: string; labelKey: string } };
export type Policy = { id: string; path: string; sections: PolicySection[] };

const POLICIES: Policy[] = [
  {
    id: 'company', // article 4
    path: PATHS.companyInfo,
    sections: [
      { id: 'details' },
      { id: 'contact', link: { to: PATHS.contact, labelKey: 'contact_title' } },
    ],
  },
  {
    id: 'pricing', // article 8
    path: PATHS.pricePolicy,
    sections: [
      { id: 'items', link: { to: PATHS.pricing, labelKey: 'pricing_nav' } },
      { id: 'included' },
      { id: 'excluded' },
      { id: 'currency' },
      { id: 'sales' },
      { id: 'changes' },
    ],
  },
  {
    id: 'payment', // article 10
    path: PATHS.paymentPolicy,
    sections: [
      { id: 'methods' },
      { id: 'steps' },
      { id: 'renewals' },
      { id: 'failed' },
      { id: 'refunds', link: { to: PATHS.refundPolicy, labelKey: 'policy_refund_title' } },
      { id: 'points' },
    ],
  },
  {
    id: 'service', // articles 9 and 15
    path: PATHS.servicePolicy,
    sections: [
      { id: 'use' },
      { id: 'delivery' },
      { id: 'duration' },
      { id: 'devices' },
      { id: 'limits', link: { to: PATHS.termsOfService, labelKey: 'terms_title' } },
      { id: 'interruptions' },
    ],
  },
  {
    id: 'refund', // article 16
    path: PATHS.refundPolicy,
    sections: [
      { id: 'cancel', link: { to: PATHS.userProfile, labelKey: 'policy_link_profile' } },
      { id: 'effect' },
      { id: 'after' },
      { id: 'refunds' },
      { id: 'fault' },
      { id: 'process' },
      { id: 'by_us' },
    ],
  },
  {
    id: 'complaints', // article 7
    path: PATHS.complaints,
    sections: [
      { id: 'reach', link: { to: PATHS.contact, labelKey: 'contact_title' } },
      { id: 'steps' },
      { id: 'times' },
      { id: 'tools' },
      { id: 'outside' },
    ],
  },
];

export { POLICIES };
