import manifest from "./links.json";

export interface PracticeLinks {
  book?: string;
  youtube?: { channel: string; url: string };
}

const LINKS: Record<string, PracticeLinks> = manifest;

/**
 * Returns the outside pages to offer for a catalog practice, or undefined when none have been chosen for it.
 */
export function linksFor(catalogId?: string): PracticeLinks | undefined {
  return catalogId ? LINKS[catalogId] : undefined;
}

/**
 * Says whether a YouTube address opens a playlist rather than a single video.
 */
export function isPlaylist(url: string): boolean {
  return url.includes("/playlist?");
}
