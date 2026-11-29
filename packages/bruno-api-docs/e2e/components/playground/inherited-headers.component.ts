import type { Locator } from '@playwright/test';
import { BaseComponent } from '../base.component';

export class InheritedHeadersComponent extends BaseComponent {
  readonly view = this.page.getByTestId('playground-view');
  readonly toggle = this.view.getByTestId('headers-tab-toggle-inherited');
  readonly inheritedSectionToggle = this.view.getByTestId('headers-tab-inherited-section-toggle');
  readonly requestSectionToggle = this.view.getByTestId('headers-tab-request-section-toggle');
  readonly rows = this.view.getByTestId(/^key-value-table-inherited-row-/);

  row(name: string): Locator {
    return this.view.getByTestId(`key-value-table-inherited-row-${name.toLowerCase()}`);
  }

  checkbox(name: string): Locator {
    return this.row(name).getByTestId('key-value-table-checkbox-input');
  }

  sourceLink(name: string): Locator {
    return this.view.getByTestId(`headers-tab-source-${name.toLowerCase()}`);
  }
}
