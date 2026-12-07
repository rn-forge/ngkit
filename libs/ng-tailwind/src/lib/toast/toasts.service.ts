import {
  type EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  signal,
} from '@angular/core';
import { type RnfTone } from '../tone';

export interface RnfToastAction {
  readonly label: string;
  run(): void;
}

export interface RnfToastOptions {
  readonly message: string;
  /** Default `neutral`. */
  readonly tone?: RnfTone;
  readonly action?: RnfToastAction;
  /** Default 5000; 0 keeps the toast open until it is dismissed. */
  readonly durationMs?: number;
}

export interface RnfToastRef {
  dismiss(): void;
}

export interface RnfToastsConfig {
  /** The accessible name of each toast's close button. */
  readonly closeLabel: string;
}

/** An open toast, as `RnfToastStack` renders it. */
export interface RnfToastEntry {
  readonly id: number;
  readonly options: RnfToastOptions;
}

const CONFIG = new InjectionToken<RnfToastsConfig>('RNF_TOASTS_CONFIG');
const DEFAULT_DURATION_MS = 5000;

/** Supplies the close button's accessible name; `RnfToasts` throws without it. */
export function provideRnfToasts(
  config: RnfToastsConfig,
): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: CONFIG, useValue: config }]);
}

interface Timer {
  handle: ReturnType<typeof setTimeout> | undefined;
  remaining: number;
  startedAt: number;
}

/**
 * Holds the open toasts as a signal for `RnfToastStack` to render. A toast closes after
 * `durationMs` (default 5000), unless the stack pauses it while the pointer or focus is on it.
 */
@Injectable({ providedIn: 'root' })
export class RnfToasts {
  private readonly config = inject(CONFIG, { optional: true });
  readonly closeLabel: string;

  private readonly entries = signal<readonly RnfToastEntry[]>([]);
  readonly toasts = this.entries.asReadonly();

  private readonly timers = new Map<number, Timer>();
  private nextId = 0;

  constructor() {
    if (!this.config) {
      throw new Error(
        '[rn-forge.ng-tailwind] RnfToasts needs provideRnfToasts({ closeLabel }) in the application providers.',
      );
    }
    this.closeLabel = this.config.closeLabel;
  }

  show(toast: RnfToastOptions): RnfToastRef {
    const id = this.nextId++;
    this.entries.update((entries) => [...entries, { id, options: toast }]);
    const duration = toast.durationMs ?? DEFAULT_DURATION_MS;
    if (duration > 0) {
      this.timers.set(id, {
        handle: undefined,
        remaining: duration,
        startedAt: 0,
      });
      this.resume(id);
    }
    return { dismiss: () => this.dismiss(id) };
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer.handle);
      this.timers.delete(id);
    }
    if (this.entries().some((entry) => entry.id === id)) {
      this.entries.update((entries) => entries.filter((e) => e.id !== id));
    }
  }

  /** Stops the toast's timer and keeps the time left. */
  pause(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.handle === undefined) return;
    clearTimeout(timer.handle);
    timer.handle = undefined;
    timer.remaining = Math.max(
      0,
      timer.remaining - (Date.now() - timer.startedAt),
    );
  }

  /** Starts the toast's timer for the time left. */
  resume(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.handle !== undefined) return;
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => this.dismiss(id), timer.remaining);
  }
}
