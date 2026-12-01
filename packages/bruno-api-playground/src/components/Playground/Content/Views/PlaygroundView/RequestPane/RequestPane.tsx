import React from 'react';
import type { HttpRequest, HttpRequestParam } from '@opencollection/types/requests/http';
import type { Assertion } from '@opencollection/types/common/assertions';
import Tabs from '@usebruno/api-shared/ui/Tabs/Tabs';
import { useSessionStorage } from '@usebruno/api-shared/hooks';
import type { KeyValueRow } from '../../../../../KeyValueTable/KeyValueTable';
import { rowToVariable } from '@usebruno/api-shared/utils/variableDataType';
import HeadersTab from '../../Common/HeadersTab/HeadersTab';
import ParamsTab from '../../Common/ParamsTab/ParamsTab';
import BodyTab from '../../Common/BodyTab/BodyTab';
import BodyModeSelector from '../../Common/BodyModeSelector/BodyModeSelector';
import AuthTab from '../../Common/AuthTab/AuthTab';
import AuthModeSelect, { authForMode } from '../../Common/AuthModeSelect/AuthModeSelect';
import ScriptsTab from '../../Common/ScriptsTab/ScriptsTab';
import TestsTab from '../../Common/TestsTab/TestsTab';
import AssertsTab from '../../Common/AssertsTab/AssertsTab';
import VariablesTab from '../../Common/VariablesTab/VariablesTab';
import OverviewTab from '../../Common/OverviewTab/OverviewTab';
import { StyledWrapper } from './StyledWrapper';
import {
  countEnabled,
  getHttpParams,
  getHttpHeaders,
  getHttpBody,
  getRequestAuth,
  getRequestVariables,
  getRequestAssertions,
  getRequestScripts,
  scriptsArrayToObject,
  scriptsObjectToArray,
  getRequestUrl,
  getItemDocs,
  setItemAuth
} from '@usebruno/api-shared/utils/schemaHelpers';
import { setUrlQueryParams } from '@usebruno/api-shared/utils/pathParams';
import {
  actionsToPostResponseVars,
  postResponseVarsToActions,
  type InheritedAuth,
  type InheritedHeaderRow,
  type InheritedSourceTab
} from '@usebruno/api-shared/utils/request';
import { keyValueRowToEntry } from '../../../../../../utils/keyValueRow';
import { getItemUuid } from '@usebruno/api-shared/utils/itemUtils';

interface RequestPaneProps {
  item: HttpRequest;
  onItemChange: (item: HttpRequest) => void;
  inheritedAuth?: InheritedAuth | null;
  inheritedHeaders?: InheritedHeaderRow[];
  onNavigateToSource?: (uuid: string, tab: InheritedSourceTab) => void;
}

