import React, { useMemo } from 'react';
import type { OpenCollection } from '@opencollection/types';
import type { Item } from '@opencollection/types/collection/item';
import type { GrpcRequest as GrpcRequestItem } from '@opencollection/types/requests/grpc';
import type { Auth } from '@opencollection/types/common/auth';
import {
  getItemName,
  getRequestUrl,
  getItemDocs,
  getRequestAuth,
  getGrpcMethod,
  getGrpcMethodType,
  getGrpcMetadata,
  getGrpcMessages,
  getGrpcProtoFileName,
  getGrpcProtoFilePath,
  getItemTags,
  getInheritedTags,
  countEnabled
} from '@usebruno/api-shared/utils/schemaHelpers';
import {
  resolveInheritedAuth,
  getPreRequestVars,
  getPostResponseVars,
  buildScriptChain,
  getScriptFlow,
  inheritedCountLabel,
  humanizeAuthMode
} from '@usebruno/api-shared/utils/request';
import { collectAssertions } from '@/utils/assertions';
import { collectTests, collectRawTestScripts } from '@usebruno/api-shared/utils/fileUtils';
import { ExecutionContext } from '@/components/ExecutionContext/ExecutionContext';
import { generateGrpcurlCommand, generateGrpcJavaScriptCode, grpcMethodPath } from '@/utils/grpcSnippets';
import { SnippetTabs, type Snippet } from '@usebruno/api-shared/components/SnippetTabs/SnippetTabs';
import { Tags } from '@/components/Tags/Tags';
import { useMarkdownRenderer, useResolvedVariables } from '@usebruno/api-shared/hooks';
import { singleReferenceName } from '@usebruno/api-shared/utils/variableResolution';
import { buildBreadcrumbSegments } from '@usebruno/api-shared/utils/common';
import { AUTH_MODE_LABELS, GRPC_AUTH_TYPES, GRPC_METHOD_TYPE_LABELS } from '@usebruno/api-shared/constants';
import { Section } from '@/components/Section/Section';
import { ContentTypeBadge } from '@usebruno/api-shared/components/ContentTypeBadge/ContentTypeBadge';
import { InheritedAuthBadge } from '@/components/InheritedAuthBadge/InheritedAuthBadge';
import { AuthDetails } from '@/components/AuthDetails/AuthDetails';
import { GrpcMethodTypeIcon } from './GrpcMethodTypeIcon/GrpcMethodTypeIcon';
import { GrpcMessages } from './GrpcMessages/GrpcMessages';
import { GrpcMetadataTable } from './GrpcMetadataTable/GrpcMetadataTable';
import { PageWrapper } from '@/components/PageWrapper/PageWrapper';
import { Heading } from '@usebruno/api-shared/components/Heading/Heading';
import { ViewMore } from '@usebruno/api-shared/components/ViewMore/ViewMore';
import { Breadcrumb, type BreadcrumbSegment } from '@usebruno/api-shared/ui/Breadcrumb/Breadcrumb';
import { EmptyState } from '@usebruno/api-shared/ui/EmptyState/EmptyState';
import { RequestUrlBar } from '@usebruno/api-shared/components/Request/RequestUrlBar/RequestUrlBar';
import { StyledWrapper } from './StyledWrapper';
import { FileIcon, RefreshIcon } from '@usebruno/api-shared/assets/icons';
import { MarkdownContent } from '@usebruno/api-shared/components/MarkdownContent/MarkdownContent';

const NO_ANCESTRY: Item[] = [];

const NAV_GROUP = { configuration: 'Configuration' } as const;
const NAV_LEVEL = { section: 1, configItem: 2 } as const;

interface GrpcRequestProps {
  item: GrpcRequestItem;
  collection?: OpenCollection | null;
  ancestry?: Item[];
  onBreadcrumbClick?: (uuid: string) => void;
  testId?: string;
}

