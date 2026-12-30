/**
 * Helper utilities for working with the new OpenCollection schema structure.
 *
 * The new schema groups request properties into:
 * - info: name, type, seq, description, tags
 * - http/graphql/grpc/websocket: protocol-specific details (method, url, headers, body, params, auth)
 * - runtime: variables, assertions, scripts, actions
 * - settings: timeout, followRedirects, etc.
 * - docs: documentation at root level
 *
 * Scripts are now an array of { type, code } instead of { preRequest, postResponse, tests, hooks }
 */

import type { OpenCollection } from '@opencollection/types';
import type { Item as OpenCollectionItem, Folder, ScriptFile } from '@opencollection/types/collection/item';
import type { HttpRequest, HttpRequestHeader, HttpRequestParam, HttpRequestExample, HttpRequestBody, HttpRequestBodyVariant } from '@opencollection/types/requests/http';
import type { GraphQLRequest } from '@opencollection/types/requests/graphql';
import type { GrpcRequest, GrpcRequestDetails, GrpcMetadata, GrpcMethodType } from '@opencollection/types/requests/grpc';
import type { WebSocketRequest, WebSocketMessageType } from '@opencollection/types/requests/websocket';
import type { Script, Scripts, ScriptType } from '@opencollection/types/common/scripts';
import type { Auth } from '@opencollection/types/common/auth';
import type { Variable } from '@opencollection/types/common/variables';
import type { Assertion } from '@opencollection/types/common/assertions';
import { PROTOCOL_BADGE_LABELS } from '../constants';

export type SupportedRequestItem = HttpRequest | GraphQLRequest | GrpcRequest | WebSocketRequest;

export type RequestItem = SupportedRequestItem;

/** A request body as stored on an item: a single body, a list of body variants, or none. */
export type RequestBody = HttpRequestBody | HttpRequestBodyVariant[] | undefined;

export type InternalHttpRequest = HttpRequest & {
  __brunoDisableParsingResponseJson?: boolean;
  __bruno__executionMode?: string;
  __brunoHeadersSetByScript?: string[];
  timeout?: number | 'inherit';
};

/**
 * Get the type of an item (from info block or root for backwards compatibility)
 */
export const getItemType = (item: OpenCollectionItem | null | undefined): string | undefined => {
  if (!item) return undefined;

  // New schema: type is in info block
  if ('info' in item && item.info?.type) {
    return item.info.type;
  }

  // Backwards compatibility: type at root level
  if ('type' in item) {
    return (item as { type?: string }).type;
  }

  return undefined;
};

/**
 * Get the name of an item (from info block or root for backwards compatibility)
 */
export const getItemName = (item: OpenCollectionItem | null | undefined): string | undefined => {
  if (!item) return undefined;

  // New schema: name is in info block
  if ('info' in item && (item as { info?: { name?: string } }).info?.name) {
    return (item as { info: { name: string } }).info.name;
  }

  // Backwards compatibility: name at root level
  if ('name' in item) {
    return (item as { name?: string }).name;
  }

  return undefined;
};

/**
 * Get the sequence number of an item, from the info block or the root level.
 */
export const getItemSeq = (item: OpenCollectionItem | null | undefined): number | undefined => {
  if (!item) return undefined;
  if ('info' in item && (item as { info?: { seq?: number } }).info?.seq !== undefined) {
    return (item as { info: { seq?: number } }).info.seq;
  }
  if ('seq' in item) {
    return (item as { seq?: number }).seq;
  }
  return undefined;
};

const normalizeTags = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const tag of raw) {
    if (typeof tag !== 'string') continue;
    const trimmed = tag.trim();
    if (trimmed) seen.add(trimmed);
  }
  return [...seen];
};

/**
 * Get the tags of an item (from info block or root for backwards compatibility).
 * Tags are protocol-agnostic: any request type, and folders, may carry them.
 */
