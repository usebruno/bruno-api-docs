import type { Locator } from '@playwright/test';
import { BaseComponent } from './base.component';
import { KeyValueTableComponent } from './key-value-table/key-value-table.component';
import { CodeEditorComponent } from './code-editor/code-editor.component';
import { RequestAuthComponent } from './playground/auth.component';
import { InheritedHeadersComponent } from './playground/inherited-headers.component';
import { MethodSelectorComponent } from './playground/method-selector.component';
import { PlaygroundVariableComponent } from './playground/playground-variable.component';
import { EnvSwitcherComponent } from './layout/env-switcher.component';
import { EnvEditorComponent } from './environments/env-editor.component';
import { CodeSnippetComponent } from './request/code-snippet.component';
import type { DockMode } from '../../../bruno-shared/src/utils/playgroundDock';
import { SidebarComponent } from './sidebar.component';

export class PlaygroundComponent extends BaseComponent {
  readonly keyValueTable = new KeyValueTableComponent(this.page);
  readonly preRequestVars = new KeyValueTableComponent(this.page, 'variables-pre-request');
  readonly postResponseVars = new KeyValueTableComponent(this.page, 'variables-post-response');
  readonly pathParams = new KeyValueTableComponent(this.page, 'params-path');
  // The Auth tab lives inside the playground request pane; open it with selectTab('auth').
  readonly auth = new RequestAuthComponent(this.page);
  readonly inheritedHeaders = new InheritedHeadersComponent(this.page);
  readonly methodSelector = new MethodSelectorComponent(this.page);
  readonly preRequestScriptEditor = new CodeEditorComponent(this.page, 'scripts-editor-pre-request');
  readonly postResponseScriptEditor = new CodeEditorComponent(this.page, 'scripts-editor-post-response');
  readonly bodyEditor = new CodeEditorComponent(this.page, 'body-editor');
  readonly testsEditor = new CodeEditorComponent(this.page, 'tests-editor');
  readonly scriptFileEditor = new CodeEditorComponent(this.page, 'playground-script-file-editor');
  readonly paramsBulkEditor = new CodeEditorComponent(this.page, 'param-bulk-editor');
  readonly variable = new PlaygroundVariableComponent(this.page);
  readonly envSwitcher = new EnvSwitcherComponent(this.page, 'playground-env-switcher');
  readonly envEditor = new EnvEditorComponent(this.page);
  readonly codeSnippet = new CodeSnippetComponent(this.page, 'query-bar-code-snippet');

  readonly urlInput = this.page.getByTestId('query-bar-url');
  readonly header = this.page.getByTestId('playground-header');
  readonly switcher = this.page.getByTestId('playground-dock-switcher');
  readonly content = this.page.getByTestId('playground-content');
  readonly runner = this.page.getByTestId('playground-runner');
  readonly loadError = this.page.getByTestId('playground-load-error');
  readonly sidebarPanel = this.page.getByTestId('playground-sidebar-panel');
  readonly sidebarTree = new SidebarComponent(this.page, this.sidebarPanel);
  readonly sidebarResizer = this.page.getByTestId('playground-sidebar-resizer');
  readonly sidebarBackdrop = this.page.getByTestId('playground-sidebar-backdrop');
  readonly collectionNode = this.page.getByTestId('sidebar-collection-root');
  readonly collectionCollapseToggle = this.collectionNode.getByRole('button', {
    name: /Collapse collection|Expand collection/
  });

  readonly collectionRootLink = this.collectionNode.getByRole('button', {
    name: /Bruno Testbench|Collection/
  });

  readonly view = this.root.getByTestId('playground-view');
  readonly viewTitle = this.view.getByTestId('title-label');
  readonly bulkEditToggle = this.view.getByTestId('bulk-edit-toggle');
  readonly sidebarToggle = this.page.getByTestId('playground-sidebar-toggle');
  readonly treeItems = this.page.getByTestId('playground-sidebar-panel').getByTestId('sidebar-item');
  readonly searchInput = this.page.getByTestId('playground-sidebar-search');
  readonly clearSearchButton = this.sidebarPanel.getByRole('button', { name: 'Clear search' });
  readonly closeButton = this.page.getByTestId('playground-close');
  readonly collapseButton = this.page.getByTestId('playground-collapse');
  readonly inlinePanel = this.page.getByTestId('playground-dock-inline-panel');
  readonly inlineResizer = this.page.getByTestId('playground-dock-inline-resizer');
  readonly bottomPanel = this.page.getByTestId('playground-dock-bottom-panel');
  readonly bottomResizer = this.page.getByTestId('playground-dock-bottom-resizer');
  readonly modalPanel = this.page.getByTestId('playground-dock-modal-panel');
  readonly mobilePanel = this.page.getByTestId('playground-dock-mobile-panel');
  readonly divider = this.page.getByTestId('playground-divider');
  readonly unsupported = this.view.getByTestId('unsupported-request');
  readonly unsupportedTitle = this.view.getByTestId('unsupported-request-title');
  readonly unsupportedMessage = this.view.getByTestId('unsupported-request-empty');
  readonly unsupportedIcon = this.view.getByTestId('file-not-found-icon');
  readonly scriptFile = this.view.getByTestId('playground-script-file');
  readonly scriptFileTitle = this.view.getByTestId('playground-script-file-title');
  readonly exampleView = this.page.getByTestId('example-view');
  readonly exampleViewName = this.page.getByTestId('example-view-name');
  readonly exampleViewRequest = this.page.getByTestId('example-view-request');
  readonly exampleViewResponse = this.page.getByTestId('example-view-response');

