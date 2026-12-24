import _ from 'lodash';
import { useQuery } from '@tanstack/react-query';

import { ALWAYS_ON_LANGUAGE_CODES, SUPPORTED_LANGUAGES } from 'src/utils/constants';
import { callBe } from 'src/utils/request';

// Intentions: the backend's runtime settings (biveit-backend controllers/system_configurations) -- the public ones,
// as {name: value}. Tunable without a FE deploy; anything missing means "use the code default".

const SYSTEM_CONFIG_QUERY_KEY = 'system-config';

// The feature flag for prices, switched on the admin Features page (biveit-backend services/features).
const _SHOW_PRICES_FLAG = 'FEATURE_SHOW_PRICES';

type SystemConfig = Record<string, unknown>;

async function getSystemConfig(): Promise<SystemConfig> {
  return callBe('/system-configuration');
}

// [Pure] Whether a UI language may be used: English and Vietnamese always, the others unless their flag says no. Not
// knowing (no flag saved, the backend can't be reached) counts as on.
function isLanguageEnabled(code: string, systemConfig?: SystemConfig) {
  return _.includes(ALWAYS_ON_LANGUAGE_CODES, code) || _.get(systemConfig, `FEATURE_LANGUAGE_${_.toUpper(code)}`, true) === true;
}

// The languages to offer in menus.
function useEnabledLanguages() {
  const { data: systemConfig } = useQuery({ queryKey: [SYSTEM_CONFIG_QUERY_KEY], queryFn: getSystemConfig });
  return SUPPORTED_LANGUAGES.filter(language => isLanguageEnabled(language.code, systemConfig));
}

// Whether prices may be shown. Hidden until the backend says otherwise, and when it can't be reached: a price shown by
// accident is worse than a "Coming soon".
function useShowPrices() {
  const { data: systemConfig } = useQuery({ queryKey: [SYSTEM_CONFIG_QUERY_KEY], queryFn: getSystemConfig });
  return systemConfig?.[_SHOW_PRICES_FLAG] === true;
}

export {
  getSystemConfig,
  isLanguageEnabled,
  useEnabledLanguages,
  SYSTEM_CONFIG_QUERY_KEY,
  useShowPrices,
};
