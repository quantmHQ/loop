const DEFAULT_MESSAGE = 'An error occurred';
const CONDITION_NOT_MET_MESSAGE = 'Condition not met';

/**
 * Configuration options for structured error instantiation.
 */
export interface ErrorOptions {
  /**
   * HTTP status code representing the error classification. Defaults vary by error class (500 for Base, 400 for ConditionNotMet).
   */
  code?: number;

  /**
   * Human-readable diagnostic message. Overrides the class default when provided.
   */
  message?: string;
}

/**
 * Custom base exception class enforcing structured HTTP statuses and cleaner stack traces.
 *
 * Serves as the root class for all custom domain exceptions across the monorepo. Captures
 * the runtime stack trace omitting the constructor frame itself when executing on V8 engines,
 * preventing trace pollution from instantiation boilerplates.
 *
 * ## Rationale & Non-Goals
 * - **Layer Standardization** — Unifies error contracts across backend HTTP API, Temporal worker,
 *   and internal modules.
 * - **Simplification** — Relies on V8 features natively when available, discarding complex third-party
 *   trace wrapping packages to keep utility runtime overhead minimal.
 *
 * @see ConditionNotMetError
 */
export class BaseError extends Error {
  public code: number;

  constructor(options?: ErrorOptions) {
    super(options?.message ?? DEFAULT_MESSAGE);

    this.name = this.constructor.name;
    this.code = options?.code ?? 500;
    this.message = options?.message ?? DEFAULT_MESSAGE;

    // V8-specific API; not available in all JS runtimes

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Exception thrown when a runtime precondition, assertion, or guard clause fails.
 *
 * Default-configured to HTTP 400 Bad Request. Typically raised by {@link throwif}
 * or {@link enforce} when parsing incoming payloads or validating operations before mutation.
 */
export class ConditionNotMetError extends BaseError {
  constructor(options?: ErrorOptions) {
    super({ code: options?.code ?? 400, message: options?.message ?? CONDITION_NOT_MET_MESSAGE });
  }
}