export const getItemTags = (item: OpenCollectionItem | null | undefined): string[] => {
  if (!item) return [];
  const info = 'info' in item ? (item as { info?: { tags?: string[] } }).info : undefined;
  if (info && Array.isArray(info.tags)) return normalizeTags(info.tags);
  if ('tags' in item) return normalizeTags((item as { tags?: string[] }).tags);
  return [];
};

/** Tags carried by ancestor folders that the item does not carry itself. */
export const getInheritedTags = (ancestry: OpenCollectionItem[], ownTags: string[]): string[] => {
  const own = new Set(ownTags);
  const seen = new Set<string>();
  for (const ancestor of ancestry) {
    for (const tag of getItemTags(ancestor)) {
      if (!own.has(tag)) seen.add(tag);
    }
  }
  return [...seen];
};

/**
 * Check if an item is a folder
 */
export const isFolder = (item: OpenCollectionItem | null | undefined): item is Folder => {
  return getItemType(item) === 'folder';
};

/**
 * Check if an item is an HTTP request
 */
export const isHttpRequest = (item: OpenCollectionItem | null | undefined): item is HttpRequest => {
  return getItemType(item) === 'http';
};

/**
 * Check if an item is a standalone script file (`type: 'script'`).
 */
export const isScriptFile = (item: OpenCollectionItem | null | undefined): item is ScriptFile => {
  return getItemType(item) === 'script';
};

/**
 * Check if an item is a GraphQL request
 */
export const isGraphQLRequest = (item: OpenCollectionItem | null | undefined): item is GraphQLRequest => {
  return getItemType(item) === 'graphql';
};

/**
 * Check if an item is a gRPC request
 */
export const isGrpcRequest = (item: OpenCollectionItem | null | undefined): item is GrpcRequest => {
  return getItemType(item) === 'grpc';
};

/**
 * Check if an item is a WebSocket request
 */
export const isWebSocketRequest = (item: OpenCollectionItem | null | undefined): item is WebSocketRequest => {
  return getItemType(item) === 'websocket';
};

export const isPlaygroundUnsupported = (
  item: OpenCollectionItem | null | undefined
): item is GraphQLRequest | GrpcRequest | WebSocketRequest => {
  return isGraphQLRequest(item) || isGrpcRequest(item) || isWebSocketRequest(item);
};

/**
 * Get HTTP method from a request (from http block or root for backwards compatibility)
 */
export const getHttpMethod = (item: HttpRequest | null | undefined): string => {
  if (!item) return 'GET';

  // New schema: method in http block
  if (item.http?.method) {
    return item.http.method;
  }

  // Backwards compatibility: method at root level
  if ('method' in item && (item as { method?: string }).method) {
    return (item as { method: string }).method;
  }

  return 'GET';
};

/**
 * The badge label for a request item: its HTTP method (GET, POST, ...) or the
 * protocol short-label (GQL, GRPC, WS). Returns undefined for anything that
 * carries no badge (folders, scripts, built-in pages). Single source of truth
 * for every place that shows a request badge (sidebar tree, prev/next, etc.);
 * colour comes from getMethodColorVar keyed on the same label.
 */
export const getRequestBadgeLabel = (item: OpenCollectionItem | null | undefined): string | undefined => {
  const type = getItemType(item);
  if (type === 'http') return getHttpMethod(item as HttpRequest);
  return type ? PROTOCOL_BADGE_LABELS[type.toUpperCase()] : undefined;
};

/**
 * Get URL from a request (from http/graphql/grpc/websocket block or root)
 */
export const getRequestUrl = (item: RequestItem | null | undefined): string => {
  if (!item) return '';

  // New schema: url in protocol block
  if ('http' in item && item.http?.url) {
    return item.http.url;
  }
  if ('graphql' in item && (item as GraphQLRequest).graphql?.url) {
    return (item as GraphQLRequest).graphql!.url!;
  }
  if ('grpc' in item && (item as GrpcRequest).grpc?.url) {
    return (item as GrpcRequest).grpc!.url!;
  }
  if ('websocket' in item && (item as WebSocketRequest).websocket?.url) {
    return (item as WebSocketRequest).websocket!.url!;
  }

  // Backwards compatibility: url at root level
  if ('url' in item) {
    return (item as { url?: string }).url || '';
  }

  return '';
};

