"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { KNOWN_PRODUCT_IDS } from "@/lib/catalogue";
import { useSelection } from "@/lib/selection/useSelection";
import {
  DEFAULT_DRAFT,
  parseStudioDraft,
  reconcileDraft,
  serializeStudioDraft,
  type StudioDraft,
} from "./draft";

const STORAGE_KEY = "gekko-studio:studio:v1";
const CHANGE_EVENT = "gekko-studio:studio-change";

let cachedRaw: string | null | undefined;
let cachedDraft: StudioDraft = DEFAULT_DRAFT;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // Storage blocked: behave as a fresh draft.
  }
}

function getSnapshot(): StudioDraft {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedDraft = parseStudioDraft(raw, KNOWN_PRODUCT_IDS);
  }
  return cachedDraft;
}

function getServerSnapshot(): StudioDraft {
  return DEFAULT_DRAFT;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function write(next: StudioDraft): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeStudioDraft(next));
  } catch {
    // Storage unavailable: the plan works for this page view but cannot persist.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const noopSubscribe = () => () => {};

/** False during server rendering and hydration, true once browser storage can be read. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * The Studio draft for this browser, reconciled with the products currently
 * in Studio (the shared selection). `update` applies a change to the
 * reconciled draft and saves it.
 */
export function useStudioDraft() {
  const { selection, remove, toggle, unknownCount } = useSelection();
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const studioIds = selection.studio;
  const draft = useMemo(() => reconcileDraft(stored, studioIds), [stored, studioIds]);

  // Save what the user sees. Without this, a plan reconciled on screen (for
  // example the first equal split) would not be stored, and a product added
  // later from Discover or Compare would be reconciled against the older
  // saved plan, changing shares the user had already seen. reconcileDraft
  // returns the same object when nothing changes, so this cannot loop.
  useEffect(() => {
    if (draft !== stored) write(draft);
  }, [draft, stored]);

  const update = useCallback(
    (change: (current: StudioDraft) => StudioDraft) => {
      write(change(reconcileDraft(getSnapshot(), studioIds)));
    },
    [studioIds],
  );

  return { draft, studioIds, update, removeFromStudio: (id: string) => remove("studio", id), toggle, unknownCount };
}
