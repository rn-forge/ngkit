import * as devkit from '@nx/devkit';
import {
  addProjectConfiguration,
  readJson,
  readProjectConfiguration,
  Tree,
} from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import configureTestingGenerator from './generator';
import { ConfigureTestingGeneratorSchema } from './schema';

vi.mock('@nx/devkit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nx/devkit')>()),
  installPackagesTask: vi.fn(),
}));

const LIB_SPEC = 'libs/my-lib/tsconfig.spec.json';
const APP_SPEC = 'apps/my-app/tsconfig.spec.json';

function createLib(
  tree: Tree,
  executor = '@nx/angular:unit-test',
  extra: Record<string, unknown> = {},
): void {
  addProjectConfiguration(tree, 'my-lib', {
    root: 'libs/my-lib',
    sourceRoot: 'libs/my-lib/src',
    projectType: 'library',
    targets: {
      build: { executor: '@nx/angular:package' },
      test: {
        executor,
        options: { watch: false, include: ['src/**/*.spec.ts'], ...extra },
      },
    },
  });
  tree.write(
    LIB_SPEC,
    JSON.stringify({
      extends: './tsconfig.json',
      include: ['src/**/*.spec.ts'],
    }),
  );
}

function createApp(tree: Tree): void {
  addProjectConfiguration(tree, 'my-app', {
    root: 'apps/my-app',
    sourceRoot: 'apps/my-app/src',
    projectType: 'application',
    targets: { build: { executor: '@angular/build:application' } },
  });
}

function testTarget(tree: Tree, project: string) {
  return readProjectConfiguration(tree, project).targets?.['test'];
}

function snapshot(tree: Tree): Record<string, string | null> {
  const files = [
    'package.json',
    LIB_SPEC,
    APP_SPEC,
    'libs/my-lib/project.json',
    'apps/my-app/project.json',
  ];
  return Object.fromEntries(
    files.map((f) => [f, tree.exists(f) ? tree.read(f, 'utf-8') : null]),
  );
}

const run = (tree: Tree, o: Partial<ConfigureTestingGeneratorSchema>) =>
  configureTestingGenerator(tree, {
    project: 'my-lib',
    skipInstall: true,
    ...o,
  });

type Sections = Partial<
  Record<'dependencies' | 'devDependencies', Record<string, string>>
>;

function declare(tree: Tree, sections: Sections): void {
  devkit.updateJson(tree, 'package.json', (json) => ({
    ...json,
    ...sections,
  }));
}

function versions(tree: Tree): [string | undefined, string | undefined] {
  const dev = readJson(tree, 'package.json').devDependencies;
  return [dev['vitest'], dev['@vitest/coverage-v8']];
}

