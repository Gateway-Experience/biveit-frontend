import { useState } from 'react';
import _ from 'lodash';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MailCheckIcon } from 'lucide-react';

import FormField from 'src/components/common/FormField';
import { useNotification } from 'src/components/common/NotificationProvider';
import { EMAIL_PATTERN } from 'src/components/pages/auth/authForm';
import { Button } from 'src/components/shadui/button';
import { Card, CardContent } from 'src/components/shadui/card';
import { Spinner } from 'src/components/shadui/spinner';
import { sendSupportRequest } from 'src/services/support';
import { isSignedInUser } from 'src/services/user';
import { useStore } from 'src/state-store';

// The BE's own limit (biveit-backend constants.py SUPPORT_MESSAGE_MAX_LENGTH).
const _MAX_MESSAGE_LENGTH = 2000;

type ContactUsFormValues = {
  email: string;
  message: string;
};

// Original purpose: the /contact page -- write to the people behind biveit (as opposed to the Help chat's canned
// answers): a question before buying, a problem with a site, someone who can't get into their account. Open to
// everyone, so it's linked from the footers, Log in and the landing site. What's sent goes to our inboxes, and admins
// tick it off at /admin/support.
export default function ContactUs() {
  const { t } = useTranslation();
  const notify = useNotification();
  const user = useStore(state => state.user);
  // Where we said we'd reply; null until the message is sent.
  const [repliedToEmail, setRepliedToEmail] = useState<string | null>(null);

  const { control, handleSubmit, formState: { isSubmitting } } = useForm<ContactUsFormValues>({
    mode: 'onSubmit',
    // A signed-in user's account email is the obvious reply address, but they can change it.
    defaultValues: { email: (isSignedInUser(user) && user?.username) || '', message: '' },
  });

  const sendMessage = async ({ email, message }: ContactUsFormValues) => {
    try {
      await sendSupportRequest(_.trim(email), _.trim(message));
      setRepliedToEmail(_.trim(email));
    } catch (error) {
      notify('error', _.get(error, 'code') === 429 ? t('contact_too_many') : t('contact_failed'));
    }
  };

  return (
    <div data-page='contact' className='mx-auto flex w-full max-w-xl flex-col gap-8'>
      <div className='text-center'>
        <span className='mb-2 block text-[0.625rem] font-bold tracking-[0.18em] text-muted-foreground uppercase'>
          {t('contact_eyebrow')}
        </span>
        <h1 className='font-heading text-4xl font-bold tracking-[-0.03em]'>{t('contact_title')}</h1>
        {!repliedToEmail && <p className='mx-auto mt-3 max-w-md text-muted-foreground'>{t('contact_subtitle')}</p>}
      </div>

      <Card>
        <CardContent>
          {repliedToEmail
            ? (
              <div data-contactsent className='flex items-start gap-3 text-sm'>
                <MailCheckIcon className='mt-0.5 size-4 shrink-0 text-brand-strong' />
                <p>{t('contact_sent', { email: repliedToEmail })}</p>
              </div>
            )
            : (
              <form noValidate onSubmit={handleSubmit(sendMessage)} className='flex flex-col gap-4'>
                <Controller
                  name='email'
                  control={control}
                  rules={{
                    required: t('auth_email_required'),
                    pattern: { value: EMAIL_PATTERN, message: t('auth_email_invalid') },
                  }}
                  render={field => (
                    <FormField
                      label={t('contact_email_label')}
                      type='email'
                      autoComplete='email'
                      placeholder={t('auth_email_placeholder')}
                      fullWidth
                      value={field.field.value}
                      onChange={field.field.onChange}
                      error={!_.isNil(_.get(field, 'fieldState.error'))}
                      helperText={_.get(field, 'fieldState.error.message')}
                    />
                  )}
                />
                <Controller
                  name='message'
                  control={control}
                  rules={{ validate: message => !_.isEmpty(_.trim(message)) || t('contact_message_required') }}
                  render={field => (
                    <FormField
                      label={t('contact_message_label')}
                      multiline
                      minRows={6}
                      maxLength={_MAX_MESSAGE_LENGTH}
                      placeholder={t('contact_message_placeholder')}
                      fullWidth
                      value={field.field.value}
                      onChange={field.field.onChange}
                      error={!_.isNil(_.get(field, 'fieldState.error'))}
                      helperText={_.get(field, 'fieldState.error.message')}
                    />
                  )}
                />
                <Button type='submit' className='mt-1 w-full font-bold' disabled={isSubmitting}>
                  {isSubmitting && <Spinner />}
                  {t('contact_submit')}
                </Button>
              </form>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
