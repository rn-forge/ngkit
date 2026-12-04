// external imports
import {
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';

// internal imports
import {
  Command,
  CommandRegistry,
  CommandRegistryOptions,
  formatShortcut,
  provideCommandRegistry,
  RNF_COMMAND_REGISTRY_OPTIONS,
} from './core.commands';
import { RNF_BROWSER_STORAGE } from './core.services';
import * as entry from '../index';

// definitions
function cmd(id: string, extra: Partial<Command> = {}): Command {
  return { id, label: id, run: () => undefined, ...extra };
}

function setup(
  options: CommandRegistryOptions = {},
  storage?: Storage | null,
): CommandRegistry {
  TestBed.configureTestingModule({
    providers: [
      provideCommandRegistry(options),
      ...(storage === undefined
        ? []
        : [{ provide: RNF_BROWSER_STORAGE, useValue: storage }]),
    ],
  });
  return TestBed.inject(CommandRegistry);
}

function ids(commands: readonly Command[]): string[] {
  return commands.map((c) => c.id);
}

function stubStorage(initial: Record<string, string> = {}): Storage {
  const data = { ...initial };
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  } as unknown as Storage;
}

describe('CommandRegistry', () => {
  describe('register', () => {
    it('adds commands; the returned function removes them and is idempotent', () => {
      const r = setup();
      const off = r.register([cmd('a'), cmd('b')]);
      expect(ids(r.commands())).toEqual(['a', 'b']);
      off();
      expect(r.commands()).toEqual([]);
      expect(() => off()).not.toThrow();
      expect(r.commands()).toEqual([]);
    });

    it('removes commands when the DestroyRef is destroyed', () => {
      const r = setup();
      const injector = createEnvironmentInjector(
        [],
        TestBed.inject(EnvironmentInjector),
      );
      r.register([cmd('a')], injector.get(DestroyRef));
      expect(ids(r.commands())).toEqual(['a']);
      injector.destroy();
      expect(r.commands()).toEqual([]);
    });

    it('lets a later duplicate id win and restores the earlier on unregister', () => {
      const r = setup();
      const first = cmd('x', { label: 'first' });
      const second = cmd('x', { label: 'second' });
      r.register([first]);
      const off = r.register([second]);
      expect(r.commands()).toEqual([second]);
      off();
      expect(r.commands()).toEqual([first]);
    });
  });

  describe('run', () => {
    it('returns false for an unknown id and a disabled command', () => {
      const r = setup();
      const run = vi.fn();
      r.register([cmd('off', { enabled: () => false, run })]);
      expect(r.run('nope')).toBe(false);
      expect(r.run('off')).toBe(false);
      expect(run).not.toHaveBeenCalled();
    });

    it('runs an enabled command once and returns true', () => {
      const r = setup();
      const run = vi.fn();
      r.register([cmd('on', { run })]);
      expect(r.run('on')).toBe(true);
      expect(run).toHaveBeenCalledTimes(1);
    });
  });

  describe('match', () => {
    const labels = [
      cmd('1', { label: 'Account settings' }),
      cmd('2', { label: 'Settings' }),
      cmd('3', { label: 'Reset account' }),
      cmd('4', { label: 'Billing', keywords: ['invoices'] }),
    ];

    function labelsFor(q: string): string[] {
      TestBed.resetTestingModule();
      const r = setup();
      r.register(labels);
      return r
        .flat(signal(q))()
        .map((c) => c.label);
    }

    it('orders by tier', () => {
      expect(labelsFor('set')).toEqual([
        'Settings',
        'Account settings',
        'Reset account',
      ]);
      expect(labelsFor('acc set')).toEqual([
        'Account settings',
        'Reset account',
      ]);
      expect(labelsFor('inv')).toEqual(['Billing']);
      expect(labelsFor('zzz')).toEqual([]);
    });

    it('ignores accents and case', () => {
      const r = setup();
      r.register([cmd('c', { label: 'Café menu' })]);
      expect(ids(r.flat(signal('cafe'))())).toEqual(['c']);
      expect(ids(r.flat(signal('CAFÉ'))())).toEqual(['c']);
    });

    it('re-runs when a signal read by enabled changes', () => {
      const r = setup();
      const on = signal(true);
      r.register([cmd('a', { enabled: () => on() })]);
      const flat = r.flat(signal(''));
      expect(ids(flat())).toEqual(['a']);
      on.set(false);
      expect(ids(flat())).toEqual([]);
      on.set(true);
      expect(ids(flat())).toEqual(['a']);
    });

    it('keeps registration group order for a query, not tier order', () => {
      const r = setup();
      r.register([
        cmd('a', { label: 'Zeta set', group: 'A' }),
        cmd('b', { label: 'Settings', group: 'B' }),
      ]);
      const q = signal('set');
      expect(
        r
          .match(q)()
          .map((g) => g.group),
      ).toEqual(['A', 'B']);
      expect(
        r
          .flat(q)()
          .map((c) => c.label),
      ).toEqual(['Zeta set', 'Settings']);
    });

    it('orders groups by groupOrder then first registration; flat follows', () => {
      const r = setup({ groupOrder: ['Actions'] });
      r.register([
        cmd('n1', { group: 'Nav' }),
        cmd('p1', { group: 'Pages' }),
        cmd('u1'),
        cmd('a1', { group: 'Actions' }),
        cmd('n2', { group: 'Nav' }),
      ]);
      const q = signal('');
      expect(
        r
          .match(q)()
          .map((g) => g.group),
      ).toEqual(['Actions', 'Nav', 'Pages', '']);
      expect(ids(r.flat(q)())).toEqual(['a1', 'n1', 'n2', 'p1', 'u1']);
      expect(r.groups().map((g) => g.group)).toEqual([
        'Actions',
        'Nav',
        'Pages',
        '',
      ]);
    });
  });

  describe('empty query and recent', () => {
    it('lists every enabled command grouped', () => {
      const r = setup();
      r.register([
        cmd('a', { group: 'G' }),
        cmd('b', { enabled: () => false }),
      ]);
      expect(r.match(signal('  '))()).toEqual([
        { group: 'G', commands: [expect.objectContaining({ id: 'a' })] },
      ]);
    });

    it('shows a Recent group first for an empty query only', () => {
      const r = setup({ recent: { group: 'Recent', limit: 2 } });
      r.register([
        cmd('a', { group: 'G' }),
        cmd('b', { group: 'G' }),
        cmd('c', { group: 'G' }),
        cmd('d', { group: 'G' }),
      ]);
      r.run('a');
      r.run('b');
      r.run('c');
      const groups = r.match(signal(''))();
      expect(groups.map((g) => g.group)).toEqual(['Recent', 'G']);
      expect(ids(groups[0].commands)).toEqual(['c', 'b']);
      expect(ids(groups[1].commands)).toEqual(['a', 'd']);
      expect(
        r
          .match(signal('a'))()
          .map((g) => g.group),
      ).not.toContain('Recent');
    });
  });

  describe('recent storage', () => {
    it('writes on run and a new registry reads it back', () => {
      const storage = stubStorage();
      const options = { recent: { group: 'Recent', storageKey: 'k' } };
      const r = setup(options, storage);
      r.register([cmd('a'), cmd('b')]);
      r.run('a');
      r.run('b');
      expect(JSON.parse(storage.getItem('k') as string)).toEqual(['b', 'a']);

      TestBed.resetTestingModule();
      const r2 = setup(options, storage);
      r2.register([cmd('a'), cmd('b')]);
      expect(ids(r2.match(signal(''))()[0].commands)).toEqual(['b', 'a']);
    });

    it('ignores storage errors and non-array contents', () => {
      const broken = {
        getItem: () => {
          throw new Error('no');
        },
        setItem: () => {
          throw new Error('no');
        },
      } as unknown as Storage;
      const r = setup({ recent: { group: 'Recent', storageKey: 'k' } }, broken);
      r.register([cmd('a')]);
      expect(r.run('a')).toBe(true);
      expect(ids(r.match(signal(''))()[0].commands)).toEqual(['a']);

      TestBed.resetTestingModule();
      const r2 = setup(
        { recent: { group: 'Recent', storageKey: 'k' } },
        stubStorage({ k: '{"x":1}' }),
      );
      r2.register([cmd('a')]);
      expect(
        r2
          .match(signal(''))()
          .map((g) => g.group),
      ).toEqual(['']);
    });

    it('keeps recent in memory when storage is null', () => {
      const r = setup({ recent: { group: 'Recent', storageKey: 'k' } }, null);
      r.register([cmd('a')]);
      r.run('a');
      expect(ids(r.match(signal(''))()[0].commands)).toEqual(['a']);
    });
  });

  describe('barrel', () => {
    it('exports the registry API', () => {
      expect(entry.CommandRegistry).toBe(CommandRegistry);
      expect(entry.provideCommandRegistry).toBe(provideCommandRegistry);
      expect(entry.RNF_COMMAND_REGISTRY_OPTIONS).toBe(
        RNF_COMMAND_REGISTRY_OPTIONS,
      );
    });
  });
});

