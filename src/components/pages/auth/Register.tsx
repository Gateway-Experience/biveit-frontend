import { useState } from 'react';
import _ from 'lodash';
import { useNavigate } from 'react-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import FormField from 'src/components/common/FormField';
import { useNotification } from 'src/components/common/NotificationProvider';
import PolicyLinks, { SIGN_UP_POLICIES } from 'src/components/common/PolicyLinks';
import AuthPageLayout from 'src/components/pages/auth/AuthPageLayout';
import {
  AUTH_INPUT_CLASS, AUTH_SUBMIT_CLASS, EMAIL_PATTERN, MIN_PASSWORD_LENGTH, NAME_MAX_LENGTH, getAuthErrorCode,
} from 'src/components/pages/auth/authForm';
import { Button } from 'src/components/shadui/button';
import { Checkbox } from 'src/components/shadui/checkbox';
import { Spinner } from 'src/components/common/Spinner';
import { useStore } from 'src/state-store';
import { callBe } from 'src/utils/request';
import { PATHS, TERMS_VERSION } from 'src/utils/constants';
import { useAnalytics, useOneTimeQueryParams } from 'src/utils/hooks';
import { ARRIVAL_SOURCE } from 'src/services/arrivalSource';

type RegisterFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  repeatPassword: string;
};

// Where every new account lands. Deliberately not the `?next=` page like login does — new users go
// through the welcome flow first.
const AFTER_REGISTER_PATH = '/';

