import { CN, GB, JP, KR, RU, VN } from 'country-flag-icons/react/3x2';

const USER_TYPES = {
  USER: 'USER',
  GUEST: 'GUEST',
};

const APP_NAME = 'Biveit';

// The UI languages, in the order the language menu lists them. This is the one list: AppProvider loads
// a translation bundle for each code (from i18nMappings), and LanguageSelector shows these entries.
// `name` is the language's own name for itself, so people can spot theirs. `Flag` is an SVG flag (emoji
// flags show up as plain letters on Windows).
const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', Flag: GB },
  { code: 'vi', name: 'Tiếng Việt', Flag: VN },
  { code: 'ko', name: '한국어', Flag: KR },
  { code: 'zh', name: '简体中文', Flag: CN },
  { code: 'ja', name: '日本語', Flag: JP },
  { code: 'ru', name: 'Русский', Flag: RU },
];

// These can never be turned off. Every other language has a feature flag (services/systemConfig).
const ALWAYS_ON_LANGUAGE_CODES = ['en', 'vi'];

const MAIN_CONTENT_WIDTH_CLASS = 'max-w-4xl';

// The desktop sidebar's width, in px, when it's open, counting the 8px margin round the floating panel (so the panel
// itself is 240px). Fixed: it can't be dragged wider or narrower.
const SIDEBAR_WIDTH_PX = 256;

// What biveit costs, before tax -- the one place prices live in the app (formatted for display by services/pricing). The
// currency goes by where the visitor is, not by their language (services/pricing getCurrency): VND in Vietnam, USD
// everywhere else. `price` is what they pay; `regularPrice` the one outside the sale, shown crossed out beside it.
// Every screen that mentions a price reads it from here: the Pricing page, the Deploy tab, Help. The landing site
// (biveit-landing, src/utils/constants.ts) has its own copy: change both together.
// What's charged is the backend's PLANS and DOMAIN_PRICE_POINTS (biveit-backend modules/payments/constants), and behind
// them the products at Polar: the launch dialog shows those. Keep all of them the same.
// Two things are paid for, the second on top of the first:
//   aiDesign, specialist        the design, once, when they're happy and want to publish or get the code
//   monthly, yearly             we host the site, the AI assistant stays on
// And the domain, on its own:
//   domainFromPrice  the cheapest yearly price of a domain bought from us
//   yearlyFreeDomainMaxPrice  on the yearly plan, a domain at this yearly price or less gets its first year free
//                             (one per site, then its normal price); a dearer one gets nothing off
//                             (biveit-backend's DOMAIN_PRICE_POINTS, `discountable`)
const PRICING = {
  usd: {
    aiDesign: { price: 149, regularPrice: 219 },
    specialist: { price: 399, regularPrice: 599 },
    monthly: { price: 39, regularPrice: 59 },
    yearly: { price: 349, regularPrice: 499 },
    domainFromPrice: 10,
    yearlyFreeDomainMaxPrice: 20,
  },
  vnd: {
    aiDesign: { price: 2_990_000, regularPrice: 4_290_000 },
    specialist: { price: 7_990_000, regularPrice: 11_490_000 },
    monthly: { price: 990_000, regularPrice: 1_490_000 },
    yearly: { price: 8_990_000, regularPrice: 12_890_000 },
    domainFromPrice: 269_000,
    yearlyFreeDomainMaxPrice: 530_000,
  },
};

// What the sale tag says ("30% off"): every price above is at least this much under its regular one.
const SALE_PERCENT_OFF = 30;

// Where people reach a human: the Help chat, the Pricing page's FAQ and the Terms all show it.
const SUPPORT_EMAIL = 'support@biveit.com';
// Our parent brand, credited in the footers.
const MUTA_URL = 'https://muta.com.vn';

// Who owns and runs Biveit: what the law wants on show (the company page, the footers). null = not given to us yet: shown
// as a highlighted blank. Must match COMPANY in the landing site (biveit-landing).
const COMPANY: Record<'companyName' | 'companyAddress' | 'companyRepresentative' | 'companyRegistrationNumber' | 'companyRegistrationDate' | 'companyRegistrationIssuer' | 'companyPhone', string | null> = {
  companyName: 'CÔNG TY TNHH MP INDUSTRIES',
  companyAddress: '295 Tô Hiệu, Phường Lê Chân, Thành phố Hải Phòng, Việt Nam',
  companyRepresentative: 'Trần Nhân Quý',
  companyRegistrationNumber: '0901237526',
  // First registered; changed (second time) on 01/12/2026, which keeps the number.
  companyRegistrationDate: '23/04/2026',
  companyRegistrationIssuer: 'Phòng Đăng ký kinh doanh và Quản lý doanh nghiệp (Sở Tài chính TP. Hải Phòng)',
  companyPhone: '0936627738',
};