function press(
  target: Element,
  key: string,
  init: KeyboardEventInit = {},
): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      code: `Key${key.toUpperCase()}`,
      bubbles: true,
      ...init,
    }),
  );
}

describe('CommandRegistry shortcuts', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('runs a command on its shortcut, not when disabled, and records recent', () => {
    const r = setup({ recent: { group: 'Recent' } });
    const run = vi.fn();
    const on = signal(true);
    r.register([cmd('k', { shortcut: '$mod+k', run, enabled: () => on() })]);
    press(document.body, 'k', { ctrlKey: true });
    expect(run).toHaveBeenCalledTimes(1);
    expect(ids(r.match(signal(''))()[0].commands)).toEqual(['k']);
    expect(r.match(signal(''))()[0].group).toBe('Recent');
    on.set(false);
    press(document.body, 'k', { ctrlKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('ignores editable targets unless allowed', () => {
    const r = setup();
    const run = vi.fn();
    const allowed = vi.fn();
    r.register([
      cmd('k', { shortcut: '$mod+k', run }),
      cmd('j', { shortcut: '$mod+j', run: allowed, allowInEditable: true }),
    ]);
    const input = document.createElement('input');
    document.body.appendChild(input);
    press(input, 'k', { ctrlKey: true });
    expect(run).not.toHaveBeenCalled();
    press(input, 'j', { ctrlKey: true });
    expect(allowed).toHaveBeenCalledTimes(1);
  });

  it('registerShortcut binds until unregistered or destroyed', () => {
    const r = setup();
    const h = vi.fn();
    const off = r.registerShortcut('$mod+j', h);
    press(document.body, 'j', { ctrlKey: true });
    expect(h).toHaveBeenCalledTimes(1);
    off();
    off();
    press(document.body, 'j', { ctrlKey: true });
    expect(h).toHaveBeenCalledTimes(1);

    const injector = createEnvironmentInjector(
      [],
      TestBed.inject(EnvironmentInjector),
    );
    const h2 = vi.fn();
    r.registerShortcut('$mod+m', h2, undefined, injector.get(DestroyRef));
    press(document.body, 'm', { ctrlKey: true });
    expect(h2).toHaveBeenCalledTimes(1);
    injector.destroy();
    press(document.body, 'm', { ctrlKey: true });
    expect(h2).toHaveBeenCalledTimes(1);
  });

  it('lets the later of two identical bindings win', () => {
    const r = setup();
    const first = vi.fn();
    const second = vi.fn();
    r.registerShortcut('$mod+j', first);
    r.registerShortcut('$mod+j', second);
    press(document.body, 'j', { ctrlKey: true });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('attaches one keydown listener and removes it on destroy', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const r = setup();
    r.registerShortcut('$mod+a', () => undefined);
    r.registerShortcut('$mod+b', () => undefined);
    r.register([cmd('c', { shortcut: '$mod+c' })]);
    const added = add.mock.calls.filter((c) => c[0] === 'keydown');
    expect(added).toHaveLength(1);
    TestBed.resetTestingModule();
    expect(remove).toHaveBeenCalledWith('keydown', added[0][1]);
  });

  it('attaches nothing on the server', () => {
    const add = vi.spyOn(window, 'addEventListener');
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    TestBed.inject(CommandRegistry).registerShortcut('$mod+a', () => undefined);
    expect(add.mock.calls.filter((c) => c[0] === 'keydown')).toHaveLength(0);
  });
});

describe('formatShortcut', () => {
  it('renders macOS and other platforms', () => {
    expect(formatShortcut('$mod+Shift+k', true)).toBe('⌘⇧K');
    expect(formatShortcut('$mod+Shift+k', false)).toBe('Ctrl+Shift+K');
    expect(formatShortcut('Alt+ArrowUp', true)).toBe('⌥ArrowUp');
    expect(formatShortcut('g i', false)).toBe('G I');
  });

  it('is exported from the barrel', () => {
    expect(entry.formatShortcut).toBe(formatShortcut);
  });
});
