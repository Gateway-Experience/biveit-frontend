import { Link, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cn } from 'cn';

import BrandLogo from 'src/components/common/BrandLogo';
import LanguageSelector from 'src/components/common/LanguageSelector';
import LinkButton from 'src/components/common/LinkButton';
import PublicFooter from 'src/components/common/PublicFooter';
import ThemeSelector from 'src/components/common/ThemeSelector';
import { MAIN_CONTENT_WIDTH_CLASS, PATHS } from 'src/utils/constants';

// The header runs wider than the app's content column (MAIN_CONTENT_WIDTH_CLASS), like the landing site's.
const _WIDE_WIDTH_CLASS = 'mx-auto w-full max-w-6xl px-4 sm:px-6';

// Every "start" button goes to the projects page. Visitors who aren't signed in get bounced through login
// (or sign-up) by ProtectedRoute and land there afterwards: on their list, not straight in the new-project
// form, so returning users see their work first and new ones get the empty state's "create" button.
const _START_PATH = PATHS.projects;

function PublicHeader() {
  const { t } = useTranslation();

  return (
    <header className='sticky top-0 z-40 border-b bg-background/75 backdrop-blur-lg backdrop-saturate-150'>
      <div className={cn(_WIDE_WIDTH_CLASS, 'flex h-16 items-center justify-between gap-3')}>
        <Link to='/' className='flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40'>
          {/* Just the mark on phones, to leave room for the menus and the button (as on the landing site). */}
          <BrandLogo className='sm:hidden' hasWordmark={false} />
          <BrandLogo className='max-sm:hidden' />
        </Link>
        <div className='flex items-center gap-1 sm:gap-2'>
          <LanguageSelector />
          <ThemeSelector />
          <LinkButton href={_START_PATH} size='sm'>{t('landing_nav_start')}</LinkButton>
        </div>
      </div>
    </header>
  );
}

// Original purpose: pricing and the policy pages for visitors who aren't signed in (the people who reach them
// from the landing site). They get a top bar and footer like the landing site's (biveit-landing's Header and
// Footer) instead of the app's sidebar, which is only about their account and projects. They follow the app's
// theme. Signed-in users see the same pages inside DefaultLayout (see routes).
export default function PublicLayout() {
  return (
    <div data-layout='public' className='flex min-h-svh flex-col bg-background text-foreground'>
      <PublicHeader />
      <main className='flex flex-1 flex-col'>
        <div className={cn('mx-auto mt-7 mb-12 w-full p-4', MAIN_CONTENT_WIDTH_CLASS)}>
          <Outlet />
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
