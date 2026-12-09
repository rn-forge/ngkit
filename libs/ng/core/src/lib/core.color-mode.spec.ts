import { PLATFORM_ID, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  ColorModeService,
  colorModeScript,
  provideRnForgeColorMode,
} from './core.color-mode';
import { RNF_BROWSER_STORAGE } from './core.services';

class FakeStorage implements Storage {
  map = new Map<string, string>();
  throwAll = false;
  get length(): number {
    return this.map.size;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  getItem(key: string): string | null {
    if (this.throwAll) throw securityError();
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.throwAll) throw securityError();
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    if (this.throwAll) throw securityError();
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}

function securityError(): Error {
  const e = new Error('blocked');
  e.name = 'SecurityError';
  return e;
}

const html = document.documentElement;
const KEY = 'rnf-color-mode';
let osDark = false;
let listeners: ((e: unknown) => void)[] = [];
let matchMediaSpy: ReturnType<typeof vi.fn>;
let originalMatchMedia: typeof window.matchMedia;

function fireOsChange(dark: boolean): void {
  osDark = dark;
  listeners.slice().forEach((l) => l({ matches: dark }));
}

describe('ColorModeService', () => {
  let storage: FakeStorage;

  beforeEach(() => {
    storage = new FakeStorage();
    osDark = false;
    listeners = [];
    originalMatchMedia = window.matchMedia;
    matchMediaSpy = vi.fn(() => ({
      get matches() {
        return osDark;
      },
      addEventListener: (_t: string, l: (e: unknown) => void) =>
        listeners.push(l),
      removeEventListener: (_t: string, l: (e: unknown) => void) => {
        listeners = listeners.filter((x) => x !== l);
      },
    }));
    window.matchMedia = matchMediaSpy as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    for (const a of Array.from(html.attributes)) {
      if (a.name !== 'lang') html.removeAttribute(a.name);
    }
    html.className = '';
    html.style.colorScheme = '';
    TestBed.resetTestingModule();
  });

  function setup(extra: unknown[] = [], store: Storage | null = storage) {
    TestBed.configureTestingModule({
      providers: [{ provide: RNF_BROWSER_STORAGE, useValue: store }, ...extra],
    });
    return TestBed.inject(ColorModeService);
  }

  it('stamps the stored choice on initialization', () => {
    storage.setItem(KEY, 'dark');
    const svc = setup();
    expect(html.getAttribute('data-color-mode')).toBe('dark');
    expect(html.style.colorScheme).toBe('dark');
    expect(svc.mode()).toBe('dark');
  });

  it('applies a custom attribute and dark class', () => {
    const svc = setup([
      provideRnForgeColorMode({
        attribute: 'data-bs-theme',
        darkClass: 'dark',
      }),
    ]);
    svc.set('dark');
    expect(html.getAttribute('data-bs-theme')).toBe('dark');
    expect(html.classList.contains('dark')).toBe(true);
    svc.set('light');
    expect(html.getAttribute('data-bs-theme')).toBe('light');
    expect(html.classList.contains('dark')).toBe(false);
  });

  it('writes no attribute when attribute is null', () => {
    const svc = setup([provideRnForgeColorMode({ attribute: null })]);
    svc.set('dark');
    expect(html.hasAttribute('data-color-mode')).toBe(false);
    expect(html.style.colorScheme).toBe('dark');
  });

  it('system follows the OS', () => {
    osDark = true;
    const svc = setup();
    expect(svc.resolved()).toBe('dark');
    expect(html.getAttribute('data-color-mode')).toBe('dark');
    fireOsChange(false);
    expect(svc.resolved()).toBe('light');
    expect(html.getAttribute('data-color-mode')).toBe('light');
  });

  it('explicit light wins over a dark OS', () => {
    osDark = true;
    const svc = setup();
    svc.set('light');
    expect(html.getAttribute('data-color-mode')).toBe('light');
    expect(storage.getItem(KEY)).toBe('light');
    fireOsChange(true);
    expect(html.getAttribute('data-color-mode')).toBe('light');
  });

  it('system removes the stored override', () => {
    const svc = setup();
    svc.set('dark');
    expect(storage.getItem(KEY)).toBe('dark');
    svc.set('system');
    expect(storage.getItem(KEY)).toBeNull();
    svc.set('dark');
    svc.set('auto');
    expect(storage.getItem(KEY)).toBeNull();
    expect(svc.mode()).toBe('system');
  });

  it('tolerates blocked storage', () => {
    storage.throwAll = true;
    let svc!: ColorModeService;
    expect(() => (svc = setup())).not.toThrow();
    expect(() => svc.set('dark')).not.toThrow();
    expect(html.getAttribute('data-color-mode')).toBe('dark');
    expect(() => svc.set('system')).not.toThrow();
    expect(html.getAttribute('data-color-mode')).toBe('light');
  });

  it('tolerates null storage', () => {
    const svc = setup([], null);
    expect(() => svc.set('dark')).not.toThrow();
    expect(html.getAttribute('data-color-mode')).toBe('dark');
    expect(() => svc.set('system')).not.toThrow();
    expect(html.getAttribute('data-color-mode')).toBe('light');
  });

  it('reads an invalid stored value as system', () => {
    storage.setItem(KEY, 'purple');
    expect(setup().mode()).toBe('system');
  });

  it('resolves light when matchMedia is missing', () => {
    (window as { matchMedia?: unknown }).matchMedia = undefined;
    const svc = setup();
    expect(svc.resolved()).toBe('light');
  });

  it('cycle and toggle', () => {
    const svc = setup();
    svc.cycle();
    expect(svc.mode()).toBe('light');
    svc.cycle();
    expect(svc.mode()).toBe('dark');
    svc.cycle();
    expect(svc.mode()).toBe('system');
    svc.toggle();
    expect(svc.mode()).toBe('dark');
    svc.set('system');
    osDark = true;
    fireOsChange(true);
    svc.toggle();
    expect(svc.mode()).toBe('light');
  });

  it('print output is light', () => {
    storage.setItem(KEY, 'dark');
    setup();
    window.dispatchEvent(new Event('beforeprint'));
    expect(html.getAttribute('data-color-mode')).toBe('light');
    expect(html.style.colorScheme).toBe('light');
    window.dispatchEvent(new Event('afterprint'));
    expect(html.getAttribute('data-color-mode')).toBe('dark');
  });

  it('removes listeners on destroy', () => {
    setup();
    expect(listeners.length).toBe(1);
    TestBed.resetTestingModule();
    expect(listeners.length).toBe(0);
  });

  it('constructs under SSR', () => {
    const svc = setup([{ provide: PLATFORM_ID, useValue: 'server' }]);
    svc.set('dark');
    expect(svc.mode()).toBe('dark');
    expect(svc.resolved()).toBe('dark');
    expect(html.hasAttribute('data-color-mode')).toBe(false);
    expect(matchMediaSpy).not.toHaveBeenCalled();
  });

  it('provider initializes eagerly', () => {
    storage.setItem(KEY, 'dark');
    TestBed.configureTestingModule({
      providers: [
        { provide: RNF_BROWSER_STORAGE, useValue: storage },
        provideRnForgeColorMode(),
      ],
    });
    TestBed.inject(EnvironmentInjector);
    expect(html.getAttribute('data-color-mode')).toBe('dark');
  });
});

describe('colorModeScript', () => {
  let originalMatchMedia: typeof window.matchMedia;
  let dark = false;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    window.matchMedia = (() => ({
      matches: dark,
    })) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
    localStorage.clear();
    html.removeAttribute('data-x');
    html.className = '';
    html.style.colorScheme = '';
    dark = false;
  });

