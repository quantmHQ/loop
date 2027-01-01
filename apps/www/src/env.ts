import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Declares the env contract. PUBLIC_GA_ID is optional by decision: the schema
 * passes undefined through instead of failing, because an unset measurement ID
 * is the contract for turning every analytics path into a no-op.
 *
 * The reCAPTCHA and Resend variables also pass undefined through so prerendered
 * builds and local dev run without runtime secrets; waitlist paths fail closed
 * at request time instead of crashing server startup.
 */
export const variables = defineEnvVars({
  PUBLIC_GA_ID: {
    public: true,
    schema: (value: string | undefined) => value,
  },
  PUBLIC_RECAPTCHA_SITE_KEY: {
    public: true,
    schema: (value: string | undefined) => value,
  },
  RECAPTCHA_PROJECT_ID: {
    public: false,
    schema: (value: string | undefined) => value,
  },
  RECAPTCHA_API_KEY: {
    public: false,
    schema: (value: string | undefined) => value,
  },
  RESEND_API_KEY: {
    public: false,
    schema: (value: string | undefined) => value,
  },
  RESEND_AUDIENCE_ID: {
    public: false,
    schema: (value: string | undefined) => value,
  },
});