export interface GrpcMessageEntry {
  title: string;
  message: string;
}

const getGrpcDetails = (item: OpenCollectionItem | null | undefined): GrpcRequestDetails =>
  (item && 'grpc' in item ? (item as GrpcRequest).grpc : undefined) ?? {};

export const getGrpcMethod = (item: OpenCollectionItem | null | undefined): string =>
  getGrpcDetails(item).method ?? '';

export const getGrpcMethodType = (item: OpenCollectionItem | null | undefined): GrpcMethodType | undefined =>
  getGrpcDetails(item).methodType;

export const getGrpcMetadata = (item: OpenCollectionItem | null | undefined): GrpcMetadata[] =>
  getGrpcDetails(item).metadata ?? [];

export const getGrpcMessages = (item: OpenCollectionItem | null | undefined): GrpcMessageEntry[] => {
  const message = getGrpcDetails(item).message;

  if (typeof message === 'string') {
    return message.trim() ? [{ title: 'Message 1', message }] : [];
  }

  if (Array.isArray(message)) {
    return message
      .map((variant, index) => ({
        title: variant.title || `Message ${index + 1}`,
        message: variant.message ?? ''
      }))
      .filter((entry) => entry.message.trim().length > 0);
  }

  return [];
};

export interface WebSocketMessageEntry {
  title: string;
  type: WebSocketMessageType;
  data: string;
}

export const getWebSocketMessages = (item: OpenCollectionItem | null | undefined): WebSocketMessageEntry[] => {
  const payload = item && 'websocket' in item ? (item as WebSocketRequest).websocket?.message : undefined;
  if (!payload) return [];

  const variants = Array.isArray(payload) ? payload : [{ title: '', message: payload }];

  return variants.map((variant, index) => ({
    title: variant.title || `Message ${index + 1}`,
    type: variant.message?.type ?? 'text',
    data: variant.message?.data ?? ''
  }));
};

export const getGrpcProtoFilePath = (item: OpenCollectionItem | null | undefined): string | undefined =>
  getGrpcDetails(item).protoFilePath || undefined;

export const getGrpcProtoFileName = (item: OpenCollectionItem | null | undefined): string | undefined => {
  const protoFilePath = getGrpcDetails(item).protoFilePath;
  if (!protoFilePath) return undefined;
  const segments = protoFilePath.split(/[\\/]/).filter(Boolean);
  return segments[segments.length - 1];
};

/**
 * Get headers from an HTTP request (from http block or root)
 */
export const getHttpHeaders = (item: HttpRequest | null | undefined): HttpRequestHeader[] => {
  if (!item) return [];

  // New schema: headers in http block
  if (item.http?.headers) {
    return item.http.headers;
  }

  // Backwards compatibility: headers at root level
  if ('headers' in item && Array.isArray((item as { headers?: unknown }).headers)) {
    return (item as { headers: HttpRequestHeader[] }).headers;
  }

  return [];
};

/**
 * Get body from an HTTP request (from http block or root)
 */
export const getHttpBody = (item: HttpRequest | null | undefined): RequestBody => {
  if (!item) return undefined;

  // New schema: body in http block
  if (item.http?.body) {
    return item.http.body;
  }

  // Backwards compatibility: body at root level
  if ('body' in item) {
    return (item as { body?: RequestBody }).body;
  }

  return undefined;
};

/**
 * Get params from an HTTP request (from http block or root)
 */
export const getHttpParams = (item: HttpRequest | null | undefined): HttpRequestParam[] => {
  if (!item) return [];

  // New schema: params in http block
  if (item.http?.params) {
    return item.http.params;
  }

  // Backwards compatibility: params at root level
  if ('params' in item && Array.isArray((item as { params?: unknown }).params)) {
    return (item as { params: HttpRequestParam[] }).params;
  }

  return [];
};

