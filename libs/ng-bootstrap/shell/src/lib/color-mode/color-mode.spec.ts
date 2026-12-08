import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ColorModeService, RN_FORGE_APP_CONFIG_TOKEN } from '@rn-forge/ng/core';
import { StyleHelper } from '@rn-forge/ng-bootstrap';
import { UserSettingsService } from '@rn-forge/ng-bootstrap/auth';
import { ColorMode } from './color-mode';

describe('ColorMode', () => {
  let component: ColorMode;
  let fixture: ComponentFixture<ColorMode>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColorMode],
      providers: [
        { provide: RN_FORGE_APP_CONFIG_TOKEN, useValue: { name: 'test-app' } },
      ],
    });
    fixture = TestBed.createComponent(ColorMode);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('creates the component', () => {
    expect(component).toBeTruthy();
  });

  it('has configKey "colorMode"', () => {
    expect(component.configKey).toBe('colorMode');
  });
});

describe('ColorMode settings listener lifetime', () => {
  beforeEach(() => {
    localStorage.clear();
    (window as unknown as { matchMedia: unknown }).matchMedia = () => ({
      matches: false,
      addEventListener() {
        /* noop */
      },
      removeEventListener() {
        /* noop */
      },
    });
    TestBed.configureTestingModule({
      imports: [ColorMode],
      providers: [
        { provide: RN_FORGE_APP_CONFIG_TOKEN, useValue: { name: 'test-app' } },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  async function mount(): Promise<ComponentFixture<ColorMode>> {
    const fixture = TestBed.createComponent(ColorMode);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('does not apply colour mode after destroy, and repeated mount/destroy does not multiply', async () => {
    const spy = vi.spyOn(TestBed.inject(StyleHelper), 'setColorMode');
    const settings = TestBed.inject(UserSettingsService);

    for (let i = 0; i < 5; i++) {
      (await mount()).destroy();
    }
    spy.mockClear();

    const live = await mount();
    spy.mockClear();
    settings.updateSetting('colorMode', 'dark');

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('dark');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
    live.destroy();
  });

  it('shows the current stored value on mount', async () => {
    const spy = vi.spyOn(TestBed.inject(StyleHelper), 'setColorMode');
    TestBed.inject(UserSettingsService).updateSetting('colorMode', 'light');
    const live = await mount();
    expect(spy).toHaveBeenCalledWith('light');
    live.destroy();
  });

  it('follows a clear to the default mode', async () => {
    const settings = TestBed.inject(UserSettingsService);
    const live = await mount();
    settings.updateSetting('colorMode', 'dark');
    const spy = vi.spyOn(TestBed.inject(StyleHelper), 'setColorMode');

    settings.clearStoredSettings();

    expect(spy).toHaveBeenLastCalledWith('auto');
    live.destroy();
  });
});

describe('ColorMode on ColorModeService', () => {
  let osDark = false;
  let listeners: ((e: { matches: boolean }) => void)[] = [];

  beforeEach(() => {
    localStorage.clear();
    osDark = false;
    listeners = [];
    (window as unknown as { matchMedia: unknown }).matchMedia = () => ({
      get matches() {
        return osDark;
      },
      addEventListener(_: string, l: (e: { matches: boolean }) => void) {
        listeners.push(l);
      },
      removeEventListener() {
        /* noop */
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  function configure(extra: object[] = []) {
    TestBed.configureTestingModule({
      imports: [ColorMode],
      providers: [
        { provide: RN_FORGE_APP_CONFIG_TOKEN, useValue: { name: 'test-app' } },
        ...extra,
      ],
    });
  }

  async function mount(): Promise<ComponentFixture<ColorMode>> {
    const fixture = TestBed.createComponent(ColorMode);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  function button(fixture: ComponentFixture<ColorMode>, label: string) {
    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button.dropdown-item'),
    );
    return buttons.find((b) =>
      b.textContent?.includes(label),
    ) as HTMLButtonElement;
  }

  it('works without UserSettingsService', async () => {
    configure([{ provide: UserSettingsService, useValue: null }]);
    const service = TestBed.inject(ColorModeService);
    service.set('dark');
    const fixture = await mount();

    expect(fixture.componentInstance).toBeTruthy();
    expect(button(fixture, 'Dark').getAttribute('aria-pressed')).toBe('true');

    button(fixture, 'Light').click();
    expect(service.mode()).toBe('light');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe(
      'light',
    );
    fixture.destroy();
  });

  it('syncs the setting when UserSettingsService is present', async () => {
    configure();
    const spy = vi.spyOn(TestBed.inject(UserSettingsService), 'updateSetting');
    const fixture = await mount();

    button(fixture, 'Dark').click();

    expect(spy).toHaveBeenCalledWith('colorMode', 'dark');
    expect(TestBed.inject(ColorModeService).mode()).toBe('dark');
    fixture.destroy();
  });

  it('setColorMode delegates to ColorModeService', () => {
    configure();
    const service = TestBed.inject(ColorModeService);
    const helper = TestBed.inject(StyleHelper);

    helper.setColorMode('dark');
    expect(service.mode()).toBe('dark');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');

    helper.setColorMode('auto');
    expect(service.mode()).toBe('system');

    helper.setColorMode('dark');
    helper.setColorMode('bogus');
    expect(service.mode()).toBe('dark');
  });

  it('data-bs-theme follows the OS under system', () => {
    configure();
    osDark = true;
    const helper = TestBed.inject(StyleHelper);

    helper.setColorMode('auto');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');

    osDark = false;
    listeners.forEach((l) => l({ matches: false }));
    TestBed.tick();
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe(
      'light',
    );
  });
});
