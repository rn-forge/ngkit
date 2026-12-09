// external imports
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideEnvironmentInitializer,
  signal,
  Signal,
  computed,
} from '@angular/core';

// internal imports
import { RNF_BROWSER_STORAGE } from './core.services';

// definitions
/** The mode a user chose: follow the OS (`system`), or force `light` or `dark`. */
export type ColorModeChoice = 'system' | 'light' | 'dark';

/** The mode in effect once `system` is resolved against the OS. */
export type ResolvedColorMode = 'light' | 'dark';

/** Options for the colour-mode controller and the pre-paint snippet. */
export interface ColorModeConfig {
  /** Storage key, used as is (not namespaced). Default 'rnf-color-mode'. */
  storageKey?: string;
  /** Attribute set on <html> to the resolved mode; null for none. Default 'data-color-mode'. */
  attribute?: string | null;
  /** Class added to <html> while the resolved mode is dark; null for none. Default null. */
  darkClass?: string | null;
  /** Whether to set <html>'s CSS color-scheme to the resolved mode. Default true. */
  setColorScheme?: boolean;
}

const DEFAULTS: Required<ColorModeConfig> = {
  storageKey: 'rnf-color-mode',
  attribute: 'data-color-mode',
  darkClass: null,
  setColorScheme: true,
};

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The merged colour-mode config; defaults to {@link ColorModeConfig}'s documented defaults. */
export const RNF_COLOR_MODE_CONFIG = new InjectionToken<
  Required<ColorModeConfig>
>('RnForgeColorModeConfig', {
  providedIn: 'root',
  factory: () => ({ ...DEFAULTS }),
});

/** Provides the colour-mode config and creates {@link ColorModeService} at startup. */
export function provideRnForgeColorMode(
  config?: ColorModeConfig,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: RNF_COLOR_MODE_CONFIG, useValue: { ...DEFAULTS, ...config } },
    provideEnvironmentInitializer(() => {
      inject(ColorModeService);
    }),
  ]);
}

/**
 * Headless colour-mode controller. Holds the chosen mode as a signal, persists it
 * (`light`/`dark` under the storage key; `system` removes the key), and writes the
 * resolved mode to the document element as an attribute, an optional dark class and
 * `color-scheme`. Under SSR it touches neither `document` nor `window`.
 *
 * @example
 * ```ts
 * // app.config.ts
 * provideRnForgeColorMode({ storageKey: 'my-app.theme', attribute: 'data-bs-theme' });
 * ```
 * ```html
 * <!-- index.html, in <head>; the script text comes from colorModeScript(config) -->
 * <script>/* output of colorModeScript({ storageKey: 'my-app.theme', attribute: 'data-bs-theme' }) *\/</script>
 * ```
 */
@Injectable({ providedIn: 'root' })
export class ColorModeService {
  private readonly doc = inject(DOCUMENT);
  private readonly storage = inject(RNF_BROWSER_STORAGE);
  private readonly config = inject(RNF_COLOR_MODE_CONFIG);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly view = this.browser ? this.doc.defaultView : null;

  private readonly modeSignal = signal<ColorModeChoice>(this.read());
  private readonly osDark = signal(false);

  /** The mode as chosen. */
  readonly mode: Signal<ColorModeChoice> = this.modeSignal.asReadonly();

  /** The mode in effect: `system` resolved against the OS. */
  readonly resolved: Signal<ResolvedColorMode> = computed(() => {
    const m = this.modeSignal();
    if (m !== 'system') return m;
    return this.osDark() ? 'dark' : 'light';
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const view = this.view;
    if (view) {
      if (typeof view.matchMedia === 'function') {
        const mql = view.matchMedia(DARK_QUERY);
        this.osDark.set(mql.matches);
        const onChange = (e: { matches: boolean }) => {
          this.osDark.set(e.matches);
          this.apply();
        };
        mql.addEventListener('change', onChange);
        destroyRef.onDestroy(() => mql.removeEventListener('change', onChange));
      }
      const onBefore = () => this.apply('light');
      const onAfter = () => this.apply();
      view.addEventListener('beforeprint', onBefore);
      view.addEventListener('afterprint', onAfter);
      destroyRef.onDestroy(() => {
        view.removeEventListener('beforeprint', onBefore);
        view.removeEventListener('afterprint', onAfter);
      });
    }
    this.apply();
  }

  /** Chooses a mode and persists it; `'auto'` means `'system'`. */
  set(mode: ColorModeChoice | 'auto'): void {
    const next: ColorModeChoice = mode === 'auto' ? 'system' : mode;
    this.modeSignal.set(next);
    try {
      if (next === 'system') this.storage?.removeItem(this.config.storageKey);
      else this.storage?.setItem(this.config.storageKey, next);
    } catch {
      // blocked storage: the choice still applies for this session
    }
    this.apply();
  }

  /** Steps system → light → dark → system. */
  cycle(): void {
    const m = this.modeSignal();
    this.set(m === 'system' ? 'light' : m === 'light' ? 'dark' : 'system');
  }

  /** Flips between light and dark, starting from the resolved mode. */
  toggle(): void {
    this.set(this.resolved() === 'dark' ? 'light' : 'dark');
  }

  private read(): ColorModeChoice {
    try {
      const v = this.storage?.getItem(this.config.storageKey);
      return v === 'light' || v === 'dark' ? v : 'system';
    } catch {
      return 'system';
    }
  }

  private apply(force?: ResolvedColorMode): void {
    if (!this.browser) return;
    const root = this.doc.documentElement;
    const r = force ?? this.resolved();
    const { attribute, darkClass, setColorScheme } = this.config;
    if (attribute) root.setAttribute(attribute, r);
    if (darkClass) root.classList.toggle(darkClass, r === 'dark');
    if (setColorScheme) root.style.colorScheme = r;
  }
}

/**
 * Returns the source of a self-contained script (an IIFE, ES2017, no imports) to put in an
 * inline `<script>` in `index.html`'s `<head>`. It resolves the mode like
 * {@link ColorModeService} and stamps `<html>` before first paint. It never throws.
 */
export function colorModeScript(config?: ColorModeConfig): string {
  const c = JSON.stringify({ ...DEFAULTS, ...config });
  return (
    `(function(){try{var c=${c},r=document.documentElement,m=null;` +
    `try{m=localStorage.getItem(c.storageKey)}catch(e){}` +
    `if(m!=='light'&&m!=='dark'){m='light';` +
    `try{if(window.matchMedia('${DARK_QUERY}').matches)m='dark'}catch(e){}}` +
    `if(c.attribute)r.setAttribute(c.attribute,m);` +
    `if(c.darkClass)r.classList.toggle(c.darkClass,m==='dark');` +
    `if(c.setColorScheme)r.style.colorScheme=m}catch(e){}})();`
  );
}