// A request nests its auth inside its protocol-detail block. Reads (getRequestAuth)
// and writes (setItemAuth) share this list so the two can't drift.
export const REQUEST_PROTOCOL_KEYS = ['http', 'graphql', 'grpc', 'websocket'] as const;

/**
 * Copy of `item` with its auth replaced, written where getRequestAuth reads it: a request keeps
 * it in its protocol block (http/graphql/…); a Collection/Folder nests it under `request`
 * (created if absent).
 */
export const setItemAuth = <T extends object>(item: T, auth: Auth | undefined): T => {
  const blocks = item as Record<string, object | undefined>;
  const protocolKey = REQUEST_PROTOCOL_KEYS.find((key) => key in blocks);
  if (protocolKey) return { ...item, [protocolKey]: { ...blocks[protocolKey], auth } };
  return { ...item, request: { ...blocks.request, auth } };
};

export const getRequestAuth = (item: RequestItem | null | undefined): Auth | undefined => {
  if (!item) return undefined;

  // Current schema: auth is part of the protocol-detail block.
  const blocks = item as Record<string, { auth?: unknown } | undefined>;
  for (const key of REQUEST_PROTOCOL_KEYS) {
    if (blocks[key]?.auth !== undefined) {
      return blocks[key]?.auth as Auth;
    }
  }

  // Nested request shape (also Collection/Folder): auth under a `request` block.
  if ((item as { request?: { auth?: Auth } }).request?.auth != null) {
    return (item as { request: { auth: Auth } }).request.auth;
  }

  // Legacy: auth grouped under a runtime block.
  if ('runtime' in item && (item as { runtime?: { auth?: Auth } }).runtime?.auth) {
    return (item as { runtime: { auth: Auth } }).runtime.auth;
  }

  // Backwards compatibility: auth at root level.
  if ('auth' in item) {
    return (item as { auth?: Auth }).auth;
  }

  return undefined;
};

export const pickSelectedVariant = <T extends { selected?: boolean }>(variants: T[]): T | undefined =>
  variants.find((variant) => variant.selected) ?? variants[0];

interface ProtocolDetails {
  headers?: HttpRequestHeader[];
  params?: HttpRequestParam[];
}

const getProtocolDetails = (item: RequestItem | null | undefined): ProtocolDetails | undefined => {
  if (!item) return undefined;
  const blocks = item as Record<string, ProtocolDetails | undefined>;
  for (const key of REQUEST_PROTOCOL_KEYS) {
    if (blocks[key]) return blocks[key];
  }
  return undefined;
};

export const getRequestHeaders = (item: RequestItem | null | undefined): HttpRequestHeader[] => {
  const details = getProtocolDetails(item);
  if (details?.headers) return details.headers;
  const rootHeaders = (item as { headers?: HttpRequestHeader[] } | null | undefined)?.headers;
  return Array.isArray(rootHeaders) ? rootHeaders : [];
};

export const getRequestParams = (item: RequestItem | null | undefined): HttpRequestParam[] => {
  const details = getProtocolDetails(item);
  if (details?.params) return details.params;
  const rootParams = (item as { params?: HttpRequestParam[] } | null | undefined)?.params;
  return Array.isArray(rootParams) ? rootParams : [];
};

const getGraphqlBody = (item: RequestItem | null | undefined): { query?: string; variables?: string } => {
  const graphql = item && 'graphql' in item ? (item as GraphQLRequest).graphql : undefined;
  const body = graphql?.body;
  if (Array.isArray(body)) {
    return pickSelectedVariant(body)?.body ?? {};
  }
  return body ?? {};
};

export const getGraphqlQuery = (item: RequestItem | null | undefined): string => {
  const query = getGraphqlBody(item).query;
  return typeof query === 'string' ? query : '';
};

export const getGraphqlVariables = (item: RequestItem | null | undefined): string => {
  const variables = getGraphqlBody(item).variables;
  return typeof variables === 'string' ? variables : '';
};

