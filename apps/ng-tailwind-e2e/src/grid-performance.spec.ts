import { expect, test } from '@playwright/test';

const OVER_MS = 20; // a dropped frame at 60 Hz (ADR-0010 background)
const MAX_SHARE = 0.05; // the gate: at most 5% of frames over OVER_MS
const TOTAL_ROWS = 12_000;
const STEP_PX = 300;

declare global {
  interface Window {
    __frames: number[];
    __stopFrames: boolean;
  }
}

test.describe('grid performance gate', () => {
  test.setTimeout(240_000);

  test(`at most ${MAX_SHARE * 100}% of frames exceed ${OVER_MS} ms while scrolling 12,000 rows at 4x CPU throttle`, async ({
    page,
  }) => {
    await page.goto(
      '/iframe.html?id=benchmarks-grid--benchmark&viewMode=story',
    );
    const viewport = page.locator('cdk-virtual-scroll-viewport');
    await viewport.waitFor();
    await expect(page.locator('[role=gridcell]').first()).toBeVisible();

    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    try {
      await page.evaluate(() => {
        window.__frames = [];
        window.__stopFrames = false;
        let last = performance.now();
        const tick = (now: number) => {
          window.__frames.push(now - last);
          last = now;
          if (!window.__stopFrames) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      const started = Date.now();
      await viewport.evaluate(
        (el, { total, step }) =>
          new Promise<void>((resolve) => {
            const scroll = () => {
              const atBottom =
                el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
              const last = Math.max(
                -1,
                ...Array.from(
                  el.querySelectorAll<HTMLElement>('[data-row-index]'),
                ).map((row) => Number(row.dataset['rowIndex'])),
              );
              if (atBottom && last === total - 1) {
                resolve();
                return;
              }
              el.scrollBy(0, step);
              requestAnimationFrame(scroll);
            };
            requestAnimationFrame(scroll);
          }),
        { total: TOTAL_ROWS, step: STEP_PX },
      );
      const totalMs = Date.now() - started;

      const frames = await page.evaluate(() => {
        window.__stopFrames = true;
        return window.__frames.slice(1);
      });
      const over = frames.filter((f) => f > OVER_MS).length;
      const share = over / frames.length;
      const sorted = [...frames].sort((a, b) => a - b);
      const p95 =
        sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
      const summary = `grid-performance: frames=${frames.length} over${OVER_MS}ms=${(share * 100).toFixed(2)}% p95=${p95.toFixed(1)}ms total=${totalMs}ms`;
      console.log(summary);
      test
        .info()
        .annotations.push({ type: 'grid-performance', description: summary });

      const tops = await page.evaluate(() => ({
        viewport: document
          .querySelector('cdk-virtual-scroll-viewport')
          ?.getBoundingClientRect().top,
        header: document
          .querySelector('[role=columnheader]')
          ?.getBoundingClientRect().top,
      }));
      expect(tops.header).toBe(tops.viewport);
      // CI agents report only; see the design's Performance gate section.
      if (!process.env['CI']) {
        expect(share).toBeLessThanOrEqual(MAX_SHARE);
      }
    } finally {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    }
  });
});
