import { describe, expect, it } from 'vitest';
import { allowsMajor, lowestVersion } from './vitest-version';

describe('lowestVersion', () => {
  it.each([
    ['~22.2.0', [22, 2, 0, 1]],
    ['^22.0.6', [22, 0, 6, 1]],
    ['22.3', [22, 3, 0, 1]],
    ['22.x', [22, 0, 0, 1]],
    ['>=22.2.0 <24', [22, 2, 0, 1]],
    ['^21.0.0 || ^22.2.0', [21, 0, 0, 1]],
    ['22.2.0 - 23', [22, 2, 0, 1]],
    ['>22.1', [22, 2, 0, 1]],
    ['>22', [23, 0, 0, 1]],
    ['> 22.1.0', [22, 1, 1, 1]],
    ['<23', [0, 0, 0, 1]],
    ['v22.2.0', [22, 2, 0, 1]],
    ['npm:@angular/build@~22.2.0', [22, 2, 0, 1]],
    ['22.2.0-rc.1', [22, 2, 0, 0]],
    ['^22.3.0-rc.0', [22, 3, 0, 0]],
    ['latest', undefined],
    ['*', undefined],
    ['', undefined],
    ['file:../x', undefined],
    ['git+https://x/y#v4.0.0', undefined],
  ])('%j', (range, expected) => {
    expect(lowestVersion(range)).toEqual(expected);
  });
});

describe('allowsMajor', () => {
  it.each([
    ['^4.0.8', false],
    ['^3.2.0', false],
    ['~4.1', false],
    ['4.x', false],
    ['4.1.12', false],
    ['>=4 <5', false],
    ['>=4 <=4.9.0', false],
    ['4 - 4.9', false],
    ['^5.1.2', true],
    ['^4.0.8 || ^5.0.0', true],
    ['>=4', true],
    ['>=4 <6', true],
    ['>=4 <5.1', true],
    ['>=4 <=5', true],
    ['>=4 <=5.0.0', true],
    ['latest', true],
    ['*', true],
  ])('%j allows 5: %s', (range, expected) => {
    expect(allowsMajor(range, 5)).toBe(expected);
  });
});