export const getGraphqlMethod = (item: RequestItem | null | undefined): string => {
  const graphql = item && 'graphql' in item ? (item as GraphQLRequest).graphql : undefined;
  return graphql?.method || 'POST';
};

/**
 * Get variables from a request (from runtime block or root)
 */
export const getRequestVariables = (item: RequestItem | null | undefined): Variable[] => {
  if (!item) return [];

  // New schema: variables in runtime block
  if ('runtime' in item && (item as { runtime?: { variables?: Variable[] } }).runtime?.variables) {
    return (item as { runtime: { variables: Variable[] } }).runtime.variables;
  }

  // Backwards compatibility: variables at root level
  if ('variables' in item && Array.isArray((item as { variables?: unknown }).variables)) {
    return (item as { variables: Variable[] }).variables;
  }

  return [];
};

/**
 * Get assertions from a request (from runtime block or root)
 */
export const getRequestAssertions = (item: RequestItem | null | undefined): Assertion[] => {
  if (!item) return [];

  // New schema: assertions in runtime block
  if ('runtime' in item && (item as { runtime?: { assertions?: Assertion[] } }).runtime?.assertions) {
    return (item as { runtime: { assertions: Assertion[] } }).runtime.assertions;
  }

  // Backwards compatibility: assertions at root level
  if ('assertions' in item && Array.isArray((item as { assertions?: unknown }).assertions)) {
    return (item as { assertions: Assertion[] }).assertions;
  }

  return [];
};

/**
 * Get scripts from a request (from runtime block or root)
 * Returns the scripts in array format
 */
export const getRequestScripts = (item: RequestItem | null | undefined): Scripts => {
  if (!item) return [];

  // New schema: scripts in runtime block
  if ('runtime' in item && (item as { runtime?: { scripts?: unknown } }).runtime?.scripts) {
    const scripts = (item as { runtime: { scripts: Scripts | ScriptsObject } }).runtime.scripts;
    // If already an array, return as-is
    if (Array.isArray(scripts)) {
      return scripts;
    }
    // Convert old format to new array format
    return scriptsObjectToArray(scripts);
  }

  // Backwards compatibility: scripts at root level
  if ('scripts' in item) {
    const scripts = (item as { scripts?: Scripts | ScriptsObject }).scripts;
    if (Array.isArray(scripts)) {
      return scripts;
    }
    return scriptsObjectToArray(scripts);
  }

  return [];
};

/**
 * Convert old scripts object format to new array format
 */
export const scriptsObjectToArray = (
  scripts: ScriptsObject | Record<string, string | undefined> | null | undefined
): Script[] => {
  if (!scripts) return [];

  const result: Script[] = [];

  // Map old property names to new type names
  const typeMap: Record<string, ScriptType> = {
    preRequest: 'before-request',
    postResponse: 'after-response',
    tests: 'tests',
    hooks: 'hooks'
  };

  for (const [key, code] of Object.entries(scripts)) {
    if (code && typeof code === 'string') {
      const type = typeMap[key] || (key as ScriptType);
      result.push({ type, code });
    }
  }

  return result;
};

/**
 * Represents scripts in object format for UI compatibility
 */
export interface ScriptsObject {
  preRequest?: string;
  postResponse?: string;
  tests?: string;
  hooks?: string;
}

/**
 * Convert new scripts array format to old object format
 * Useful for components that still expect the old format
 */
export const scriptsArrayToObject = (scripts: Scripts | null | undefined): ScriptsObject => {
  if (!scripts || !Array.isArray(scripts)) {
    // If it's already an object, return as-is with type mapping
    if (scripts && typeof scripts === 'object') {
      return scripts as ScriptsObject;
    }
    return {};
  }

  const result: ScriptsObject = {};

  // Map new type names to old property names for UI compatibility
  const typeMap: Partial<Record<ScriptType, keyof ScriptsObject>> = {
    'before-request': 'preRequest',
    'after-response': 'postResponse',
    'tests': 'tests',
    'hooks': 'hooks'
  };

  for (const script of scripts) {
    if (script.type && script.code) {
      const key = typeMap[script.type] || script.type;
      result[key as keyof ScriptsObject] = script.code;
    }
  }

  return result;
};

