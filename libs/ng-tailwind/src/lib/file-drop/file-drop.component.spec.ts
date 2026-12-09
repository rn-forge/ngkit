import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type RnfFileRejection, RnfFileDrop } from './file-drop.component';

@Component({
  imports: [RnfFileDrop],
  template: `
    <rnf-file-drop
      [accept]="accept()"
      [maxSize]="maxSize()"
      [disabled]="disabled()"
      label="Drop an image here"
      buttonLabel="Choose file"
      (fileAccepted)="accepted.push($event)"
      (fileRejected)="rejected.push($event)" />
  `,
})
class DropHost {
  readonly accept = signal('');
  readonly maxSize = signal<number | null>(null);
  readonly disabled = signal(false);
  readonly accepted: File[] = [];
  readonly rejected: RnfFileRejection[] = [];
}

function file(name: string, type: string, size = 5): File {
  return new File(['x'.repeat(size)], name, { type });
}

function dragEvent(type: string, files: File[] = []): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { files } });
  return event;
}

describe('RnfFileDrop (F9.7, S9.7.1)', () => {
  let fixture: ComponentFixture<DropHost>;
  let host: DropHost;
  const zone = () =>
    (fixture.nativeElement as HTMLElement).querySelector(
      'rnf-file-drop',
    ) as HTMLElement;
  const input = () => zone().querySelector('input') as HTMLInputElement;
  const button = () => zone().querySelector('button') as HTMLButtonElement;

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(DropHost);
    host = fixture.componentInstance;
    await settle();
  });
  afterEach(() => TestBed.resetTestingModule());

  it('emits an accepted file on drop', async () => {
    host.accept.set('image/*');
    host.maxSize.set(10);
    await settle();
    const f = file('a.png', 'image/png');
    zone().dispatchEvent(dragEvent('drop', [f]));
    expect(host.accepted).toEqual([f]);
    expect(host.rejected).toEqual([]);
  });

  it('rejects a wrong type', async () => {
    host.accept.set('image/*');
    await settle();
    const f = file('a.txt', 'text/plain');
    zone().dispatchEvent(dragEvent('drop', [f]));
    expect(host.accepted).toEqual([]);
    expect(host.rejected).toEqual([{ file: f, reason: 'type' }]);
  });

  it('rejects an oversized file', async () => {
    host.maxSize.set(3);
    await settle();
    const f = file('a.png', 'image/png');
    zone().dispatchEvent(dragEvent('drop', [f]));
    expect(host.rejected).toEqual([{ file: f, reason: 'size' }]);
  });

  it('type wins over size', async () => {
    host.accept.set('image/*');
    host.maxSize.set(3);
    await settle();
    zone().dispatchEvent(dragEvent('drop', [file('a.txt', 'text/plain')]));
    expect(host.rejected.map((r) => r.reason)).toEqual(['type']);
  });

  it('matches extensions and exact types', async () => {
    host.accept.set('.PDF, image/png');
    await settle();
    const pdf = file('report.pdf', '');
    const png = file('b.bin', 'image/png');
    const jpg = file('c.jpg', 'image/jpeg');
    zone().dispatchEvent(dragEvent('drop', [pdf, png, jpg]));
    expect(host.accepted).toEqual([pdf, png]);
    expect(host.rejected).toEqual([{ file: jpg, reason: 'type' }]);
  });

  it('checks every dropped file', async () => {
    host.accept.set('image/*');
    await settle();
    const good = file('a.png', 'image/png');
    const bad = file('a.txt', 'text/plain');
    zone().dispatchEvent(dragEvent('drop', [good, bad]));
    expect(host.accepted).toEqual([good]);
    expect(host.rejected).toEqual([{ file: bad, reason: 'type' }]);
  });

  it('sets and clears data-drag-over', () => {
    const over = () => {
      fixture.detectChanges();
      return zone().hasAttribute('data-drag-over');
    };
    zone().dispatchEvent(dragEvent('dragenter'));
    expect(over()).toBe(true);
    zone().dispatchEvent(dragEvent('dragenter'));
    zone().dispatchEvent(dragEvent('dragleave'));
    expect(over()).toBe(true);
    zone().dispatchEvent(dragEvent('dragleave'));
    expect(over()).toBe(false);
    zone().dispatchEvent(dragEvent('dragenter'));
    zone().dispatchEvent(dragEvent('drop'));
    expect(over()).toBe(false);
  });

  it('ignores drops while disabled', async () => {
    host.disabled.set(true);
    await settle();
    zone().dispatchEvent(dragEvent('dragenter'));
    fixture.detectChanges();
    expect(zone().hasAttribute('data-drag-over')).toBe(false);
    const drop = dragEvent('drop', [file('a.png', 'image/png')]);
    zone().dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(host.accepted).toEqual([]);
    expect(host.rejected).toEqual([]);
    expect(button().disabled).toBe(true);
  });

  it('the button opens the picker', () => {
    const spy = vi.spyOn(input(), 'click').mockImplementation(() => undefined);
    button().click();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('picked files go through the same checks', async () => {
    host.accept.set('image/*');
    await settle();
    const f = file('a.txt', 'text/plain');
    Object.defineProperty(input(), 'files', {
      value: [f],
      configurable: true,
    });
    input().dispatchEvent(new Event('change'));
    expect(host.rejected).toEqual([{ file: f, reason: 'type' }]);
    expect(input().value).toBe('');
  });

  it('renders only supplied copy', () => {
    expect(
      zone().querySelector('.rnf-file-drop-label')?.textContent?.trim(),
    ).toBe('Drop an image here');
    expect(button().textContent?.trim()).toBe('Choose file');
  });
});
