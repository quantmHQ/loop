// Theme mode store. The whole token map in @quantm.io/ui's theme.css keys off
// the `color-scheme` attribute on <html>, so reflect() is the single lever
// between the two layers. init() runs from the layout's onMount — it reads
// localStorage, which is client-only — so the served HTML carries no attribute
// and every page ships the CSS default until hydration.
type Mode = 'light' | 'dark' | 'system';

class Theme {
  public mode = $state<Mode>('system');

  public init() {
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
    const next = this.mode === 'light' ? 'dark' : 'light';
    localStorage.setItem('qtm.theme', JSON.stringify(next));
    this.mode = next;
    this.reflect();
  }

  private reflect() {
    document.documentElement.setAttribute('color-scheme', this.mode);
  }
}

export const theme = new Theme();
