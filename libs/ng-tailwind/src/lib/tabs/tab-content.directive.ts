import { TabContent } from '@angular/aria/tabs';
import { Directive } from '@angular/core';

/** Marks the template of a tab panel, which renders only while its tab is selected. */
@Directive({
  selector: 'ng-template[rnfTabContent]',
  hostDirectives: [TabContent],
})
export class RnfTabContent {}
