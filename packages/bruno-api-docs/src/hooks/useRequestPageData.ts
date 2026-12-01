import { useMemo } from 'react';
import type { OpenCollection } from '@opencollection/types';
import type { Item } from '@opencollection/types/collection/item';
import type { Auth } from '@opencollection/types/common/auth';
import { useMarkdownRenderer } from '@usebruno/api-shared/hooks/useMarkdownRenderer';
import { useInheritance } from '@usebruno/api-shared/hooks/useInheritance';
import {
  getItemName,
  getRequestUrl,
  getRequestHeaders,
  getRequestParams,
  getRequestAuth,
  getItemDocs,
  getItemDescription,
  getItemTags,
  getInheritedTags,
  isWebSocketRequest,
  type SupportedRequestItem
} from '@usebruno/api-shared/utils/schemaHelpers';
import {
  getPreRequestVars,
  getPostResponseVars,
  buildScriptChain,
  getScriptFlow,
  headerRows
} from '@usebruno/api-shared/utils/request';
import { collectAssertions } from '@/utils/assertions';
import { collectTests, collectRawTestScripts } from '@usebruno/api-shared/utils/fileUtils';
import { resolvePathAndQueryParams } from '@usebruno/api-shared/utils/pathParams';
import { buildBreadcrumbSegments } from '@usebruno/api-shared/utils/common';
import { inheritedHeaderRows } from '@/components/PropertyTable/inheritedRows';
import type { BreadcrumbSegment } from '@usebruno/api-shared/ui/Breadcrumb/Breadcrumb';

export const useRequestPageData = (
  collection: OpenCollection | null | undefined,
  ancestry: Item[],
  item: SupportedRequestItem
) => {
  const md = useMarkdownRenderer();

  const name = getItemName(item) || 'Untitled Request';
  const tags = useMemo(() => getItemTags(item), [item]);
  const inheritedTags = useMemo(() => getInheritedTags(ancestry, tags), [ancestry, tags]);
  const url = getRequestUrl(item);
  const headers = getRequestHeaders(item);
  const params = getRequestParams(item);
  const hasParamsModel = !isWebSocketRequest(item);

  const { path: pathParams, query: queryParams } = useMemo(
    () => (hasParamsModel ? resolvePathAndQueryParams(params, url) : { path: [], query: [] }),
    [hasParamsModel, params, url]
  );

  const descHtml = useMemo(() => {
    const content = getItemDocs(item) || getItemDescription(item);
    return content ? md.render(content) : '';
  }, [item, md]);

  const ownAuth = getRequestAuth(item) as Auth | undefined;
  const {
    resolvedAuth,
    effectiveAuth,
    inheritedHeaders,
    inheritedPreVars,
    inheritedPostVars,
    effectiveHeaders
  } = useInheritance(collection, ancestry, item);
  const showAuth = ownAuth !== undefined;
  const authSource = ownAuth === 'inherit' ? resolvedAuth.source : undefined;

  const preVars = useMemo(() => getPreRequestVars(item), [item]);
  const postVars = useMemo(() => getPostResponseVars(item), [item]);

  const scriptChain = useMemo(() => buildScriptChain(collection, ancestry, item), [collection, ancestry, item]);
  const scriptFlow = useMemo(() => getScriptFlow(collection), [collection]);
  const assertions = useMemo(() => collectAssertions(item), [item]);
  const tests = useMemo(
    () => collectTests(collection, ancestry, item, scriptFlow),
    [collection, ancestry, item, scriptFlow]
  );
  const testScripts = useMemo(
    () => collectRawTestScripts(collection, ancestry, item, scriptFlow),
    [collection, ancestry, item, scriptFlow]
  );

  const segments = useMemo<BreadcrumbSegment[]>(
    () => buildBreadcrumbSegments(collection, ancestry),
    [collection, ancestry]
  );

  const headerTableRows = useMemo(
    () => [...headerRows(headers), ...inheritedHeaderRows(inheritedHeaders)],
    [headers, inheritedHeaders]
  );

  const hasHeaders = headers.length > 0;
  const hasInheritedHeaders = inheritedHeaders.length > 0;
  const hasParams = pathParams.length > 0 || queryParams.length > 0;
  const hasVars
    = preVars.length > 0 || postVars.length > 0 || inheritedPreVars.length > 0 || inheritedPostVars.length > 0;
  const hasExecutionContext = scriptChain.length > 0 || hasVars || assertions.length > 0 || tests.length > 0;

  return {
    name,
    tags,
    inheritedTags,
    url,
    descHtml,
    pathParams,
    queryParams,
    ownAuth,
    effectiveAuth,
    showAuth,
    authSource,
    preVars,
    postVars,
    inheritedHeaders,
    inheritedPreVars,
    inheritedPostVars,
    scriptChain,
    scriptFlow,
    assertions,
    tests,
    testScripts,
    segments,
    effectiveHeaders,
    headerTableRows,
    hasHeaders,
    hasInheritedHeaders,
    hasParams,
    hasExecutionContext
  };
};

export type RequestPageData = ReturnType<typeof useRequestPageData>;