describe('configureTestingGenerator', () => {
  let tree: Tree;

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
    createLib(tree);
    createApp(tree);
    vi.mocked(devkit.installPackagesTask).mockClear();
  });

  it('sets the coverage threshold and keeps other options', async () => {
    await run(tree, { coverageThreshold: 80 });
    const options = testTarget(tree, 'my-lib')?.options;
    expect(options.coverage).toBe(true);
    expect(options.coverageReporters).toEqual(['text', 'html', 'json']);
    expect(options.coverageThresholds).toEqual({
      statements: 80,
      branches: 80,
      functions: 80,
      lines: 80,
    });
    expect(options.watch).toBe(false);
    expect(options.include).toEqual(['src/**/*.spec.ts']);
  });

  it('defaults the threshold to 35 and splits reporters', async () => {
    await run(tree, {});
    expect(testTarget(tree, 'my-lib')?.options.coverageThresholds).toEqual({
      statements: 35,
      branches: 35,
      functions: 35,
      lines: 35,
    });
    await run(tree, { reporters: 'text-summary, lcov' });
    expect(testTarget(tree, 'my-lib')?.options.coverageReporters).toEqual([
      'text-summary',
      'lcov',
    ]);
  });

  it('adds a test target and tsconfig.spec.json when missing', async () => {
    await run(tree, { project: 'my-app' });
    const target = testTarget(tree, 'my-app');
    expect(target?.executor).toBe('@nx/angular:unit-test');
    expect(target?.options.tsConfig).toBe(APP_SPEC);
    expect(target?.options.watch).toBe(false);
    expect(target?.options.coverage).toBe(true);
    expect(target?.options.coverageReporters).toEqual(['text', 'html', 'json']);
    expect(target?.options.coverageThresholds.lines).toBe(35);
    expect(readJson(tree, APP_SPEC)).toEqual({
      extends: './tsconfig.json',
      compilerOptions: {
        outDir: '../../dist/out-tsc',
        types: ['vitest/globals'],
      },
      include: ['src/**/*.ts', 'src/**/*.d.ts'],
      exclude: ['**/*.stories.ts', '**/*.stories.js'],
    });
  });

  it('patches an existing tsconfig.spec.json', async () => {
    await run(tree, {});
    const json = readJson(tree, LIB_SPEC);
    expect(json.include).toEqual([
      'src/**/*.spec.ts',
      'src/**/*.ts',
      'src/**/*.d.ts',
    ]);
    expect(json.exclude).toEqual(['**/*.stories.ts', '**/*.stories.js']);
    expect(json.compilerOptions.types).toEqual(['vitest/globals']);
  });

  it('declares the Vitest dependencies and keeps existing versions', async () => {
    devkit.updateJson(tree, 'package.json', (j) => {
      j.devDependencies = { ...j.devDependencies, vitest: '^4.0.0' };
      return j;
    });
    await run(tree, {});
    const dev = readJson(tree, 'package.json').devDependencies;
    expect(dev['vitest']).toBe('^4.0.0');
    expect(dev['@vitest/coverage-v8']).toBe('^4.0.0');
    expect(dev['jsdom']).toBe('^27.4.0');
  });

  it('adds the dependencies when absent', async () => {
    await run(tree, {});
    expect(readJson(tree, 'package.json').devDependencies['vitest']).toBe(
      '^4.1.12',
    );
  });

  it.each([undefined, '~22.3.1'])('is idempotent with %s', async (build) => {
    if (build) {
      declare(tree, { devDependencies: { '@angular/build': build } });
    }
    await run(tree, {});
    await run(tree, { project: 'my-app' });
    const first = snapshot(tree);
    await run(tree, {});
    await run(tree, { project: 'my-app' });
    expect(snapshot(tree)).toEqual(first);
  });

  describe.each(['@angular/build', '@angular/core'])(
    'Vitest version with only %s',
    (name) => {
      it.each([
        ['~22.2.0', '^5.1.2'],
        ['~22.3.1', '^5.1.2'],
        ['~22.1.0', '^4.1.12'],
        ['^22.0.6', '^4.1.12'],
        ['latest', '^4.1.12'],
        [undefined, '^4.1.12'],
      ])('at %s adds %s', async (range, expected) => {
        declare(tree, { devDependencies: range ? { [name]: range } : {} });
        await run(tree, {});
        expect(versions(tree)).toEqual([expected, expected]);
      });
    },
  );

  it('does not fall back to core for an unknown @angular/build', async () => {
    declare(tree, {
      dependencies: { '@angular/core': '~22.3.0' },
      devDependencies: { '@angular/build': 'latest' },
    });
    await run(tree, {});
    expect(versions(tree)).toEqual(['^4.1.12', '^4.1.12']);
  });

  it.each(['vitest', '@vitest/coverage-v8'])(
    'gives the other package the range of %s',
    async (name) => {
      declare(tree, { devDependencies: { [name]: '^4.0.8' } });
      await run(tree, {});
      expect(versions(tree)).toEqual(['^4.0.8', '^4.0.8']);
    },
  );

  it('changes neither of two declared versions', async () => {
    declare(tree, {
      devDependencies: {
        vitest: '^4.0.8',
        '@vitest/coverage-v8': '^3.2.0',
      },
    });
    await run(tree, {});
    expect(versions(tree)).toEqual(['^4.0.8', '^3.2.0']);
  });

  describe('with a pnpm catalog', () => {
    let root: string;

    beforeEach(() => {
      root = mkdtempSync(join(tmpdir(), 'configure-testing-'));
      writeFileSync(join(root, 'pnpm-lock.yaml'), '');
      Object.defineProperty(tree, 'root', { value: root });
      return () => rmSync(root, { recursive: true, force: true });
    });

    it('gives the other package the catalog range', async () => {
      tree.write('pnpm-workspace.yaml', 'catalog:\n  vitest: ^4.0.8\n');
      declare(tree, { devDependencies: { vitest: 'catalog:' } });
      await run(tree, {});
      expect(versions(tree)).toEqual(['catalog:', '^4.0.8']);
    });

    it('reads a catalogued @angular/build', async () => {
      tree.write(
        'pnpm-workspace.yaml',
        "catalog:\n  '@angular/build': ~22.2.0\n",
      );
      declare(tree, { devDependencies: { '@angular/build': 'catalog:' } });
      await run(tree, {});
      expect(versions(tree)).toEqual(['^5.1.2', '^5.1.2']);
    });
  });

  it('counts vitest and @angular/build in dependencies', async () => {
    declare(tree, { dependencies: { '@angular/build': '~22.2.0' } });
    await run(tree, {});
    expect(versions(tree)).toEqual(['^5.1.2', '^5.1.2']);

    tree = createTreeWithEmptyWorkspace();
    createLib(tree);
    declare(tree, { dependencies: { vitest: '^4.0.8' } });
    await run(tree, {});
    expect(versions(tree)).toEqual([undefined, '^4.0.8']);
  });

  describe('Vitest 4 warning', () => {
    async function warnings(
      sections: Sections,
      skipInstall: boolean,
    ): Promise<{ text: string[]; added: ReturnType<typeof versions> }> {
      const warn = vi
        .spyOn(devkit.logger, 'warn')
        .mockImplementation(() => undefined);
      const fresh = createTreeWithEmptyWorkspace();
      createLib(fresh);
      declare(fresh, sections);
      await run(fresh, { skipInstall });
      const text = warn.mock.calls.map(([message]) => String(message));
      warn.mockRestore();
      return { text, added: versions(fresh) };
    }

    it.each([
      ['^4.0.8', 1],
      ['^3.2.0', 1],
      [undefined, 1],
      ['^5.1.2', 0],
      ['^4.0.8 || ^5.0.0', 0],
      ['>=4', 0],
      ['latest', 0],
    ])('for vitest %s logs %i time(s)', async (vitest, count) => {
      const sections: Sections = {
        devDependencies: vitest ? { vitest } : {},
      };
      const skipped = await warnings(sections, true);
      expect(skipped.text).toHaveLength(count);
      expect(await warnings(sections, false)).toEqual(skipped);
    });

    it.each([
      ['~22.1.0', true],
      ['latest', true],
      ['~22.3.1', false],
    ])('with Angular %s mentions Angular: %s', async (build, mentions) => {
      const sections = {
        devDependencies: { vitest: '^4.0.8', '@angular/build': build },
      };
      const { text } = await warnings(sections, true);
      expect(text).toHaveLength(1);
      expect(text[0]).toContain('"^4.0.8"');
      expect(text[0].includes('Angular')).toBe(mentions);
    });
  });

  describe('with a @angular/build:unit-test target', () => {
    const executor = '@angular/build:unit-test';

    beforeEach(() => {
      tree = createTreeWithEmptyWorkspace();
    });

    it('adds coverage and keeps the executor and options', async () => {
      createLib(tree, executor);
      await run(tree, {});
      const target = testTarget(tree, 'my-lib');
      expect(target?.executor).toBe(executor);
      expect(target?.options.watch).toBe(false);
      expect(target?.options.include).toEqual(['src/**/*.spec.ts']);
      expect(target?.options.coverage).toBe(true);
      expect(target?.options.coverageReporters).toEqual([
        'text',
        'html',
        'json',
      ]);
      expect(target?.options.coverageThresholds.lines).toBe(35);
      const json = readJson(tree, LIB_SPEC);
      expect(json.compilerOptions.types).toEqual(['vitest/globals']);
      expect(json.include).toContain('src/**/*.ts');
      expect(json.exclude).toContain('**/*.stories.ts');
    });

    it('keeps a declared Vitest 4 in an application and warns once', async () => {
      createApp(tree);
      const config = readProjectConfiguration(tree, 'my-app');
      devkit.updateProjectConfiguration(tree, 'my-app', {
        ...config,
        targets: { ...config.targets, test: { executor, options: {} } },
      });
      declare(tree, { devDependencies: { vitest: '^4.0.8' } });
      const warn = vi
        .spyOn(devkit.logger, 'warn')
        .mockImplementation(() => undefined);
      await run(tree, { project: 'my-app' });
      expect(versions(tree)).toEqual(['^4.0.8', '^4.0.8']);
      expect(warn).toHaveBeenCalledTimes(1);
      warn.mockRestore();
    });

    it('changes no file on a second run', async () => {
      createLib(tree, executor);
      await run(tree, {});
      const first = snapshot(tree);
      await run(tree, {});
      expect(snapshot(tree)).toEqual(first);
    });
  });

  describe.each(['@nx/angular:unit-test', '@angular/build:unit-test'])(
    'runner on %s',
    (executor) => {
      beforeEach(() => {
        tree = createTreeWithEmptyWorkspace();
      });

      it('refuses karma and changes nothing', async () => {
        createLib(tree, executor, { runner: 'karma' });
        const before = snapshot(tree);
        const error = await run(tree, {}).catch((e: Error) => e.message);
        expect(error).toContain('Karma');
        expect(snapshot(tree)).toEqual(before);
      });

      it('accepts vitest', async () => {
        createLib(tree, executor, { runner: 'vitest' });
        await run(tree, {});
        expect(testTarget(tree, 'my-lib')?.options.runner).toBe('vitest');
      });
    },
  );

  it('refuses another executor and changes nothing', async () => {
    tree = createTreeWithEmptyWorkspace();
    createLib(tree, '@nx/vitest:test');
    const before = snapshot(tree);
    const error = await run(tree, {}).catch((e: Error) => e.message);
    expect(error).toContain('@nx/angular:unit-test');
    expect(error).toContain('@angular/build:unit-test');
    expect(error).toContain('@nx/vitest:test');
    expect(snapshot(tree)).toEqual(before);
  });

  it('refuses a non-Angular project', async () => {
    addProjectConfiguration(tree, 'plain', { root: 'libs/plain', targets: {} });
    await expect(run(tree, { project: 'plain' })).rejects.toThrow(
      'Project "plain" is not an Angular application or library.',
    );
  });

  it('returns undefined with skipInstall and an install callback without', async () => {
    expect(await run(tree, {})).toBeUndefined();
    const callback = await run(tree, { skipInstall: false });
    expect(callback).toBeInstanceOf(Function);
    expect(devkit.installPackagesTask).not.toHaveBeenCalled();
    await callback?.();
    expect(devkit.installPackagesTask).toHaveBeenCalled();
  });
});
