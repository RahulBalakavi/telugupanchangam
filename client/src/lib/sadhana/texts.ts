import manifest from "./texts.json";
import type { Bookmark } from "./core";

export interface TextInfo {
  pdf: string;
  source: { name: string; url: string };
}

const TEXTS: Record<string, TextInfo> = manifest;

/**
 * Returns the book to show for a catalog practice, or undefined when none has been added for it.
 */
export function textFor(catalogId?: string): TextInfo | undefined {
  return catalogId ? TEXTS[catalogId] : undefined;
}

/**
 * Returns the page reading should reopen at: the saved page when the book still has it, else the first.
 */
export function resumePage(saved: Bookmark | undefined, pages: number): number {
  return Math.max(1, Math.min(saved?.page || 1, pages));
}