/**
 * Get a specific script by type
 */
export const getScriptByType = (scripts: Scripts | null | undefined, type: ScriptType): string | undefined => {
  if (!scripts) return undefined;

  if (Array.isArray(scripts)) {
    const script = scripts.find((s) => s.type === type);
    return script?.code;
  }

  // Handle old object format
  const typeMap: Partial<Record<ScriptType, string>> = {
    'before-request': 'preRequest',
    'after-response': 'postResponse',
    'tests': 'tests',
    'hooks': 'hooks'
  };

  return typeMap[type] ? (scripts as Record<string, string | undefined>)[typeMap[type]] : undefined;
};

/**
 * Get pre-request script from scripts (handles both array and object format)
 */
export const getPreRequestScript = (
  scripts: Scripts | Record<string, string> | null | undefined
): string | undefined => {
  if (!scripts) return undefined;

  if (Array.isArray(scripts)) {
    return getScriptByType(scripts, 'before-request');
  }

  return scripts.preRequest;
};

/**
 * Get post-response script from scripts (handles both array and object format)
 */
export const getPostResponseScript = (
  scripts: Scripts | Record<string, string> | null | undefined
): string | undefined => {
  if (!scripts) return undefined;

  if (Array.isArray(scripts)) {
    return getScriptByType(scripts, 'after-response');
  }

  return scripts.postResponse;
};

/**
 * Get tests script from scripts (handles both array and object format)
 */
export const getTestsScript = (
  scripts: Scripts | Record<string, string> | null | undefined
): string | undefined => {
  if (!scripts) return undefined;

  if (Array.isArray(scripts)) {
    return getScriptByType(scripts, 'tests');
  }

  return scripts.tests;
};

export const countEnabled = (
  items: ReadonlyArray<{ enabled?: boolean; disabled?: boolean }> | undefined
): number | undefined => (items ?? []).filter((item) => item.enabled ?? !item.disabled).length || undefined;

/**
 * Get docs from an item (at root level in new schema)
 * Handles both string format and object format { content, type }
 */
export const getItemDocs = (item: OpenCollectionItem | OpenCollection | null | undefined): string | undefined => {
  if (!item) return undefined;

  if ('docs' in item) {
    const docs = (item as { docs?: string | { content?: string } }).docs;

    // Handle object format: { content: string, type: string }
    if (docs && typeof docs === 'object' && 'content' in docs) {
      return docs.content;
    }

    // Handle string format
    if (typeof docs === 'string') {
      return docs;
    }
  }

  return undefined;
};

/**
 * Get the short description from an item's info block.
 * Handles both string format and object format { content, type }.
 */
export const getItemDescription = (item: OpenCollectionItem | null | undefined): string => {
  const description = (item as { info?: { description?: unknown } } | null | undefined)?.info?.description;
  if (typeof description === 'string') return description;
  if (description && typeof description === 'object' && 'content' in description) {
    return (description as { content?: string }).content || '';
  }
  return '';
};

/**
 * Get settings from a request (from settings block or root)
 */
export const getRequestSettings = (item: RequestItem | null | undefined): Record<string, unknown> => {
  if (!item) return {};

  // New schema: settings block
  if ('settings' in item && item.settings) {
    return item.settings as Record<string, unknown>;
  }

  // Backwards compatibility: pick settings fields from root
  const settings: Record<string, unknown> = {};
  const settingsFields = ['timeout', 'followRedirects', 'forwardAuthorizationHeader', 'maxRedirects', 'encodeUrl'];

  for (const field of settingsFields) {
    if (field in item && (item as Record<string, unknown>)[field] !== undefined) {
      settings[field] = (item as Record<string, unknown>)[field];
    }
  }

  return settings;
};

/**
 * Get examples from an HTTP request
 */
export const getRequestExamples = (item: HttpRequest | null | undefined): HttpRequestExample[] => {
  if (!item?.examples) return [];
  return item.examples;
};
