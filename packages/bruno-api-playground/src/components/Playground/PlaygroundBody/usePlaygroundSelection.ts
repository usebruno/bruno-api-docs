import { useEffect, useMemo, useState, type MutableRefObject } from 'react';
import type { OpenCollection } from '@opencollection/types';
import type { HttpRequest } from '@opencollection/types/requests/http';
import { useObservable } from '@usebruno/api-shared/observable/observable';
import { selectedUuid, usePlayground, type PlaygroundSelection } from '../../../state/playground';
import type { ExampleHighlight } from '@usebruno/api-shared/components/Docs/Sidebar/SidebarTree/SidebarTree';
import { useNavModel } from '@usebruno/api-shared/document/document';
import { usePlaygroundUrlState } from '@usebruno/api-shared/hooks';
import { findItemByUuid } from '@usebruno/api-shared/utils/itemUtils';
import { isFolder } from '@usebruno/api-shared/utils/schemaHelpers';
import { COLLECTION_ROOT_CRUMB } from '@usebruno/api-shared/utils/common';
import type { InheritedSourceTab } from '@usebruno/api-shared/utils/request';
import { exampleIndexForSlug, exampleSlugForIndex } from '@usebruno/api-shared/routing/slug';
import { resolvePlaygroundTarget, PLAYGROUND_COLLECTION_SLUG } from './resolvePlaygroundTarget';

export type ViewMode = 'playground' | 'environments' | 'folder-settings' | 'collection-settings' | 'example';

const applyKey = (requestSlug: string | null, exampleSlug: string | null): string =>
  exampleSlug ? `${requestSlug} ${exampleSlug}` : requestSlug ?? '';

interface Options {
  requestSlug: string | null;
  exampleSlug: string | null;
  collection: OpenCollection | null;
  appliedSlugRef: MutableRefObject<string | null>;
  onSelected: () => void;
}

export const usePlaygroundSelection = ({
  requestSlug,
  exampleSlug,
  collection,
  appliedSlugRef,
  onSelected
}: Options) => {
  const model = useNavModel();
  const { setRequestSlug, setRequestExample } = usePlaygroundUrlState();
  const { selection: selectionState, folders } = usePlayground();
  const selection = useObservable(selectionState);
  const selectedItemId = selectedUuid(selection);
  const selectedExampleIndex = typeof selection === 'object' && selection ? selection.exampleIndex : null;
  const uuidToSlug = model.slugByUuid;
  const [sourceTab, setSourceTab] = useState<InheritedSourceTab>();

  const selectedItem = useMemo(
    () => findItemByUuid(collection?.items, selectedItemId),
    [collection, selectedItemId]
  );

  const viewMode: ViewMode = typeof selection === 'string'
    ? selection
    : selectedExampleIndex != null
      ? 'example'
      : selectedItem && isFolder(selectedItem) ? 'folder-settings' : 'playground';

  const activeSlug = viewMode !== 'example' && selectedItemId ? uuidToSlug.get(selectedItemId) ?? '' : '';

  const exampleCount
    = selectedItem && !isFolder(selectedItem) ? ((selectedItem as HttpRequest).examples?.length ?? 0) : 0;
  const activeExample: ExampleHighlight | null
    = viewMode === 'example'
      && selectedItemId != null
      && selectedExampleIndex != null
      && selectedExampleIndex < exampleCount
      ? { requestUuid: selectedItemId, index: selectedExampleIndex }
      : null;

  // Reopen whatever the URL says was last open. `pgReq` holds a request, a
  // folder, or the environments / collection-settings view, so a deep link, a
  // Try, or a reload all bring back the same thing. Runs once per URL value.
  useEffect(() => {
    const key = applyKey(requestSlug, exampleSlug);
    if (!requestSlug || appliedSlugRef.current === key) return;
    const target = resolvePlaygroundTarget(requestSlug, model);
    if (!target) return;
    const item = target.uuid ? findItemByUuid(collection?.items, target.uuid) : undefined;
    const exampleIndex
      = exampleSlug && item && !isFolder(item) ? exampleIndexForSlug(item as HttpRequest, exampleSlug) : null;
    appliedSlugRef.current = key;
    selectionState.set(target.uuid ? { uuid: target.uuid, exampleIndex } : target.view as PlaygroundSelection);
    folders.expand(target.expandUuids);
    setSourceTab(undefined);
  }, [requestSlug, exampleSlug, model, collection, appliedSlugRef, selectionState, folders]);

  const navigate = (slug: string): boolean => {
    const target = resolvePlaygroundTarget(slug, model);
    if (!target || !target.uuid) return false;
    selectionState.set({ uuid: target.uuid, exampleIndex: null });
    folders.expand(target.expandUuids);
    setSourceTab(undefined);
    appliedSlugRef.current = slug;
    setRequestSlug(slug);
    onSelected();
    return true;
  };

  const selectExample = (requestUuid: string, index: number) => {
    selectionState.set({ uuid: requestUuid, exampleIndex: index });
    setSourceTab(undefined);
    const slug = uuidToSlug.get(requestUuid);
    if (slug) {
      const item = findItemByUuid(collection?.items, requestUuid);
      const request = item && !isFolder(item) ? (item as HttpRequest) : null;
      const nextExampleSlug = exampleSlugForIndex(request, index);
      appliedSlugRef.current = applyKey(slug, nextExampleSlug);
      setRequestExample(slug, nextExampleSlug);
    }
    onSelected();
  };

  const openCollection = () => {
    selectionState.set('collection-settings');
    setSourceTab(undefined);
    appliedSlugRef.current = PLAYGROUND_COLLECTION_SLUG;
    setRequestSlug(PLAYGROUND_COLLECTION_SLUG); // persist so a reload restores it
    onSelected();
  };

  const openInheritedSource = (uuid: string, tab: InheritedSourceTab) => {
    if (uuid === COLLECTION_ROOT_CRUMB) {
      openCollection();
    } else {
      const slug = uuidToSlug.get(uuid);
      if (!slug || !navigate(slug)) return;
    }
    setSourceTab(tab);
  };

  return {
    viewMode,
    selectedItem,
    selectedExampleIndex,
    activeSlug,
    activeExample,
    uuidToSlug,
    navigate,
    selectExample,
    openCollection,
    sourceTab,
    openInheritedSource
  };
};
