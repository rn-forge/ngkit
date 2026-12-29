import { getDependencyVersionFromPackageJson, Tree } from '@nx/devkit';
import { VITEST_4_VERSION, VITEST_5_VERSION } from './versions';

/** Major, minor, patch, and `0` for a pre-release or `1` for a release. */
type Version = readonly [number, number, number, number];

interface Comparator {
  readonly operator: string;
  /** The numeric parts written, so one to three. */
  readonly parts: readonly number[];
  readonly release: number;
}

const VERSION =
  /^v?(\d+|x|\*)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
const COMPARATOR = /^(\^|~|>=|<=|>|<|=)?(.*)$/;

/** The first Angular release that accepts Vitest 5. */
const ANGULAR_WITH_VITEST_5: Version = [22, 2, 0, 1];

function parseComparator(text: string): Comparator | undefined {
  const [, operator = '', rest = ''] = COMPARATOR.exec(text) ?? [];
  const match = VERSION.exec(rest);
  if (!match) {
    return undefined;
  }
  const parts: number[] = [];
  for (const part of match.slice(1, 4)) {
    if (part === undefined || !/^\d+$/.test(part)) {
      break;
    }
    parts.push(Number(part));
  }
  return parts.length
    ? { operator, parts, release: match[4] ? 0 : 1 }
    : undefined;
}

function parseAlternative(text: string): Comparator[] | undefined {
  const hyphen = /^(\S+)\s+-\s+(\S+)$/.exec(text.trim());
  const words = hyphen
    ? [`>=${hyphen[1]}`, `<=${hyphen[2]}`]
    : text
        .replace(/(>=|<=|>|<|=|\^|~)\s+/g, '$1')
        .trim()
        .split(/\s+/);
  const comparators = words.map(parseComparator);
  return comparators.every((c) => c !== undefined) ? comparators : undefined;
}

/** The alternatives of a declared range, or `undefined` when it is unknown. */
function parseRange(range: string): Comparator[][] | undefined {
  const value = range.replace(/^npm:@?[^@]+@/, '');
  if (/[:/]/.test(value)) {
    return undefined;
  }
  const alternatives = value.split('||').map(parseAlternative);
  return alternatives.every((a) => a !== undefined) ? alternatives : undefined;
}

function compare(a: Version, b: Version): number {
  const index = a.findIndex((part, i) => part !== b[i]);
  return index < 0 ? 0 : a[index] - b[index];
}

function filled({ parts, release }: Comparator): Version {
  const [major, minor = 0, patch = 0] = parts;
  return [major, minor, patch, release];
}

/** The lowest version one comparator allows, or `undefined` for `<` and `<=`. */
function lowerBound(comparator: Comparator): Version | undefined {
  const { operator, parts, release } = comparator;
  if (operator.startsWith('<')) {
    return undefined;
  }
  if (operator !== '>') {
    return filled(comparator);
  }
  const [major, minor, patch] = parts;
  if (minor === undefined) {
    return [major + 1, 0, 0, 1];
  }
  if (patch === undefined) {
    return [major, minor + 1, 0, 1];
  }
  return release ? [major, minor, patch + 1, 1] : filled(comparator);
}

/**
 * The lowest version a declared range allows, or `undefined` when the range is
 * unknown.
 */
export function lowestVersion(range: string): Version | undefined {
  const lowest = parseRange(range)?.map((comparators) =>
    comparators.reduce<Version>(
      (highest, comparator) => {
        const bound = lowerBound(comparator);
        return bound && compare(bound, highest) > 0 ? bound : highest;
      },
      [0, 0, 0, 1],
    ),
  );
  return lowest?.sort(compare)[0];
}

/** Whether a comparator leaves some version of `major` or later allowed. */
function leaves(comparator: Comparator, major: number): boolean {
  const { operator, parts } = comparator;
  switch (operator) {
    case '>':
    case '>=':
      return true;
    case '<':
      return (
        compare(filled({ ...comparator, release: 1 }), [major, 0, 0, 1]) > 0
      );
    // `^ ~ =`, bare versions and `<=` all reach no higher than their major.
    default:
      return parts[0] >= major;
  }
}

/**
 * Whether a declared range allows some version of `major` or later. An unknown
 * range does.
 */
export function allowsMajor(range: string, major: number): boolean {
  return (
    parseRange(range)?.some((comparators) =>
      comparators.every((comparator) => leaves(comparator, major)),
    ) ?? true
  );
}

/**
 * The `vitest` and `@vitest/coverage-v8` ranges to declare in an application,
 * and the warning to log when they cannot install Vitest 5. A declared range is
 * kept and the other package follows it.
 */
export function planVitest(tree: Tree): {
  vitest: string;
  coverage: string;
  warning?: string;
} {
  const declared = (name: string) =>
    getDependencyVersionFromPackageJson(tree, name);
  const angular = declared('@angular/build') ?? declared('@angular/core');
  const lowest = angular ? lowestVersion(angular) : undefined;
  const current =
    lowest !== undefined && compare(lowest, ANGULAR_WITH_VITEST_5) >= 0;

  const ownVitest = declared('vitest');
  const ownCoverage = declared('@vitest/coverage-v8');
  const fallback = current ? VITEST_5_VERSION : VITEST_4_VERSION;
  const vitest = ownVitest ?? ownCoverage ?? fallback;
  const coverage = ownCoverage ?? vitest;
  if (allowsMajor(vitest, 5)) {
    return { vitest, coverage };
  }

  const upgrade = `vitest and @vitest/coverage-v8 to ${VITEST_5_VERSION}.`;
  const fix = current
    ? `Upgrade ${upgrade}`
    : `Upgrade Angular to 22.2 or later first, then ${upgrade}`;
  return {
    vitest,
    coverage,
    warning: `Vitest "${vitest}" cannot install Vitest 5: tests that use localStorage fail on Node 25 and later, which includes Node 26. ${fix}`,
  };
}
