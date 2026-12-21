import { FocusMonitor } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { RnfButton } from './button.component';

@Component({
  imports: [RnfButton],
  template: `
    <button
      rnfButton
      [variant]="variant()"
      [shape]="shape()"
      [size]="size()"
      [disabled]="disabled()"
      [busy]="busy()"
      (click)="clicks.set(clicks() + 1)">
      Save
    </button>
  `,
})
class ButtonHost {
  readonly variant = signal<'secondary' | 'primary' | 'ghost'>('secondary');
  readonly shape = signal<'default' | 'pill'>('default');
  readonly size = signal<'md' | 'sm'>('md');
  readonly disabled = signal(false);
  readonly busy = signal(false);
  readonly clicks = signal(0);
}

@Component({
  imports: [RnfButton, RouterLink],
  template: `
    <a
      rnfButton
      routerLink="/x"
      [variant]="variant()"
      [disabled]="disabled()"
      [busy]="busy()"
      (click)="clicks.set(clicks() + 1)">
      Go
    </a>
  `,
})
class AnchorHost {
  readonly variant = signal<'secondary' | 'danger'>('secondary');
  readonly disabled = signal(false);
  readonly busy = signal(false);
  readonly clicks = signal(0);
}

@Component({
  imports: [RnfButton],
  template: `
    <form (submit)="$event.preventDefault(); submitted.set(submitted() + 1)">
      <button rnfButton type="submit">Send</button>
    </form>
  `,
})
class FormHost {
  readonly submitted = signal(0);
}

@Component({
  imports: [RnfButton],
  template: `
    <button
      rnfButton
      [disabled]="disabled()"
      [busy]="busy()"
      [disabledReason]="reason()"
      (click)="clicks.set(clicks() + 1)">
      Save
    </button>
  `,
})
class ReasonHost {
  readonly disabled = signal(true);
  readonly busy = signal(false);
  readonly reason = signal<string | null>('Nothing to save');
  readonly clicks = signal(0);
}

@Component({
  imports: [RnfButton],
  template: `
    <form (submit)="$event.preventDefault(); submitted.set(submitted() + 1)">
      <button
        rnfButton
        type="submit"
        [disabled]="true"
        disabledReason="Nothing to save">
        Send
      </button>
    </form>
  `,
})
class ReasonFormHost {
  readonly submitted = signal(0);
}

@Component({
  imports: [RnfButton, RouterLink],
  template: `
    <a rnfButton routerLink="/x" [disabled]="true" disabledReason="Not yet">
      Go
    </a>
  `,
})
class ReasonAnchorHost {}

@Component({ template: '' })
class Page {}

