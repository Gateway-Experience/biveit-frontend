import { useTranslation } from 'react-i18next';
import { cn } from 'cn';

import { Button } from 'src/components/shadui/button';
import googleGPath from 'src/assets/google-g.svg';
import { ARRIVAL_SOURCE } from 'src/services/arrivalSource';

type GoogleSignInButtonProps = {
  // Same-origin path the BE sends the browser back to after a successful sign-in. Anything that
  // isn't a plain `/path` gets swapped for `/` by the BE, so only pass app routes here.
  nextPath?: string;
  // Which Terms the person has agreed to, on the sign-up page. Without it the BE won't make a new account: it sends
  // them to /register?error=TERMS_NOT_ACCEPTED to agree first.
  termsVersion?: string;
  // Checked on click: false stops it (the page says why).
  canStart?: () => boolean;
  className?: string;
};

// Intentions: kick off the BE-driven Google OAuth flow. It has to be a full-page navigation (not
// fetch, not a popup) — the BE redirects to Google, Google redirects back to the BE callback, and
// the BE finally lands the browser on `nextPath` with the session cookie set (or on
// `/login?error=<CODE>` if something went wrong — see Login's error handling).
// A signed-in guest gets promoted in place automatically; the BE reads them from the cookie.
// Where the visitor came from (services/arrivalSource) and the language they're seeing the app in ride along as
// query params -- a redirect has no body -- and the BE keeps them on the account if this turns out to be a signup.
// References: fourpixie-backend/docs/google-login-fe-handoff.md §2
export default function GoogleSignInButton({ nextPath = '/', termsVersion, canStart, className }: GoogleSignInButtonProps) {
  const { t, i18n } = useTranslation();

  const startGoogleSignIn = () => {
    if (canStart && !canStart()) {
      return;
    }
    const params = new URLSearchParams({
      next: nextPath,
      ...ARRIVAL_SOURCE,
      language: i18n.resolvedLanguage || '',
      ...(termsVersion ? { terms_version: termsVersion } : {}),
    });
    window.location.href = `${import.meta.env.VITE_API_BASE_URL}/auth/google/login?${params}`;
  };

  return (
    <Button type='button' variant='outline' size='lg' className={cn('w-full', className)} onClick={startGoogleSignIn}>
      <img src={googleGPath} alt='' className='size-4.5' />
      {t('auth_continue_with_google')}
    </Button>
  );
}