// The registered name in English, as on the business registration certificate: shown instead of companyName on pages
// not in Vietnamese.
const COMPANY_NAME_ENGLISH = 'MP INDUSTRIES COMPANY LIMITED';

// The new policies (company page, price, payment, service, refunds, complaints) are drafts: shown on a dev machine only,
// never on the live site. True once a lawyer has approved them AND every [blank] in them is filled in. The company's
// details in the footer don't wait for that: they're facts, and always shown. Must match the landing site.
const ARE_POLICIES_FINAL = false;
const ARE_POLICIES_SHOWN = ARE_POLICIES_FINAL || import.meta.env.DEV;

// The site kinds the new-project form offers up front (bootstrap_data.site_kinds). Values are what the agent
// reads, so they stay in English; the labels are translated. The chat shows them back in the user's language.
const SITE_KIND_OPTIONS = [
  { value: 'landing page', labelKey: 'new_project_kind_landing', descriptionKey: 'new_project_kind_landing_description' },
  { value: 'blog', labelKey: 'new_project_kind_blog', descriptionKey: 'new_project_kind_blog_description' },
  { value: 'portfolio', labelKey: 'new_project_kind_portfolio', descriptionKey: 'new_project_kind_portfolio_description' },
  { value: 'web app', labelKey: 'new_project_kind_web_app', descriptionKey: 'new_project_kind_web_app_description' },
];

// The query param that carries a site idea into the new-project form (/projects?idea=...), so someone who types
// their idea on the landing site finds the form open with it, after logging in. NewProjectModal reads it (and drops
// it from the URL); the landing site's prompt box (biveit-landing, HeroPrompt) sets it, with its own copy of this name.
const NEW_PROJECT_IDEA_PARAM = 'idea';

// The query param that opens the app in a given language (?lng=vi): the landing site's non-English pages put it on
// their links into the app (biveit-landing, with its own copy of this name), so the visitor stays in the language
// they were reading. It wins over the one saved from an earlier visit, then gets saved itself (AppProvider).
const LANGUAGE_PARAM = 'lng';

// Example site ideas, as i18n keys: typed out in the auth pages' showcase panel, as if someone were asking
// biveit for a site. (The landing site's prompt box uses the same ones, from its own copy of the strings.)
const EXAMPLE_IDEA_KEYS = ['auth_showcase_prompt_1', 'auth_showcase_prompt_2', 'auth_showcase_prompt_3', 'auth_showcase_prompt_4'];

// Which Terms (and the policies that go with them) people agree to on signing up and on each order: the date they last
// changed, shown on the Terms page and kept by the backend with each agreement. Bump it whenever the terms change.
const TERMS_VERSION = '2026-12-19';

const PATHS = {
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  userProfile: '/user-profile',
  orders: '/orders',
  privacyPolicy: '/privacy-policy',
  termsOfService: '/terms-of-service',
  cookiePolicy: '/cookie-policy',
  companyInfo: '/company',
  pricePolicy: '/price-policy',
  paymentPolicy: '/payment-policy',
  servicePolicy: '/service-policy',
  refundPolicy: '/refund-policy',
  complaints: '/complaints',
  projects: '/projects',
  trash: '/projects/trash',
  archived: '/projects/archived',
  pricing: '/pricing',
  contact: '/contact',
  admin: '/admin',
  adminDomainTest: '/admin/domain-name-test',
  adminAiUsage: '/admin/ai-usage',
  adminUsers: '/admin/users',
  adminSupport: '/admin/support',
  adminFeatures: '/admin/features',
};

export {
  APP_NAME,
  USER_TYPES,
  PATHS,
  TERMS_VERSION,
  PRICING,
  SALE_PERCENT_OFF,
  SUPPORT_EMAIL,
  MUTA_URL,
  COMPANY,
  COMPANY_NAME_ENGLISH,
  ARE_POLICIES_FINAL,
  ARE_POLICIES_SHOWN,
  SITE_KIND_OPTIONS,
  NEW_PROJECT_IDEA_PARAM,
  LANGUAGE_PARAM,
  EXAMPLE_IDEA_KEYS,
  MAIN_CONTENT_WIDTH_CLASS,
  SIDEBAR_WIDTH_PX,
  SUPPORTED_LANGUAGES,
  ALWAYS_ON_LANGUAGE_CODES,
};
