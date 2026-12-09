"use client";

import { useCallback, useSyncExternalStore } from "react";
import { getProductAssetId, KNOWN_PRODUCT_IDS } from "@/lib/catalogue";
import {
  addToCompare,
  countUnknownIds,
  EMPTY_SELECTION,
  parseSelection,
  removeFromSelection,
  toggleSelection,
  type AddToCompareOutcome,
  type Selection,
  type SelectionList,
} from "./selection";

const STORAGE_KEY = "gekko-studio:selection:v1";
const CHANGE_EVENT = "gekko-studio:selection-change";

let cachedRaw: string | null | undefined;
let cachedSelection: Selection = EMPTY_SELECTION;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // Storage blocked (e.g. privacy mode): behave as empty.
  }
}

function getSnapshot(): Selection {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSelection = parseSelection(raw, KNOWN_PRODUCT_IDS);
  }
  return cachedSelection;
}

function getServerSnapshot(): Selection {
  return EMPTY_SELECTION;
}

function getUnknownCountSnapshot(): number {
  return countUnknownIds(readRaw(), KNOWN_PRODUCT_IDS);
}

function getUnknownCountServerSnapshot(): number {
  return 0;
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

function write(next: Selection): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ compare: next.compare, studio: next.studio }),
    );
  } catch {
    // Storage unavailable: the change cannot persist. Nothing else to do.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Compare/Studio selection shared across routes and tabs in this browser. */
export function useSelection() {
  const selection = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const toggle = useCallback((list: SelectionList, productId: string) => {
    write(toggleSelection(getSnapshot(), list, productId));
  }, []);

  const remove = useCallback((list: SelectionList, productId: string) => {
    write(removeFromSelection(getSnapshot(), list, productId));
  }, []);

  /** Add to Compare with duplicate prevention and the per-asset limit. */
  const addCompare = useCallback((productId: string): AddToCompareOutcome => {
    const { selection: next, outcome } = addToCompare(getSnapshot(), productId, getProductAssetId);
    if (outcome === "added") write(next);
    return outcome;
  }, []);

  /** Saved product IDs that are no longer in the catalogue (hidden, not shown as products). */
  const unknownCount = useSyncExternalStore(
    subscribe,
    getUnknownCountSnapshot,
    getUnknownCountServerSnapshot,
  );

  return { selection, toggle, remove, addCompare, unknownCount };
}
