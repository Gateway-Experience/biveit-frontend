import { useEffect, useState } from 'react';
import i18next from 'i18next';
import _ from 'lodash';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import { callBe } from 'src/utils/request';
import { useStore } from 'src/state-store';
import FullScreenLoading from 'src/components/common/FullScreenLoading';
import ImpersonationBanner from 'src/components/common/ImpersonationBanner';
import i18nMappings from 'src/utils/i18nMappings';
import { setAnalyticsEnabled, identifyUser } from 'src/services/analytics';
import { LANGUAGE_PARAM, SUPPORTED_LANGUAGES } from 'src/utils/constants';
import { useFollowLogoutFromOtherTabs } from 'src/utils/hooks';
import { isLikelyInVietnam } from 'src/utils/common';

// i18nMappings is keyed by text, then language. Flip it into one resource bundle per language;
// keys missing a translation are left out so i18next falls back to the default language for them.
const SUPPORTED_LANGUAGE_CODES = _.map(SUPPORTED_LANGUAGES, 'code');
const i18nResources = _.fromPairs(_.map(SUPPORTED_LANGUAGE_CODES, language => [
  language,
  { translation: _.omitBy(_.mapValues(i18nMappings, language), _.isNil) },
]));

// A first visit's language, by where the visitor seems to be: Vietnamese in Vietnam (we're based there), English
// everywhere else. Only for first visits: a language from the URL or one picked before comes ahead of it.
const _locationLanguageDetector = {
  name: 'location',
  lookup: () => (isLikelyInVietnam() ? 'vi' : 'en'),
};

export default function AppProvider({ children }: { children: React.ReactNode }) {
  const set = useStore(state => state.set);
  const user = useStore(state => state.user);
  const [initialized, setInitialized] = useState(false);
  useFollowLogoutFromOtherTabs();

  // All initialization should be done here.
  useEffect(() => {
    if (initialized) {
      return;
    }
    // Keeps <html lang> in step with the UI language, for screen readers, browser translation prompts
    // and search engines. Registered before init so the first language counts too.
    i18next.on('languageChanged', language => {
      document.documentElement.lang = language;
    });
    const languageDetector = new LanguageDetector();
    languageDetector.addDetector(_locationLanguageDetector);
    i18next
      .use(languageDetector)
      .use(initReactI18next)
      .init({
        // No forced `lng`: a language in the URL (LANGUAGE_PARAM, from the landing site's links) wins; then
        // the one the user picked last time (cached in localStorage, by changeLanguage and by the URL one);
        // then first-time visitors get one by where they seem to be (_locationLanguageDetector).
        fallbackLng: import.meta.env.VITE_APP_LANGUAGE || 'en',
        supportedLngs: SUPPORTED_LANGUAGE_CODES,
        detection: {
          order: ['querystring', 'localStorage', _locationLanguageDetector.name],
          lookupQuerystring: LANGUAGE_PARAM,
          caches: ['localStorage'],
          convertDetectedLanguage: (detectedLanguage: string) => detectedLanguage.split('-')[0],
        },
        resources: i18nResources,
      });
    // The URL's language has been read (and saved), so it goes: left in, a reload of this page would undo a
    // language picked from the menu meanwhile. The router isn't mounted yet (it waits for `initialized`), so
    // it starts from the cleaned URL.
    const url = new URL(window.location.href);
    if (url.searchParams.has(LANGUAGE_PARAM)) {
      url.searchParams.delete(LANGUAGE_PARAM);
      window.history.replaceState(window.history.state, '', url);
    }
    callBe('/me')
      .then(data => {
        set({ user: data });
      })
      .catch(e => {
        if (e.code === 401) {
          set({ user: null });
          // No session at all, so mint a guest. The BE sets the guest's session cookie itself.
          if (JSON.parse(import.meta.env.VITE_CREATE_GUEST_ACCOUNT)) {
            callBe({
              url: '/user/register-guest',
              method: 'POST',
            }).then(({ user }) => {
              set({ user });
            });
          }
        } else {
          return Promise.reject(e);
        }
      })
      .finally(() => {
        setInitialized(true);
      });
  }, [set, initialized, setInitialized]);

  // Tracking is on, except while an admin is viewing as a user: their clicks would land on the user's profile. Waits
  // for /me, as that's what says which it is.
  useEffect(() => {
    if (initialized) {
      setAnalyticsEnabled(!user?.impersonated_by);
    }
  }, [initialized, user]);

  // Keeps analytics attribution in step with whoever is signed in. Logout clears `user`,
  // and resetAnalytics() is called there directly since identify() has no "nobody" state.
  // Re-runs when analytics gets switched on too, so someone who allows it mid-session still gets identified.
  useEffect(() => {
    identifyUser(user);
  }, [user]);

  if (!initialized) {
    return <FullScreenLoading loading={true} />;
  }

  return (
    <div data-userid={_.get(user, '_id', '')}>
      {children}
      <ImpersonationBanner />
    </div>
  );
}
