// external imports
import {
  computed,
  DestroyRef,
  EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  signal,
  Signal,
} from '@angular/core';

// internal imports
import { RNF_BROWSER_STORAGE } from './core.services';

// definitions
/** A named action an application exposes to a command palette or similar UI. */
export interface Command {
  /** Unique id; a later registration with the same id replaces this one. */
  readonly id: string;
  /** The text matched against a query and shown to the user. */
  readonly label: string;
  /** Group the command is listed under; none means the group `''`. */
  readonly group?: string;
  /** Secondary text for a renderer. */
  readonly hint?: string;
  /** Icon name for a renderer. */
  readonly icon?: string;
  /** Extra words that match a query but are not shown. */
  readonly keywords?: readonly string[];
  /** Key binding in tinykeys syntax; stored only, bound by a later story. */
  readonly shortcut?: string;
  /** Whether the shortcut fires in an editable element; stored only. */
  readonly allowInEditable?: boolean;
  /** Read at match and run time; false hides and blocks the command. */
  readonly enabled?: () => boolean;
  /** Runs the command. */
  run(): void;
}

/** Commands sharing a group name, in display order. */
export interface CommandGroup {
  readonly group: string;
  readonly commands: readonly Command[];
}

/** Options for CommandRegistry. */
export interface CommandRegistryOptions {
  /** Groups listed here come first, in this order; others follow in first-registration order. */
  readonly groupOrder?: readonly string[];
  /** Opt-in recent commands, shown only for an empty query. */
  readonly recent?: {
    readonly group: string;
    readonly limit?: number;
    readonly storageKey?: string;
  };
}

/** Options token for CommandRegistry; defaults to `{}`. */
export const RNF_COMMAND_REGISTRY_OPTIONS =
  new InjectionToken<CommandRegistryOptions>('RnForgeCommandRegistryOptions', {
    providedIn: 'root',
    factory: () => ({}),
  });

/** Provides the options CommandRegistry reads. */
export function provideCommandRegistry(
  options: CommandRegistryOptions,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: RNF_COMMAND_REGISTRY_OPTIONS, useValue: options },
  ]);
}

function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}

