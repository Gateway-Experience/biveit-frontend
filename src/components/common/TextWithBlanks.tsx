import { Fragment } from 'react';
import _ from 'lodash';

// Intentions: policy text, with the parts still to be filled in ("[Company name]") highlighted, so none is missed.
export default function TextWithBlanks({ children }: { children: string }) {
  return _.map(_.split(children, /(\[[^\]]+\])/), (part, index) => (
    _.startsWith(part, '[')
      ? <mark key={index} data-blank className='rounded bg-brand-light px-1 text-brand-ink in-[footer]:bg-foreground/15 in-[footer]:text-inherit'>{part}</mark>
      : <Fragment key={index}>{part}</Fragment>
  ));
}