  readonly exampleViewControls = this.exampleView.locator('input, textarea');

  exampleToggle(requestName: string): Locator {
    return this.treeItems.filter({ hasText: requestName }).getByTestId('sidebar-example-toggle');
  }

  exampleRow(exampleName: string): Locator {
    return this.sidebarPanel.getByTestId('sidebar-example').filter({ hasText: exampleName });
  }

  async open(dock: DockMode = 'bottom'): Promise<void> {
    await this.page.goto(`/#/?pg=1&dock=${dock}`);
    await this.runner.waitFor({ state: 'visible' });
  }

  sidebarItem(name: string): Locator {
    return this.treeItems.filter({ hasText: name }).first();
  }

  folderChevron(name: string): Locator {
    return this.sidebarItem(name).locator('.navlink-chevron');
  }

  sidebarItemLink(name: string): Locator {
    return this.sidebarItem(name).getByRole('button', { name, exact: true });
  }

  searchHighlight(name: string): Locator {
    return this.sidebarItem(name).getByTestId('search-highlight');
  }

  folderToggle(name: string): Locator {
    return this.sidebarItem(name).getByRole('button', { name: /Collapse folder|Expand folder/ });
  }

  sidebarMethodBadge(name: string): Locator {
    return this.sidebarTree.methodBadge(name);
  }

  async openSidebarItem(name: string): Promise<void> {
    await this.ensureSidebarOpen();
    await this.sidebarItem(name).click();
  }

  scriptTab(id: string): Locator {
    return this.page.getByTestId(`scripts-tabs-tab-${id}`);
  }

  folderSettingsTab(id: string): Locator {
    return this.page.getByTestId(`folder-settings-tabs-tab-${id}`);
  }

  async selectScriptTab(id: string): Promise<void> {
    await this.scriptTab(id).click();
  }

  async openTreeItem(names: string[]): Promise<void> {
    for (const name of names) {
      await this.openSidebarItem(name);
    }
  }

  dockButton(mode: DockMode): Locator {
    return this.page.getByTestId(`playground-dock-${mode}`);
  }

  panel(mode: DockMode): Locator {
    return this.page.getByTestId(`playground-dock-${mode}-panel`);
  }

  async openRequest(name: string): Promise<void> {
    await this.openSidebarItem(name);
    await this.view.waitFor({ state: 'visible' });
  }

  async ensureSidebarOpen(): Promise<void> {
    await this.runner.waitFor({ state: 'visible' });
    if (await this.sidebarPanel.isVisible()) return;
    await this.sidebarToggle.click();
    await this.sidebarPanel.waitFor({ state: 'visible' });
  }

  async openEnvironments(): Promise<void> {
    await this.envSwitcher.open();
    await this.envSwitcher.option('configure-actions').click();
  }

  async selectDock(mode: DockMode): Promise<void> {
    await this.dockButton(mode).click();
  }

  tab(id: string): Locator {
    return this.page.getByTestId(`tabs-tab-${id}`);
  }

  async selectTab(id: string): Promise<void> {
    const direct = this.tab(id);
    if ((await direct.count()) > 0 && (await direct.isVisible())) {
      try {
        await direct.click({ timeout: 1000 });
        return;
      } catch {
        // The responsive tab bar re-measures a frame after a switch and may have just moved this
        // tab into the overflow menu, detaching the button we resolved.
      }
    }
    await this.page.getByTestId('tabs-more').click();
    await this.page.getByTestId(`tabs-more-${id}`).click();
  }

  async close(): Promise<void> {
    await this.closeButton.click();
  }

  async toggleCollapse(): Promise<void> {
    await this.collapseButton.click();
  }

  async sidebarWidth(): Promise<number> {
    const box = await this.sidebarPanel.boundingBox();
    return box?.width ?? 0;
  }

  async grabSidebarResizer(): Promise<void> {
    await this.grabHandle(this.sidebarResizer);
  }

  async bottomPanelHeight(): Promise<number> {
    const box = await this.bottomPanel.boundingBox();
    return box?.height ?? 0;
  }

  async inlinePanelWidth(): Promise<number> {
    const box = await this.inlinePanel.boundingBox();
    return box?.width ?? 0;
  }

  async grabBottomResizer(): Promise<void> {
    await this.grabHandle(this.bottomResizer);
  }

  async dividerX(): Promise<number> {
    const box = await this.divider.boundingBox();
    return box?.x ?? 0;
  }

  async grabDivider(): Promise<void> {
    await this.grabHandle(this.divider);
  }

  async grabInlineResizer(): Promise<void> {
    await this.grabHandle(this.inlineResizer);
  }

  async storedItem(area: 'session' | 'local', key: string): Promise<string | null> {
    return this.page.evaluate(
      ([area, key]) => (area === 'local' ? localStorage : sessionStorage).getItem(key),
      [area, key] as [typeof area, string]
    );
  }
}
