import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Command, CommandRegistry } from '@rn-forge/ng/core';
import { RnfCommandPalette } from './command-palette.component';
import {
  RnfCommandIcon,
  RnfCommandPaletteTrigger,
} from './command-palette.directives';

@Component({
  imports: [RnfCommandPalette, RnfCommandPaletteTrigger, RnfCommandIcon],
  template: `
    <rnf-command-palette
      #p
      ariaLabel="Command palette"
      placeholder="Search"
      [emptyText]="emptyText()"
      [fallbackLabel]="fallbackLabel()"
      [openShortcut]="shortcut()"
      (fallback)="fallbackQuery.set($event)">
      <ng-template rnfCommandIcon let-command>
        <span class="icon">{{ command.id }}</span>
      </ng-template>
    </rnf-command-palette>
    <button class="trigger" [rnfCommandPaletteTrigger]="p">Open</button>
  `,
})
class Host {
  readonly palette = viewChild.required(RnfCommandPalette);
  readonly emptyText = signal<string | undefined>('Nothing here');
  readonly fallbackLabel = signal<((q: string) => string) | undefined>(
    undefined,
  );
  readonly shortcut = signal('$mod+k');
  readonly fallbackQuery = signal<string | null>(null);
}

describe('RnfCommandPalette (F9.6, S9.6.1)', () => {
  let registry: CommandRegistry;
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: Host;
  let ran: string[];
  let activeAtRun: Element | null = null;

  const trigger = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.trigger');
  const dialog = (): HTMLElement | null =>
    document.querySelector('[role="dialog"]');
  const field = (): HTMLInputElement =>
    document.querySelector('[role="combobox"]') as HTMLInputElement;
  const options = (): HTMLElement[] =>
    Array.from(document.querySelectorAll('[role="option"]'));
  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    TestBed.tick();
    fixture.detectChanges();
  };
  const key = (
    target: Element,
    k: string,
    init: KeyboardEventInit = {},
  ): void => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: k,
        code: k.length === 1 ? `Key${k.toUpperCase()}` : k,
        bubbles: true,
        ...init,
      }),
    );
  };
  const type = async (text: string): Promise<void> => {
    field().value = text;
    field().dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  };
  const cmd = (id: string, extra: Partial<Command> = {}): Command => ({
    id,
    label: id,
    run: () => {
      ran.push(id);
      activeAtRun = document.activeElement;
    },
    ...extra,
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    // jsdom has no layout, so CDK would treat every element as hidden and not focus it, and no
    // scrollIntoView; both are stubbed.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    HTMLElement.prototype.scrollIntoView = vi.fn();
    ran = [];
    registry = TestBed.inject(CommandRegistry);
    registry.register([
      cmd('home', { label: 'Home', group: 'Navigate', hint: 'Dashboard' }),
      cmd('settings', { label: 'Settings', group: 'Navigate' }),
      cmd('save', { label: 'Save', group: 'Actions', shortcut: '$mod+s' }),
    ]);
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
    trigger().focus();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((e) => e.remove());
    TestBed.resetTestingModule();
  });

  it('opens from the trigger with focus in the search field', async () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger().getAttribute('aria-keyshortcuts')).toBe('Control+k');
    trigger().click();
    await settle();
    expect(dialog()?.getAttribute('aria-label')).toBe('Command palette');
    expect(document.activeElement).toBe(field());
  });

  it('opens on the shortcut, and not when openShortcut is empty', async () => {
    key(document.body, 'k', { ctrlKey: true });
    await settle();
    expect(dialog()).not.toBeNull();
    host.palette().close();
    await settle();
    expect(dialog()).toBeNull();
    host.shortcut.set('');
    await settle();
    key(document.body, 'k', { ctrlKey: true });
    await settle();
    expect(dialog()).toBeNull();
  });

  it('shows labelled groups, hints, shortcuts and the icon template', async () => {
    trigger().click();
    await settle();
    const groups = Array.from(document.querySelectorAll('[role="group"]'));
    expect(groups).toHaveLength(2);
    const names = groups.map((g) => {
      const id = g.getAttribute('aria-labelledby') as string;
      return document.getElementById(id)?.textContent?.trim();
    });
    expect(names).toEqual(['Navigate', 'Actions']);
    const text = options().map((o) => o.textContent);
    expect(text.some((t) => t?.includes('Dashboard'))).toBe(true);
    expect(text.some((t) => t?.includes('Ctrl+S'))).toBe(true);
    expect(document.querySelectorAll('.icon')).toHaveLength(3);
  });

  it('filters as the user types', async () => {
    trigger().click();
    await settle();
    await type('sett');
    expect(options().map((o) => o.textContent?.trim())).toEqual([
      expect.stringContaining('Settings'),
    ]);
  });

  it('runs the active command once, after focus is back on the trigger', async () => {
    trigger().click();
    await settle();
    key(field(), 'ArrowDown');
    await settle();
    key(field(), 'Enter');
    await settle();
    expect(dialog()).toBeNull();
    expect(ran).toHaveLength(1);
    expect(activeAtRun).toBe(trigger());
  });

  it('closes on Escape without running and returns focus', async () => {
    trigger().click();
    await settle();
    key(field(), 'Escape');
    await settle();
    expect(dialog()).toBeNull();
    expect(ran).toEqual([]);
    expect(document.activeElement).toBe(trigger());
  });

  it('ignores a backdrop press within 500 ms of opening', async () => {
    const press = (): void => {
      const backdrop = document.querySelector(
        '.cdk-overlay-backdrop',
      ) as HTMLElement;
      for (const type of ['pointerdown', 'click']) {
        backdrop.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      }
    };
    trigger().click();
    await settle();
    press();
    await settle();
    expect(dialog()).not.toBeNull();
    vi.advanceTimersByTime(500);
    press();
    await settle();
    expect(dialog()).toBeNull();
  });

  it('offers the fallback as the only option and emits the query', async () => {
    host.fallbackLabel.set((q) => `Search for ${q}`);
    await settle();
    trigger().click();
    await settle();
    await type('zzz');
    expect(options().map((o) => o.textContent?.trim())).toEqual([
      'Search for zzz',
    ]);
    key(field(), 'ArrowDown');
    await settle();
    key(field(), 'Enter');
    await settle();
    expect(host.fallbackQuery()).toBe('zzz');
    expect(ran).toEqual([]);
  });

  it('shows emptyText in a status element without a fallback', async () => {
    trigger().click();
    await settle();
    expect(document.querySelector('[role="status"]')?.textContent).toBe('');
    await type('zzz');
    expect(options()).toHaveLength(0);
    expect(document.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      'Nothing here',
    );
  });

  it('points aria-activedescendant at the active option', async () => {
    trigger().click();
    await settle();
    key(field(), 'ArrowDown');
    await settle();
    const id = field().getAttribute('aria-activedescendant');
    expect(id).toBeTruthy();
    expect(document.getElementById(id as string)).toBe(
      options().find((o) => o.id === id),
    );
  });
});
