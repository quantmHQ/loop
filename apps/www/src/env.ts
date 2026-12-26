import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Declares the env contract. PUBLIC_GA_ID is optional by decision: the schema
 * passes undefined through instead of failing, because an unset measurement ID
 * is the contract for turning every analytics path into a no-op.
 */
export const variables = defineEnvVars({
  PUBLIC_GA_ID: {
    public: true,
    schema: (value: string | undefined) => value,
  },
});