const RequestPane: React.FC<RequestPaneProps> = ({
  item,
  onItemChange,
  inheritedAuth,
  inheritedHeaders,
  onNavigateToSource
}) => {
  const [activeTab, setActiveTab] = useSessionStorage('oc-docs:playgroundRequestTab', 'overview');

  const handleParamsChange = (params: KeyValueRow[]) => {
    const updatedParams = params.map((p) => ({ ...keyValueRowToEntry(p), type: p.type as HttpRequestParam['type'] }));
    const url = setUrlQueryParams(getRequestUrl(item), updatedParams);
    onItemChange({
      ...item,
      http: {
        ...item.http,
        params: updatedParams,
        url
      }
    });
  };

  const handleHeadersChange = (headers: KeyValueRow[]) => {
    const updatedHeaders = headers.map(keyValueRowToEntry);
    onItemChange({
      ...item,
      http: {
        ...item.http,
        headers: updatedHeaders
      }
    });
  };

  const handleScriptChange = (scriptType: 'preRequest' | 'postResponse' | 'tests', value: string) => {
    const scriptsObj = scriptsArrayToObject(getRequestScripts(item));
    const updatedScriptsObj = { ...scriptsObj, [scriptType]: value };
    onItemChange({
      ...item,
      runtime: {
        ...item.runtime,
        scripts: scriptsObjectToArray(updatedScriptsObj)
      }
    });
  };

  const handleAssertionsChange = (assertions: Assertion[]) => {
    onItemChange({
      ...item,
      runtime: {
        ...item.runtime,
        assertions
      }
    });
  };

  const handleRequestVariablesChange = (variables: KeyValueRow[]) => {
    onItemChange({
      ...item,
      runtime: {
        ...item.runtime,
        variables: variables.map(rowToVariable)
      }
    });
  };

  const handlePostResponseVarsChange = (rows: KeyValueRow[]) => {
    onItemChange({
      ...item,
      runtime: { ...item.runtime, actions: postResponseVarsToActions(rows, item.runtime?.actions) }
    });
  };

  // Get values using helper functions
  const params = getHttpParams(item);
  const headers = getHttpHeaders(item);
  const body = getHttpBody(item);
  const auth = getRequestAuth(item);
  const variables = getRequestVariables(item);
  const postResponseVars = actionsToPostResponseVars(item.runtime?.actions);
  const assertions = getRequestAssertions(item);
  const scriptsObj = scriptsArrayToObject(getRequestScripts(item));

  const renderParams = () => (
    <ParamsTab
      key={getItemUuid(item)}
      params={params}
      onParamsChange={handleParamsChange}
    />
  );

  const renderVariables = () => (
    <VariablesTab
      variables={variables}
      onVariablesChange={handleRequestVariablesChange}
      postResponseVars={postResponseVars}
      onPostResponseVarsChange={handlePostResponseVarsChange}
      description="These variables will be available to this request."
    />
  );

  const renderHeaders = () => (
    <HeadersTab
      key={getItemUuid(item)}
      headers={headers}
      onHeadersChange={handleHeadersChange}
      description="Headers sent with this request."
      inheritedHeaders={inheritedHeaders}
      onNavigateToSource={onNavigateToSource}
    />
  );

  const renderBody = () => (
    <BodyTab
      body={body}
      onItemChange={onItemChange}
      item={item}
      fillHeight
    />
  );

  const renderAuth = () => (
    <AuthTab
      auth={auth}
      onItemChange={onItemChange}
      item={item}
      description="Configures authentication for this request."
      showInherit={true}
      showFullAuth={true}
      showModeSelect={false}
      inheritedAuth={inheritedAuth}
      onNavigateToSource={onNavigateToSource}
    />
  );

  const renderScripts = () => (
    <ScriptsTab
      scripts={scriptsObj}
      onScriptChange={handleScriptChange}
      showTests={false}
      description="Pre and post-request scripts that run before and after this request is sent."
      fillHeight
    />
  );

  const renderAssertions = () => (
    <AssertsTab
      assertions={assertions}
      onAssertionsChange={handleAssertionsChange}
      title=""
    />
  );

  const renderTests = () => (
    <TestsTab
      scripts={scriptsObj}
      onScriptChange={handleScriptChange}
      fillHeight
    />
  );

  // Calculate content indicators
  const hasBody = body && (
    (body as { data?: unknown }).data
    || (Array.isArray(body) && body.length > 0)
  );
  const hasScripts = scriptsObj && (
    scriptsObj.preRequest
    || scriptsObj.postResponse
  );
  const hasTests = scriptsObj?.tests;

  const tabs = [
    {
      id: 'overview',
      label: 'Overview',
      content: (
        <OverviewTab
          docs={getItemDocs(item)}
          emptyStateSubheading="This request has no docs. Add one in Bruno to introduce your API to readers: what it does, who it's for, and how to authenticate."
          displayEmptyStateBox={false}
        />
      )
    },
    {
      id: 'params',
      label: 'Params',
      contentIndicator: countEnabled(params),
      content: renderParams()
    },
    {
      id: 'variables',
      label: 'Variables',
      contentIndicator: countEnabled([...variables, ...postResponseVars]),
      content: renderVariables()
    },
    {
      id: 'headers',
      label: 'Headers',
      contentIndicator: countEnabled(headers),
      content: renderHeaders()
    },
    {
      id: 'body',
      label: 'Body',
      contentIndicator: hasBody ? '•' : undefined,
      rightElement: <BodyModeSelector body={body} onItemChange={onItemChange} item={item} />,
      content: renderBody()
    },
    {
      id: 'auth',
      label: 'Auth',
      contentIndicator: auth ? '•' : undefined,
      rightElement: (
        <AuthModeSelect
          testId="request-auth-mode-select"
          auth={auth}
          showInherit
          onChange={(mode) => onItemChange(setItemAuth(item, authForMode(mode)))}
        />
      ),
      content: renderAuth()
    },
    {
      id: 'scripts',
      label: 'Scripts',
      contentIndicator: hasScripts ? '•' : undefined,
      content: renderScripts()
    },
    {
      id: 'assertions',
      label: 'Assertions',
      contentIndicator: countEnabled(assertions),
      content: renderAssertions()
    },
    {
      id: 'tests',
      label: 'Tests',
      contentIndicator: hasTests ? '•' : undefined,
      content: renderTests()
    }
  ];

  return (
    <StyledWrapper>
      <Tabs
        variant="responsive"
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </StyledWrapper>
  );
};

export default RequestPane;
