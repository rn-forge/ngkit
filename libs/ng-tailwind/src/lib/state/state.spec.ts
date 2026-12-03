import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type RnfTone } from '../tone';
import { RnfEmptyState } from './empty-state.component';
import {
  RnfEmptyIcon,
  RnfStateActions,
  RnfStateHeading,
} from './state.directives';
import { RnfStateBlock, type RnfStateLive } from './state-block.component';

@Component({
  imports: [RnfStateBlock, RnfStateHeading, RnfStateActions],
  template: `
    <rnf-state-block [tone]="tone()" [live]="live()">
      <h3 rnfStateHeading>Save failed</h3>
      <p>Try again.</p>
      <div rnfStateActions>
        <button type="button">Retry</button>
        <a href="/x">Help</a>
      </div>
    </rnf-state-block>
  `,
})
class BlockHost {
  readonly tone = signal<RnfTone>('neutral');
  readonly live = signal<RnfStateLive>('off');
}

@Component({
  imports: [RnfStateBlock],
  template: `<rnf-state-block>Plain</rnf-state-block>`,
})
class DefaultsHost {}

@Component({
  imports: [RnfEmptyState, RnfEmptyIcon, RnfStateHeading],
  template: `
    <rnf-empty-state>
      <svg rnfEmptyIcon viewBox="0 0 1 1"></svg>
      <h3 rnfStateHeading>Nothing here</h3>
      <p>Add one.</p>
    </rnf-empty-state>
  `,
})
class EmptyHost {}

describe('RnfStateBlock and RnfEmptyState (F9.2, S9.2.2)', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('RnfStateBlock', () => {
    let fixture: ComponentFixture<BlockHost>;
    let host: BlockHost;
    const block = () =>
      fixture.nativeElement.querySelector('rnf-state-block') as HTMLElement;

    beforeEach(() => {
      TestBed.configureTestingModule({ imports: [BlockHost] });
      fixture = TestBed.createComponent(BlockHost);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('maps live to role', () => {
      expect(block().classList).toContain('rnf-state-block');
      expect(block().hasAttribute('role')).toBe(false);
      host.live.set('polite');
      fixture.detectChanges();
      expect(block().getAttribute('role')).toBe('status');
      host.live.set('assertive');
      fixture.detectChanges();
      expect(block().getAttribute('role')).toBe('alert');
      host.live.set('off');
      fixture.detectChanges();
      expect(block().hasAttribute('role')).toBe(false);
    });

    it('has no role by default', () => {
      const f = TestBed.createComponent(DefaultsHost);
      f.detectChanges();
      const el = f.nativeElement.querySelector(
        'rnf-state-block',
      ) as HTMLElement;
      expect(el.hasAttribute('role')).toBe(false);
      expect(el.dataset['tone']).toBe('neutral');
    });

    it.each([
      'neutral',
      'accent',
      'info',
      'success',
      'warning',
      'danger',
    ] as const)('reflects the %s tone', (tone) => {
      host.tone.set(tone);
      fixture.detectChanges();
      expect(block().dataset['tone']).toBe(tone);
    });

    it('projects the heading, body and actions in order', () => {
      const children = Array.from(block().children);
      expect(children[0].tagName).toBe('H3');
      expect(children[0].textContent).toBe('Save failed');
      expect(children[1].classList).toContain('rnf-state-body');
      expect(children[1].querySelector('p')?.textContent).toBe('Try again.');
      expect(children[2].classList).toContain('rnf-state-actions');
      const button = children[2].querySelector('button') as HTMLElement;
      const link = children[2].querySelector('a') as HTMLElement;
      expect(button.getAttribute('type')).toBe('button');
      expect(link.getAttribute('href')).toBe('/x');
      expect(button.hasAttribute('role')).toBe(false);
      expect(link.hasAttribute('role')).toBe(false);
    });
  });

  describe('RnfEmptyState', () => {
    it('hides the icon from assistive technology and has no role', () => {
      TestBed.configureTestingModule({ imports: [EmptyHost] });
      const fixture = TestBed.createComponent(EmptyHost);
      fixture.detectChanges();
      const host = fixture.nativeElement.querySelector(
        'rnf-empty-state',
      ) as HTMLElement;
      expect(host.classList).toContain('rnf-empty-state');
      expect(host.hasAttribute('role')).toBe(false);
      const svg = host.querySelector('svg') as SVGElement;
      expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(svg.closest('[aria-hidden="true"]')).not.toBe(host);
    });
  });
});
