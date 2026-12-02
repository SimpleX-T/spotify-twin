import type { Connection } from "../types";

const BOILERPLATE =
  /^(how you['’]?re connected|how we connected|your audio twin|my audio twin|spotify\.com\/wrapped|wrapped|shared genre|shared song|shared track|connected by|through|your bridge|bridge artists?|listening bridge|top artist|core artist|distinct artist)$/i;

/**
 * Parses OCR text from the "How you're connected" Wrapped screen.
 * Extracts the two bridge artists plus optional shared genre or song.
 */
export function parseConnectionOcr(rawText: string): Connection {
  const text = rawText.replace(/\r/g, "\n").trim();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length >= 2 && !/spotify\.com\/wrapped/i.test(l));

  let artists: [string, string] | null = null;
  let genre: string | null = null;
  let song: string | null = null;

  // Check explicit arrow/connector pattern first
  const arrowMatch = text.match(/([^\n→\-↔]{2,45})\s*(?:→|->|↔)\s*([^\n→\-↔]{2,45})/);
  if (arrowMatch) {
    const a = cleanLabel(arrowMatch[1]);
    const b = cleanLabel(arrowMatch[2]);
    if (a && b) artists = [a, b];
  }

  // Extract genre / song labels
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/shared\s*genre|^genre:?$/i.test(l)) {
      const inline = l.replace(/.*genre:?\s*/i, "").trim();
      genre = inline || lines[i + 1] || null;
    } else if (/shared\s*(?:song|track)|^(?:song|track):?$/i.test(l)) {
      const inline = l.replace(/.*(?:song|track):?\s*/i, "").trim();
      song = inline || lines[i + 1] || null;
    }
  }

  // If no explicit arrow found, collect candidate artist lines (excluding boilerplate, genre, song)
  if (!artists) {
    const candidates = lines
      .map(cleanLabel)
      .filter(
        (l): l is string =>
          Boolean(l) &&
          !BOILERPLATE.test(l) &&
          !/^(shared\s*(genre|song|track)|genre|song|track):?/i.test(l) &&
          l !== genre &&
          l !== song &&
          !/^\d+%?$/.test(l)
      );

    if (candidates.length >= 2) {
      artists = [candidates[0], candidates[1]];
    }
  }

  return {
    artists,
    genre: genre ? cleanLabel(genre) : null,
    song: song ? cleanLabel(song) : null,
    raw: text,
  };
}

function cleanLabel(s: string): string {
  return s.replace(/^[•·\-–—|]+\s*/, "").replace(/\s*[•·|]+$/, "").trim();
}
