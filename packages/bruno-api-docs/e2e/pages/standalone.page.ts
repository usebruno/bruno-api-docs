import type { Locator } from '@playwright/test';
import { BasePage } from './base.page';
import { appConfig } from '../config/app.config';
import type { ApiDocsInstance, ApiDocsOptions } from '../../standalone';
import { OverviewPage } from './overview.page';
import { RequestPage } from './request.page';
import { PageHeaderComponent } from '../components/layout/page-header.component';
import { EnvSwitcherComponent } from '../components/layout/env-switcher.component';
import { ThemeToggleComponent } from '../components/layout/theme-toggle.component';
import { SidebarComponent } from '../components/sidebar.component';
import { PlaygroundComponent } from '../components/playground.component';
import { ResponsePaneComponent } from '../components/playground/response-pane.component';

type StandaloneTarget = 'first' | 'second';

type MountOptions = Record<string, unknown> & { content: unknown };

type StandaloneWindow = Window & { instances: Partial<Record<StandaloneTarget, ApiDocsInstance>> };

/**
 * A static host page that loads the built `dist-standalone/api-docs.js` and mounts it
 * with `Bruno.apiDocs`, the way an embedding site does. Two empty targets are on the page.
 */
export class StandalonePage extends BasePage {
  readonly root = this.target('first');

  target(id: StandaloneTarget): Locator {
    return this.page.getByTestId(`standalone-${id}`);
  }

  instance(id: StandaloneTarget) {
    const scope = this.target(id);
    return {
      header: new PageHeaderComponent(this.page, scope),
      envSwitcher: new EnvSwitcherComponent(this.page, 'env-switcher', scope),
      themeToggle: new ThemeToggleComponent(this.page, scope),
      sidebar: new SidebarComponent(this.page, scope),
      overviewPage: new OverviewPage(this.page, scope),
      requestPage: new RequestPage(this.page, scope),
      playground: new PlaygroundComponent(this.page, scope),
      responsePane: new ResponsePaneComponent(this.page, scope)
    };
  }

  url(hash = ''): string {
    return `${appConfig.standaloneURL}/index.html${hash}`;
  }

  // These specs were written for the bottom dock; the app default is the modal, which portals outside the instance.
  private async preferBottomDock(): Promise<void> {
    await this.page.addInitScript(() => sessionStorage.setItem('oc-docs:playgroundDock', 'bottom'));
  }

  async goto(hash = ''): Promise<void> {
    await this.preferBottomDock();
    await this.navigate(this.url(hash));
  }

  async gotoUnderCsp(policy: string, hash = ''): Promise<void> {
    const url = `${appConfig.standaloneURL}/csp-nonce.html`;
    await this.page.route(url, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': policy } });
    });
    await this.preferBottomDock();
    await this.navigate(`${url}${hash}`);
  }

  async mount(id: StandaloneTarget, options: MountOptions): Promise<void> {
    await this.page.evaluate(({ id, options }) => {
      const w = window as unknown as StandaloneWindow;
      w.instances ??= {};
      w.instances[id] = w.Bruno.apiDocs(document.getElementById(id)!, options as unknown as ApiDocsOptions);
    }, { id, options });
  }

  async mountFile(id: StandaloneTarget, text: string, name: string): Promise<void> {
    await this.page.evaluate(({ id, text, name }) => {
      const w = window as unknown as StandaloneWindow;
      w.instances ??= {};
      w.instances[id] = w.Bruno.apiDocs(document.getElementById(id)!, { content: new File([text], name) });
    }, { id, text, name });
  }

  async updateCollection(id: StandaloneTarget, content: unknown): Promise<void> {
    await this.page.evaluate(({ id, content }) => {
      (window as unknown as StandaloneWindow).instances[id]!.updateCollection(content as ApiDocsOptions['content']);
    }, { id, content });
  }

  async updateOptions(id: StandaloneTarget, options: Record<string, unknown>): Promise<void> {
    await this.page.evaluate(({ id, options }) => {
      (window as unknown as StandaloneWindow).instances[id]!.updateOptions(options as Partial<ApiDocsOptions>);
    }, { id, options });
  }

  async destroy(id: StandaloneTarget): Promise<void> {
    await this.page.evaluate((id) => {
      (window as unknown as StandaloneWindow).instances[id]!.destroy();
    }, id);
  }
}
