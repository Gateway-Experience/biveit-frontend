import _ from 'lodash';
import type { TFunction } from 'i18next';

import { COMPANY, COMPANY_NAME_ENGLISH, SUPPORT_EMAIL } from 'src/utils/constants';

// [Pure] The company's details as i18n params for the policies and the footer; one we don't have yet is a "[Head office
// address]" blank (drawn by TextWithBlanks). Outside
// Vietnamese, the company's registered English name.
function getCompanyTextValues(t: TFunction, language: string | undefined) {
  return {
    ..._.mapValues(COMPANY, (value, key) => value || `[${t(`policy_blank_${key}`)}]`),
    ...(language !== 'vi' ? { companyName: COMPANY_NAME_ENGLISH } : {}),
    email: SUPPORT_EMAIL,
    // React already escapes text.
    interpolation: { escapeValue: false },
  };
}

export { getCompanyTextValues };