  const run = () =>
    new Function(
      colorModeScript({
        storageKey: 'k',
        attribute: 'data-x',
        darkClass: 'dark',
      }),
    )();

  it('applies a stored dark before bootstrap', () => {
    localStorage.setItem('k', 'dark');
    run();
    expect(html.getAttribute('data-x')).toBe('dark');
    expect(html.classList.contains('dark')).toBe(true);
    expect(html.style.colorScheme).toBe('dark');
  });

  it('resolves from the OS when nothing is stored', () => {
    dark = true;
    run();
    expect(html.getAttribute('data-x')).toBe('dark');
    expect(html.classList.contains('dark')).toBe(true);
    expect(html.style.colorScheme).toBe('dark');
  });

  it('does not throw when storage throws and resolves from the OS', () => {
    dark = true;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw securityError();
    });
    expect(run).not.toThrow();
    expect(html.getAttribute('data-x')).toBe('dark');
  });

  it('honours a stored light over a dark OS and skips null outputs', () => {
    dark = true;
    localStorage.setItem('k', 'light');
    new Function(
      colorModeScript({
        storageKey: 'k',
        attribute: null,
        setColorScheme: false,
      }),
    )();
    expect(html.hasAttribute('data-x')).toBe(false);
    expect(html.style.colorScheme).toBe('');
  });
});
