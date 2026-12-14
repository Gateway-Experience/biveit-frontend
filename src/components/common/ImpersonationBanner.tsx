import { useState } from 'react';
import { EyeIcon } from 'lucide-react';

import { Button } from 'src/components/shadui/button';
import { useStore } from 'src/state-store';
import { getDisplayName, stopImpersonation } from 'src/services/user';
import { PATHS } from 'src/utils/constants';
import { useSwitchSession } from 'src/utils/hooks';

// Intentions: an admin who's "viewing as" a user (the admin Users page) sees the app exactly as that user does --
// so this pill, pinned to the bottom of every page, is the one thing saying it isn't really them, and the way back
// to the admin's own session. Floating rather than in the layout, so it can't shift a page's own layout (the
// project workspace fills the screen exactly). Everything here acts as the user, for real: messages, purchases.
// English only, like all of /admin.
export default function ImpersonationBanner() {
  const user = useStore(state => state.user);
  const switchSession = useSwitchSession();
  const [isExiting, setIsExiting] = useState(false);

  if (!user?.impersonated_by) {
    return null;
  }

  const exit = () => {
    setIsExiting(true);
    switchSession(stopImpersonation, PATHS.adminUsers).catch(() => setIsExiting(false));
  };

  return (
    <div
      className='fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-500/40 bg-amber-100 py-1.5 pr-1.5 pl-4 text-sm text-amber-950 shadow-lg dark:bg-amber-950 dark:text-amber-100'
      data-section='impersonation-banner'
    >
      <EyeIcon className='size-4 shrink-0' />
      <span>
        Viewing as <strong>{getDisplayName(user)}</strong> (#{user.id}) -- anything you do here is done as them
      </span>
      <Button size='sm' variant='outline' className='rounded-full' onClick={exit} disabled={isExiting} data-action='stop-impersonation'>
        {isExiting ? 'Exiting…' : 'Exit'}
      </Button>
    </div>
  );
}
