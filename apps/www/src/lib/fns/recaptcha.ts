interface Action {
  action: string;
}

interface Enterprise {
  ready(cb: () => void): void;
  execute(key: string, opts: Action): Promise<string>;
}

interface Recaptcha {
  enterprise?: Enterprise;
}

declare global {
  interface Window {
    grecaptcha?: Recaptcha;
  }
}

/**
 * Executes a Google reCAPTCHA Enterprise challenge for the given action.
 *
 * Rejects immediately when `window.grecaptcha.enterprise` has not loaded so
 * callers fail closed rather than submitting without a token, and waits on
 * `api.ready` because `enterprise.js?render=` initializes asynchronously.
 *
 * @param key Public reCAPTCHA Enterprise site key
 * @param action Assessment action name expected by `/api/waitlist`
 * @returns Assessment token for server-side verification
 */
export const recaptcha = (key: string, action: string): Promise<string> => {
  const api = window.grecaptcha?.enterprise;

  if (!api) {
    return Promise.reject(new Error('reCAPTCHA Enterprise unavailable'));
  }

  return new Promise<string>((resolve, reject) => {
    api.ready(() => {
      api.execute(key, { action }).then(resolve, reject);
    });
  });
};