describe('RnfButton (F8.3, S8.3.1)', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('on <button>', () => {
    let fixture: ComponentFixture<ButtonHost>;
    let host: ButtonHost;
    const button = () =>
      fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    beforeEach(() => {
      TestBed.configureTestingModule({ imports: [ButtonHost] });
      fixture = TestBed.createComponent(ButtonHost);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('keeps its tag and gets the class and default data attributes', () => {
      expect(button().tagName).toBe('BUTTON');
      expect(button().classList).toContain('rnf-button');
      expect(button().dataset['variant']).toBe('secondary');
      expect(button().dataset['shape']).toBe('default');
      expect(button().dataset['size']).toBe('md');
      expect(button().hasAttribute('disabled')).toBe(false);
      expect(button().hasAttribute('aria-busy')).toBe(false);
    });

    it('reflects the inputs in the data attributes', () => {
      host.variant.set('primary');
      host.shape.set('pill');
      host.size.set('sm');
      fixture.detectChanges();
      expect(button().dataset['variant']).toBe('primary');
      expect(button().dataset['shape']).toBe('pill');
      expect(button().dataset['size']).toBe('sm');
    });

    it('sets the native disabled attribute and no aria-disabled when disabled', () => {
      host.disabled.set(true);
      fixture.detectChanges();
      expect(button().disabled).toBe(true);
      expect(button().hasAttribute('aria-disabled')).toBe(false);
      expect(button().hasAttribute('tabindex')).toBe(false);
    });

    it('sets disabled and aria-busy when busy', () => {
      host.busy.set(true);
      fixture.detectChanges();
      expect(button().disabled).toBe(true);
      expect(button().getAttribute('aria-busy')).toBe('true');
    });

    it('reaches a (click) handler when enabled', () => {
      button().click();
      expect(host.clicks()).toBe(1);
    });
  });

  describe('on <a routerLink>', () => {
    let fixture: ComponentFixture<AnchorHost>;
    let host: AnchorHost;
    let router: Router;
    const anchor = () =>
      fixture.nativeElement.querySelector('a') as HTMLAnchorElement;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [AnchorHost],
        providers: [provideRouter([{ path: 'x', component: Page }])],
      });
      fixture = TestBed.createComponent(AnchorHost);
      host = fixture.componentInstance;
      router = TestBed.inject(Router);
      fixture.detectChanges();
    });

    it('keeps its tag, gets the class and default data attributes', () => {
      expect(anchor().tagName).toBe('A');
      expect(anchor().classList).toContain('rnf-button');
      expect(anchor().dataset['variant']).toBe('secondary');
      expect(anchor().dataset['shape']).toBe('default');
      expect(anchor().dataset['size']).toBe('md');
      expect(anchor().getAttribute('href')).toBe('/x');
      expect(anchor().hasAttribute('aria-disabled')).toBe(false);
      expect(anchor().hasAttribute('tabindex')).toBe(false);
      expect(anchor().hasAttribute('disabled')).toBe(false);
    });

    it('navigates and reaches a (click) handler when enabled', async () => {
      anchor().click();
      await fixture.whenStable();
      expect(router.url).toBe('/x');
      expect(host.clicks()).toBe(1);
    });

    it('swallows clicks when disabled', async () => {
      host.disabled.set(true);
      fixture.detectChanges();
      expect(anchor().getAttribute('aria-disabled')).toBe('true');
      expect(anchor().getAttribute('tabindex')).toBe('-1');
      expect(anchor().hasAttribute('disabled')).toBe(false);

      anchor().click();
      await fixture.whenStable();
      expect(router.url).toBe('/');
      expect(host.clicks()).toBe(0);
    });

    it('swallows clicks when busy and sets aria-busy', async () => {
      host.busy.set(true);
      fixture.detectChanges();
      expect(anchor().getAttribute('aria-busy')).toBe('true');
      expect(anchor().getAttribute('aria-disabled')).toBe('true');
      expect(anchor().getAttribute('tabindex')).toBe('-1');

      anchor().click();
      await fixture.whenStable();
      expect(router.url).toBe('/');
      expect(host.clicks()).toBe(0);
    });

    it('navigates again once re-enabled', async () => {
      host.disabled.set(true);
      fixture.detectChanges();
      host.disabled.set(false);
      fixture.detectChanges();
      anchor().click();
      await fixture.whenStable();
      expect(router.url).toBe('/x');
      expect(host.clicks()).toBe(1);
    });
  });

  describe('in a form', () => {
    it('submits the form from a type="submit" button', () => {
      TestBed.configureTestingModule({ imports: [FormHost] });
      const fixture = TestBed.createComponent(FormHost);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector(
        'button',
      ) as HTMLButtonElement;
      expect(button.getAttribute('type')).toBe('submit');
      button.click();
      expect(fixture.componentInstance.submitted()).toBe(1);
    });
  });

  describe('disabledReason (F9.10, S9.10.2)', () => {
    let fixture: ComponentFixture<ReasonHost>;
    let host: ReasonHost;
    const button = () =>
      (fixture.nativeElement as HTMLElement).querySelector(
        'button',
      ) as HTMLButtonElement;
    const panels = () =>
      document.querySelectorAll('.cdk-overlay-container rnf-tooltip-panel');
    const describedText = () =>
      (button().getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent);

    beforeEach(() => {
      vi.useFakeTimers();
      TestBed.configureTestingModule({ imports: [ReasonHost] });
      fixture = TestBed.createComponent(ReasonHost);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    afterEach(() => {
      vi.useRealTimers();
      TestBed.resetTestingModule();
    });

    it('renders aria-disabled and stays focusable', () => {
      expect(button().getAttribute('aria-disabled')).toBe('true');
      expect(button().hasAttribute('disabled')).toBe(false);
      expect(button().hasAttribute('tabindex')).toBe(false);
      button().focus();
      expect(document.activeElement).toBe(button());
    });

    it('swallows clicks', () => {
      button().click();
      expect(host.clicks()).toBe(0);
    });

    it('submits no form', () => {
      TestBed.resetTestingModule();
      const f = TestBed.createComponent(ReasonFormHost);
      f.detectChanges();
      (f.nativeElement.querySelector('button') as HTMLButtonElement).click();
      expect(f.componentInstance.submitted()).toBe(0);
    });

    it('describes and shows the reason', async () => {
      expect(describedText()).toEqual(['Nothing to save']);
      TestBed.inject(FocusMonitor).focusVia(button(), 'keyboard');
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();
      expect(panels().length).toBe(1);
      expect(panels()[0].textContent).toContain('Nothing to save');
    });

    it('a reason on an enabled button does nothing', async () => {
      host.disabled.set(false);
      fixture.detectChanges();
      expect(button().hasAttribute('aria-disabled')).toBe(false);
      expect(button().hasAttribute('aria-describedby')).toBe(false);
      button().click();
      expect(host.clicks()).toBe(1);
      TestBed.inject(FocusMonitor).focusVia(button(), 'keyboard');
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();
      expect(panels().length).toBe(0);
    });

    it('re-enabling removes the description', () => {
      expect(button().hasAttribute('aria-describedby')).toBe(true);
      host.disabled.set(false);
      fixture.detectChanges();
      expect(button().hasAttribute('aria-describedby')).toBe(false);
    });

    it('busy without disabled behaves as before', () => {
      host.disabled.set(false);
      host.busy.set(true);
      fixture.detectChanges();
      expect(button().hasAttribute('disabled')).toBe(true);
      expect(button().getAttribute('aria-busy')).toBe('true');
      expect(button().hasAttribute('aria-describedby')).toBe(false);
    });

    it('no reason behaves as before', () => {
      host.reason.set(null);
      fixture.detectChanges();
      expect(button().hasAttribute('disabled')).toBe(true);
      expect(button().hasAttribute('aria-disabled')).toBe(false);
    });

    it('an anchor with a reason stays in the tab order', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [ReasonAnchorHost],
        providers: [provideRouter([{ path: 'x', component: Page }])],
      });
      const f = TestBed.createComponent(ReasonAnchorHost);
      f.detectChanges();
      const a = f.nativeElement.querySelector('a') as HTMLAnchorElement;
      expect(a.hasAttribute('tabindex')).toBe(false);
      expect(a.getAttribute('aria-disabled')).toBe('true');
      a.click();
      await vi.advanceTimersByTimeAsync(0);
      expect(TestBed.inject(Router).url).toBe('/');
    });
  });
});
