// external imports
import {
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';

// internal imports
import {
  Command,
  CommandRegistry,
  CommandRegistryOptions,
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