export const GrpcRequest: React.FC<GrpcRequestProps> = ({
  item,
  ancestry = NO_ANCESTRY,
  collection,
  onBreadcrumbClick,
  testId = 'grpc-request-page'
}) => {
  const name = getItemName(item) || 'Untitled Request';
  const tags = useMemo(() => getItemTags(item), [item]);
  const inheritedTags = useMemo(() => getInheritedTags(ancestry, tags), [ancestry, tags]);
  const url = getRequestUrl(item);

  const method = getGrpcMethod(item);
  const methodType = getGrpcMethodType(item);
  const protoFileName = getGrpcProtoFileName(item);
  const protoFilePath = getGrpcProtoFilePath(item);
  const methodTypeLabel
    = methodType && Object.prototype.hasOwnProperty.call(GRPC_METHOD_TYPE_LABELS, methodType)
      ? GRPC_METHOD_TYPE_LABELS[methodType]
      : undefined;
  const messages = useMemo(() => getGrpcMessages(item), [item]);
  const metadata = useMemo(() => getGrpcMetadata(item), [item]);
  const enabledMetadataCount = countEnabled(metadata);

  const ownAuth = getRequestAuth(item) as Auth | undefined;
  const resolvedAuth = useMemo(() => resolveInheritedAuth(collection, ancestry, item), [collection, ancestry, item]);
  const unsupportedAuth
    = ownAuth === 'inherit' && typeof resolvedAuth.auth === 'object' && !GRPC_AUTH_TYPES.includes(resolvedAuth.auth.type)
      ? resolvedAuth.auth
      : undefined;
  const effectiveAuth = ownAuth === 'inherit' ? (unsupportedAuth ? undefined : resolvedAuth.auth) : ownAuth;
  const authEmptyMessage = unsupportedAuth
    ? `${humanizeAuthMode(unsupportedAuth, AUTH_MODE_LABELS)} is not supported by gRPC. Using no auth instead.`
    : 'No auth';
  const showAuth = ownAuth !== undefined;
  const authBadge
    = ownAuth === 'inherit' && resolvedAuth.source ? (
      <InheritedAuthBadge
        source={resolvedAuth.source}
        onNavigate={onBreadcrumbClick}
        testId="grpc-request-auth-inherited"
      />
    ) : undefined;

  const hasLeftColumn
    = Boolean(protoFileName) || Boolean(method) || messages.length > 0 || metadata.length > 0 || showAuth;

  const { lookup } = useResolvedVariables();

  const resolvedUrl = useMemo(() => {
    const variableName = singleReferenceName(url);
    if (!variableName) return undefined;
    const entry = lookup(variableName);
    return entry.secret ? undefined : entry.value || undefined;
  }, [url, lookup]);

  const snippets = useMemo<Snippet[]>(() => {
    if (!method) return [];
    const input = { url, resolvedUrl, method, methodType, protoFilePath, metadata, messages, auth: effectiveAuth };
    const built: Snippet[] = [
      { id: 'grpcurl', label: 'grpcURL', language: 'bash', code: generateGrpcurlCommand(input) }
    ];

    const javaScript = generateGrpcJavaScriptCode(input);
    if (javaScript) {
      built.push({ id: 'javascript', label: 'JavaScript', language: 'javascript', code: javaScript });
    }

    return built;
  }, [url, resolvedUrl, method, methodType, protoFilePath, metadata, messages, effectiveAuth]);

  const hasRightColumn = snippets.length > 0 || tags.length > 0 || inheritedTags.length > 0;

  const configEmptyState = (
    <EmptyState
      className="grpc-request-empty"
      testId="grpc-request-config-empty"
      icon={<FileIcon />}
      heading="No request configuration"
      subheading="This request has no method, messages, metadata, or authentication configured."
    />
  );

  const md = useMarkdownRenderer();

  const descHtml = useMemo(() => {
    const docs = getItemDocs(item);
    return docs ? md.render(docs) : '';
  }, [item, md]);

  const segments = useMemo<BreadcrumbSegment[]>(
    () => buildBreadcrumbSegments(collection, ancestry),
    [collection, ancestry]
  );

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

  const hasExecutionContext
    = scriptChain.length > 0 || preVars.length > 0 || postVars.length > 0 || assertions.length > 0 || tests.length > 0;

  return (
    <PageWrapper>
      <StyledWrapper className="grpc-request" data-testid={testId}>
        <Breadcrumb
          segments={segments}
          current={name}
          onSegmentClick={onBreadcrumbClick}
          testId="grpc-request-breadcrumb"
        />

        <Heading size="md" className="grpc-request-title" testId="grpc-request-title">{name}</Heading>

        <div className="grpc-request-url-sticky" data-testid="grpc-request-url-sticky">
          <RequestUrlBar method="gRPC" capitalizeMethod={false} url={url} />
        </div>

        {descHtml && (
          <ViewMore className="grpc-request-description" testId="grpc-request-description">
            <MarkdownContent
              className="markdown-documentation"
              navHeadings
              navLevel={NAV_LEVEL.section}
              html={descHtml}
            />
          </ViewMore>
        )}

        {hasLeftColumn || hasRightColumn ? (
          <div className="grpc-request-columns">
            <div className="grpc-request-col-left">
              {!hasLeftColumn && configEmptyState}
              {protoFileName && (
                <Section
                  label="Proto file"
                  testId="grpc-request-section-proto-file"
                  navGroup={NAV_GROUP.configuration}
                  navLevel={NAV_LEVEL.configItem}
                >
                  <div className="grpc-field" data-testid="grpc-request-proto-file">
                    <span className="grpc-field-icon">
                      <FileIcon />
                    </span>
                    <span className="grpc-field-text">{protoFileName}</span>
                  </div>
                </Section>
              )}

              {method && (
                <Section
                  label="RPC method"
                  testId="grpc-request-section-method"
                  navGroup={NAV_GROUP.configuration}
                  navLevel={NAV_LEVEL.configItem}
                >
                  <div className="grpc-field" data-testid="grpc-request-method">
                    <GrpcMethodTypeIcon methodType={methodType} className="grpc-field-icon" />
                    <span className="grpc-field-text">{grpcMethodPath(method)}</span>
                    {methodTypeLabel && (
                      <span className="grpc-field-meta" data-testid="grpc-request-method-type">
                        {methodTypeLabel}
                      </span>
                    )}
                  </div>
                </Section>
              )}

              {messages.length > 0 && (
                <Section
                  label="Messages"
                  testId="grpc-request-section-messages"
                  navGroup={NAV_GROUP.configuration}
                  navLevel={NAV_LEVEL.configItem}
                  badge={
                    <ContentTypeBadge label={`${messages.length} ${messages.length === 1 ? 'message' : 'messages'}`} />
                  }
                >
                  <GrpcMessages messages={messages} />
                </Section>
              )}

              {metadata.length > 0 && (
                <Section
                  label="Metadata"
                  testId="grpc-request-section-metadata"
                  navGroup={NAV_GROUP.configuration}
                  navLevel={NAV_LEVEL.configItem}
                  badge={
                    enabledMetadataCount ? (
                      <ContentTypeBadge
                        label={`${enabledMetadataCount} ${enabledMetadataCount === 1 ? 'field' : 'fields'}`}
                      />
                    ) : null
                  }
                >
                  <GrpcMetadataTable metadata={metadata} testId="grpc-request-metadata" />
                </Section>
              )}

              {showAuth && (
                <Section
                  label="Auth"
                  testId="grpc-request-section-auth"
                  navGroup={NAV_GROUP.configuration}
                  navLevel={NAV_LEVEL.configItem}
                  badge={authBadge}
                >
                  <AuthDetails
                    auth={effectiveAuth}
                    authModeLabels={AUTH_MODE_LABELS}
                    emptyMessage={authEmptyMessage}
                    testId="grpc-request-auth"
                  />
                </Section>
              )}
            </div>

            {hasRightColumn && (
              <div className="grpc-request-col-right">
                {snippets.length > 0 && (
                  <Section label="Code snippet" testId="grpc-request-section-code-snippet" hideFromNav>
                    <SnippetTabs snippets={snippets} testId="grpc-request-code-snippet" />
                  </Section>
                )}
                {(tags.length > 0 || inheritedTags.length > 0) && (
                  <Section
                    label="Tags"
                    testId="grpc-request-section-tags"
                    hideFromNav
                    badge={
                      inheritedTags.length > 0 ? (
                        <ContentTypeBadge label={inheritedCountLabel(inheritedTags.length, 'tag')} />
                      ) : undefined
                    }
                  >
                    <Tags tags={tags} inheritedTags={inheritedTags} testId="grpc-request-tags" />
                  </Section>
                )}
              </div>
            )}
          </div>
        ) : (
          configEmptyState
        )}

        <Section
          label="Execution Context"
          testId="grpc-request-section-execution-context"
          className="grpc-request-fullwidth"
          collapsible={hasExecutionContext}
          storageKey="grpc-request-execution-context"
        >
          {hasExecutionContext ? (
            <ExecutionContext
              scriptChain={scriptChain}
              preVars={preVars}
              postVars={postVars}
              assertions={assertions}
              tests={tests}
              testScripts={testScripts}
              flow={scriptFlow}
              requestLabel="GRPC"
              onNavigate={onBreadcrumbClick}
            />
          ) : (
            <EmptyState
              testId="grpc-request-execution-context-empty"
              icon={<RefreshIcon />}
              heading="No execution context"
              subheading="This request has no scripts, variables, asserts, or tests configured."
            />
          )}
        </Section>
      </StyledWrapper>
    </PageWrapper>
  );
};

export default GrpcRequest;