// Original purpose: the /register page — Google sign-up first, email + password sign-up below it.
// References: fourpixie-backend/docs/google-login-fe-handoff.md §2–3 for the BE contract.
export default function Register() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const notify = useNotification();
  const set = useStore(state => state.set);
  const { trackEvent } = useAnalytics();

  // Agreed to before there's an account, whichever way it's made (the e-commerce law, 122/2025/QH15, article 11.4): the
  // box starts empty, and the BE refuses a new account without it.
  const [hasAgreed, setHasAgreed] = useState(false);
  const [isAgreementMissing, setIsAgreementMissing] = useState(false);
  const checkAgreement = () => {
    setIsAgreementMissing(!hasAgreed);
    return hasAgreed;
  };

  // Someone new who pressed Google on the log-in page: they agree here first, then press it again.
  useOneTimeQueryParams(['error'], ({ error }) => {
    if (error === 'TERMS_NOT_ACCEPTED') {
      trackEvent('auth_failed', { method: 'google', form: 'login', code: error });
      notify('info', t('google_error_terms_not_accepted'));
    }
  });

  const { control, handleSubmit, getValues, setError, formState: { isSubmitting } } = useForm<RegisterFormValues>({
    mode: 'onSubmit',
    defaultValues: { firstName: '', lastName: '', email: '', password: '', repeatPassword: '' },
  });

  const registerWithEmail = async ({ firstName, lastName, email, password }: RegisterFormValues) => {
    if (!checkAgreement()) {
      document.querySelector('[data-section="agreement"]')?.scrollIntoView({ block: 'center' });
      return;
    }
    try {
      // The BE contract calls it `username`; for us it's always the email. The BE sets the session as
      // an httpOnly cookie, so the `token` in the body is ignored on purpose.
      const { user } = await callBe({
        url: '/user/register',
        method: 'POST',
        // signup_source: where they came from (services/arrivalSource), and language: the one they're seeing the
        // app in -- both kept on the new account (the agent talks to them in that language).
        data: {
          username: email,
          password,
          first_name: _.trim(firstName),
          last_name: _.trim(lastName),
          signup_source: ARRIVAL_SOURCE,
          language: i18n.resolvedLanguage,
          terms_version: TERMS_VERSION,
        },
      });
      set({ user });
      navigate(AFTER_REGISTER_PATH, { replace: true });
    } catch (error) {
      trackEvent('auth_failed', { method: 'email', form: 'register', code: getAuthErrorCode(error) });
      if (_.get(error, 'data.detail') === 'DUPLICATE_USERNAME') {
        setError('email', { message: t('register_email_exists') });
        return;
      }
      notify('error', t('register_failed'));
    }
  };

  return (
    <AuthPageLayout
      pageName='register'
      eyebrow={t('register_eyebrow')}
      title={t('register_title')}
      subtitle={t('register_subtitle')}
      nextPath={AFTER_REGISTER_PATH}
      switchPrompt={t('register_have_account')}
      switchLinkLabel={t('register_log_in')}
      switchLinkTo={PATHS.login}
      googleOptions={{ termsVersion: TERMS_VERSION, canStart: checkAgreement }}
      agreement={(
        <div data-section='agreement'>
          <label className='flex items-start gap-2.5 text-sm'>
            <Checkbox
              checked={hasAgreed}
              onCheckedChange={checked => {
                setHasAgreed(!!checked);
                setIsAgreementMissing(false);
              }}
              aria-invalid={isAgreementMissing || undefined}
              className='mt-0.5'
              data-input='terms'
            />
            <span>{t('auth_agree_label')} <PolicyLinks policies={SIGN_UP_POLICIES} /></span>
          </label>
          {isAgreementMissing && <p role='alert' className='mt-1.5 text-sm text-destructive'>{t('auth_agree_required')}</p>}
        </div>
      )}
    >
      <form noValidate onSubmit={handleSubmit(registerWithEmail)} className='flex flex-col gap-4'>
        {/* What the app calls them from then on (instead of their email). Last name is optional: not
            everyone has one. */}
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <Controller
            name='firstName'
            control={control}
            rules={{ validate: value => !_.isEmpty(_.trim(value)) || t('auth_first_name_required') }}
            render={({ field, fieldState }) => (
              <FormField
                label={t('auth_first_name_label')}
                autoComplete='given-name'
                maxLength={NAME_MAX_LENGTH}
                fullWidth
                inputClassName={AUTH_INPUT_CLASS}
                value={field.value}
                onChange={field.onChange}
                error={!_.isNil(fieldState.error)}
                helperText={fieldState.error?.message}
              />
            )}
          />
          <Controller
            name='lastName'
            control={control}
            render={({ field }) => (
              <FormField
                label={t('auth_last_name_label')}
                autoComplete='family-name'
                maxLength={NAME_MAX_LENGTH}
                fullWidth
                inputClassName={AUTH_INPUT_CLASS}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>

        <Controller
          name='email'
          control={control}
          rules={{
            required: t('auth_email_required'),
            pattern: { value: EMAIL_PATTERN, message: t('auth_email_invalid') },
          }}
          render={(field) => (
            <FormField
              label={t('auth_email_label')}
              type='email'
              autoComplete='email'
              placeholder={t('auth_email_placeholder')}
              fullWidth
              inputClassName={AUTH_INPUT_CLASS}
              value={field.field.value}
              onChange={field.field.onChange}
              error={!_.isNil(_.get(field, 'fieldState.error'))}
              helperText={_.get(field, 'fieldState.error.message')}
            />
          )}
        />

        <Controller
          name='password'
          control={control}
          rules={{
            required: t('auth_password_required'),
            minLength: {
              value: MIN_PASSWORD_LENGTH,
              message: t('auth_password_min_length', { count: MIN_PASSWORD_LENGTH }),
            },
          }}
          render={(field) => (
            <FormField
              label={t('auth_password_label')}
              type='password'
              autoComplete='new-password'
              placeholder={t('auth_password_placeholder_new', { count: MIN_PASSWORD_LENGTH })}
              fullWidth
              inputClassName={AUTH_INPUT_CLASS}
              value={field.field.value}
              onChange={field.field.onChange}
              error={!_.isNil(_.get(field, 'fieldState.error'))}
              helperText={_.get(field, 'fieldState.error.message')}
            />
          )}
        />

        <Controller
          name='repeatPassword'
          control={control}
          rules={{
            required: t('auth_repeat_password_required'),
            validate: repeatPassword => repeatPassword === getValues('password') || t('password_dont_match'),
          }}
          render={(field) => (
            <FormField
              label={t('auth_repeat_password_label')}
              type='password'
              autoComplete='new-password'
              placeholder={t('auth_repeat_password_placeholder')}
              fullWidth
              inputClassName={AUTH_INPUT_CLASS}
              value={field.field.value}
              onChange={field.field.onChange}
              error={!_.isNil(_.get(field, 'fieldState.error'))}
              helperText={_.get(field, 'fieldState.error.message')}
            />
          )}
        />

        <Button type='submit' className={AUTH_SUBMIT_CLASS} disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          {t('register_submit')}
        </Button>
      </form>
    </AuthPageLayout>
  );
}
