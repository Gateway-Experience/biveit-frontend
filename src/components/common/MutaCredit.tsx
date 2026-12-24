import mutaMarkUrl from 'src/assets/brand/muta-mark.svg';
import mutaWordmarkDarkUrl from 'src/assets/brand/muta-wordmark-dark.svg';
import mutaWordmarkUrl from 'src/assets/brand/muta-wordmark.svg';
import { MUTA_URL } from 'src/utils/constants';

// "By Muta" with Muta's logo, a link to their site. The same in every language. Same as the landing site's MutaCredit.
export default function MutaCredit() {
  return (
    <a
      href={MUTA_URL}
      target='_blank'
      rel='noopener'
      aria-label='By Muta'
      data-component='muta-credit'
      className='inline-flex items-center gap-1.5 rounded-sm transition-opacity outline-none hover:opacity-75 focus-visible:ring-2 focus-visible:ring-ring'
    >
      <span>By</span>
      <img src={mutaMarkUrl} alt='' className='h-4 w-auto' />
      <img src={mutaWordmarkUrl} alt='' className='h-3.5 w-auto dark:hidden' />
      <img src={mutaWordmarkDarkUrl} alt='' className='hidden h-3.5 w-auto dark:block' />
    </a>
  );
}
