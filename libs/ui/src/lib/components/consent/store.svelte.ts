export type Decision = 'accepted' | 'declined';

/**
 * Consent store. `decision` is the source of truth the layout's gate reads:
 * undefined means no choice yet (the banner shows), 'accepted' mounts GA, and
 * 'declined' is terminal — it persists and permanently suppresses GA.
 * init() runs on mount because localStorage is client-only; a stored value
 * outside the union reads as undefined, which re-opens the banner rather than
 * trusting garbage.
 */
class Consent {
  public decision = $state<Decision | undefined>(undefined);

  public init() {
    const stored = localStorage.getItem('consent');
    this.decision = stored === 'accepted' || stored === 'declined' ? stored : undefined;
  }

  public accept() {
    localStorage.setItem('consent', 'accepted');
    this.decision = 'accepted';
  }

  public decline() {
    localStorage.setItem('consent', 'declined');
    this.decision = 'declined';
  }
}

export const consent = new Consent();
