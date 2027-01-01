// Theme mode store. The whole token map in @quantm.io/ui's theme.css keys off
// the `data-theme` attribute on <html>, so reflect() is the single lever
// between the two layers: explicit choices pin the attribute, `system` removes
// it so the sheet's prefers-color-scheme fallback applies. init() runs from
// the layout's onMount — it reads localStorage, which is client-only — so the
// inline script in app.html applies the stored choice before first paint and
// the served HTML never renders unthemed.
export type Mode = 'light' | 'dark' | 'system';

class Theme {
  public mode = $state<Mode>('system');
  private system = $state(false);

  public get dark() {
    return this.mode === 'dark' || (this.mode === 'system' && this.system);
  }

  public init() {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    this.system = query.matches;
    query.addEventListener('change', event => {
      this.system = event.matches;
    });

    const stored = localStorage.getItem('qtm.theme');
    let mode: Mode = 'system';
    try {
      const parsed = JSON.parse(stored ?? 'null');
      if (parsed === 'light' || parsed === 'dark' || parsed === 'system') {
        mode = parsed;
      }
    } catch {
      /* bad stored JSON falls back to the system default */
    }
    this.mode = mode;
    this.reflect();
  }

  // Collapses 'system' into an explicit mode on first use; there is no way
  // back to 'system' except clearing localStorage.
  public toggle() {
    const next = this.dark ? 'light' : 'dark';
    localStorage.setItem('qtm.theme', JSON.stringify(next));
    this.mode = next;
    this.reflect();
  }

  private reflect() {
    if (this.mode === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', this.mode);
    }
  }
}

export const theme = new Theme();