function words(s: string): string[] {
  return normalize(s)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const DEFAULT_RECENT_LIMIT = 5;

/**
 * Holds an application's commands, matches a query against them and runs them.
 *
 * @example
 * ```ts
 * const registry = inject(CommandRegistry);
 * registry.register(
 *   [{ id: 'home', label: 'Go home', group: 'Navigate', run: () => router.navigate(['/']) }],
 *   inject(DestroyRef),
 * );
 * const query = signal('');
 * const results = registry.match(query); // Signal<CommandGroup[]>
 * ```
 */
@Injectable({ providedIn: 'root' })
export class CommandRegistry {
  private readonly options = inject(RNF_COMMAND_REGISTRY_OPTIONS);
  private readonly storage = inject(RNF_BROWSER_STORAGE);
  private readonly entries = signal<readonly { readonly command: Command }[]>(
    [],
  );
  private readonly recentIds = signal<readonly string[]>([]);

  /** Effective commands (the later of two duplicate ids), in registration order. */
  readonly commands: Signal<readonly Command[]> = computed(() => {
    const entries = this.entries();
    const last = new Map<string, number>();
    entries.forEach((e, i) => last.set(e.command.id, i));
    return entries
      .filter((e, i) => last.get(e.command.id) === i)
      .map((e) => e.command);
  });

  /** Every effective command, enabled or not, grouped in group order. */
  readonly groups: Signal<readonly CommandGroup[]> = computed(() =>
    this.group(this.commands()),
  );

  constructor() {
    const key = this.options.recent?.storageKey;
    if (key && this.storage) {
      try {
        const parsed: unknown = JSON.parse(this.storage.getItem(key) ?? 'null');
        if (
          Array.isArray(parsed) &&
          parsed.every((v) => typeof v === 'string')
        ) {
          this.recentIds.set(parsed.slice(0, this.limit()));
        }
      } catch {
        // ignore unreadable storage
      }
    }
  }

  /**
   * Registers commands; returns an idempotent function that removes them.
   * With a DestroyRef they are also removed when it is destroyed.
   */
  register(commands: readonly Command[], destroyRef?: DestroyRef): () => void {
    const added = commands.map((command) => ({ command }));
    this.entries.update((list) => [...list, ...added]);
    const unregister = (): void => {
      this.entries.update((list) => list.filter((e) => !added.includes(e)));
    };
    destroyRef?.onDestroy(unregister);
    return unregister;
  }

  /** Runs an enabled command by id; returns false when unknown or disabled. */
  run(id: string): boolean {
    const command = this.commands().find((c) => c.id === id);
    if (!command || command.enabled?.() === false) {
      return false;
    }
    this.remember(id);
    command.run();
    return true;
  }

  /** Commands matching the query, grouped; an empty query lists all enabled ones. */
  match(query: Signal<string>): Signal<readonly CommandGroup[]> {
    return computed(() => {
      const enabled = this.commands().filter((c) => c.enabled?.() !== false);
      const q = normalize(query()).trim();
      if (!q) {
        return this.withRecent(enabled);
      }
      const tokens = q.split(/\s+/);
      const ranked: { command: Command; tier: number; index: number }[] = [];
      enabled.forEach((command, index) => {
        const tier = this.tier(command, q, tokens);
        if (tier) {
          ranked.push({ command, tier, index });
        }
      });
      ranked.sort((a, b) => a.tier - b.tier || a.index - b.index);
      return this.group(ranked.map((r) => r.command));
    });
  }

  /** The commands of `match(query)` in display order, for arrow-key navigation. */
  flat(query: Signal<string>): Signal<readonly Command[]> {
    const grouped = this.match(query);
    return computed(() => grouped().flatMap((g) => g.commands));
  }

  private tier(command: Command, q: string, tokens: string[]): number {
    const label = normalize(command.label);
    if (label.startsWith(q)) {
      return 1;
    }
    const labelWords = words(command.label);
    if (tokens.every((t) => labelWords.some((w) => w.startsWith(t)))) {
      return 2;
    }
    const keywordWords = (command.keywords ?? []).flatMap(words);
    const all = [...labelWords, ...keywordWords];
    if (
      tokens.every((t) => all.some((w) => w.startsWith(t)) || label.includes(t))
    ) {
      return 3;
    }
    return 0;
  }

  private withRecent(enabled: readonly Command[]): readonly CommandGroup[] {
    const recent = this.options.recent;
    if (!recent) {
      return this.group(enabled);
    }
    const byId = new Map(enabled.map((c) => [c.id, c]));
    const picked: Command[] = [];
    for (const id of this.recentIds()) {
      const command = byId.get(id);
      if (command && !picked.includes(command)) {
        picked.push(command);
      }
      if (picked.length >= this.limit()) {
        break;
      }
    }
    const rest = this.group(enabled.filter((c) => !picked.includes(c)));
    return picked.length
      ? [{ group: recent.group, commands: picked }, ...rest]
      : rest;
  }

  private group(commands: readonly Command[]): readonly CommandGroup[] {
    const byGroup = new Map<string, Command[]>();
    for (const c of commands) {
      const name = c.group ?? '';
      byGroup.set(name, [...(byGroup.get(name) ?? []), c]);
    }
    const order = this.options.groupOrder ?? [];
    const names = [
      ...new Set(this.commands().map((c) => c.group ?? '')),
    ].filter((g) => byGroup.has(g));
    const first = order.filter((g) => byGroup.has(g));
    return [...first, ...names.filter((g) => !first.includes(g))].map((g) => ({
      group: g,
      commands: byGroup.get(g) ?? [],
    }));
  }

  private limit(): number {
    return this.options.recent?.limit ?? DEFAULT_RECENT_LIMIT;
  }

  private remember(id: string): void {
    if (!this.options.recent) {
      return;
    }
    const next = [id, ...this.recentIds().filter((i) => i !== id)].slice(
      0,
      this.limit(),
    );
    this.recentIds.set(next);
    const key = this.options.recent.storageKey;
    if (key && this.storage) {
      try {
        this.storage.setItem(key, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
  }
}
