import {
  type EnvironmentProviders,
  InjectionToken,
  makeEnvironmentProviders,
} from '@angular/core';

/** Every string `rnf-grid` shows or announces. */
export interface RnfGridLabels {
  /** The accessible name of a row's checkbox. */
  readonly selectRow: string;
  /** The accessible name of the header checkbox. */
  readonly selectAllLoaded: string;
  /** The banner text when every loaded row is selected. */
  readonly allLoadedSelected: (loaded: number) => string;
  /** The banner button that selects every matching row; `total` is unknown before the last page. */
  readonly selectAllMatching: (total: number | undefined) => string;
  /** The banner text when every matching row is selected. */
  readonly allMatchingSelected: (count: number | undefined) => string;
  /** The banner button that clears the selection. */
  readonly clearSelection: string;
  /** The empty state heading. */
  readonly empty: string;
  /** The first-load error heading. */
  readonly error: string;
  /** The retry button, in the error state and the loader row. */
  readonly retry: string;
  /** The accessible name of the first-load skeleton. */
  readonly loading: string;
  /** The loader row text, and the accessible name of its progress bar. */
  readonly loadingMore: string;
  /** The loader row text after a page failed. */
  readonly pageError: string;
}

/** The grid's application-wide configuration; every key is optional. */
export interface RnfGridConfig {
  readonly labels?: Partial<RnfGridLabels>;
}

/** The English defaults. */
export const RNF_GRID_DEFAULT_LABELS: RnfGridLabels = {
  selectRow: 'Select row',
  selectAllLoaded: 'Select all loaded rows',
  allLoadedSelected: (loaded) => `All ${loaded} loaded rows are selected.`,
  selectAllMatching: (total) =>
    total === undefined
      ? 'Select all matching'
      : `Select all ${total} matching`,
  allMatchingSelected: (count) =>
    count === undefined
      ? 'All matching rows are selected.'
      : `All ${count} matching rows are selected.`,
  clearSelection: 'Clear selection',
  empty: 'No rows to show',
  error: 'The rows could not be loaded',
  retry: 'Retry',
  loading: 'Loading rows…',
  loadingMore: 'Loading more rows…',
  pageError: 'More rows could not be loaded',
};

/** Holds the provided configuration; read it with `inject(RNF_GRID_CONFIG, { optional: true })`. */
export const RNF_GRID_CONFIG = new InjectionToken<RnfGridConfig>(
  'RNF_GRID_CONFIG',
);

/**
 * Overrides the grid's labels for the application. Optional: without it the English defaults
 * apply. The `labels` input of a grid overrides these, key by key.
 */
export function provideRnForgeGridConfig(
  config: RnfGridConfig,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: RNF_GRID_CONFIG, useValue: config },
  ]);
}
