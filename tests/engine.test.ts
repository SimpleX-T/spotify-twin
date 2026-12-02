import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  parseConnectionAlt,
  parseShareHtml,
  validateSpotifyShareUrl,
} from "../src/lib/spotify/parseShare";
import { parseCardOcr } from "../src/lib/ocr/parseCard";
import { parseConnectionOcr } from "../src/lib/ocr/parseConnection";
import { birthdaySinceWrappedLock, signFromBirthday } from "../src/lib/zodiac";
import {
  computeHandshakeKey,
  rankMatches,
  scoreOneWay,
  scoreTwoWay,
  type MatchableProfile,
} from "../src/lib/match";
import { haversineKm } from "../src/lib/geo";
import { normArtist } from "../src/lib/normalize";

describe("Spotify share link parser", () => {
  test("parses real Wrapped 2026 Audio Twin fixture", () => {
    const html = readFileSync(
      join(process.cwd(), "tests/fixtures/twin.html"),
      "utf8"
    );
    const res = parseShareHtml(html);
    expect(res.ok).toBe(true);
    if (res.ok && res.kind === "details") {
      expect(res.senderName).toBe("solenoid");
      expect(res.shareCardId).toBe("wrapped-twin-2");
      expect(res.card.city).toBe("Almaty");
      expect(res.card.country).toBe("Kazakhstan");
      expect(res.card.age).toBe(26);
      expect(res.card.sign).toBe("Pisces");
      expect(res.card.listens).toBe("Late night");
      expect(res.card.joinedYm).toBe("2022-04");
    }
  });

  test("rejects non-twin Wrapped card (intro-track fixture)", () => {
    const html = readFileSync(
      join(process.cwd(), "tests/fixtures/intro-track.html"),
      "utf8"
    );
    const res = parseShareHtml(html);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.storyType).toBe("intro-track");
      expect(res.error).toContain("My First Song of 2026");
    }
  });

  test("enforces Spotify host allowlist against SSRF", () => {
    expect(() =>
      validateSpotifyShareUrl("https://www.spotify.com/wrapped-share/abc123")
    ).not.toThrow();
    expect(() =>
      validateSpotifyShareUrl("http://127.0.0.1:3000/secret")
    ).toThrow();
    expect(() =>
      validateSpotifyShareUrl("https://evil.example.com/spotify.com")
    ).toThrow();
  });

  test("parses connection alt text", () => {
    const conn = parseConnectionAlt(
      "How you're connected: Frank Ocean → Khruangbin. Shared genre: Psychedelic Soul."
    );
    expect(conn.artists).toEqual(["Frank Ocean", "Khruangbin"]);
    expect(conn.genre).toBe("Psychedelic Soul");
  });
});

describe("OCR parsers", () => {
  test("parses Audio Twin card OCR with noisy typos", () => {
    const ocrText = `
      My Audio Twin
      Located close to:
      Almaty, Kazakhstan
      Age        Star sign
      26         Pisccs
      Usually listens   Joined Spotify
      Late nlght        Apnl 2022
      SPOTIFY.COM/WRAPPED
    `;
    const card = parseCardOcr(ocrText);
    expect(card.city).toBe("Almaty");
    expect(card.country).toBe("Kazakhstan");
    expect(card.age).toBe(26);
    expect(card.sign).toBe("Pisces");
    expect(card.listens).toBe("Late night");
    expect(card.joinedYm).toBe("2022-04");
  });

  test("parses How You're Connected OCR", () => {
    const ocrText = `
      How you're connected
      The Weeknd -> Rosalía
      Shared genre
      Alt R&B
      SPOTIFY.COM/WRAPPED
    `;
    const conn = parseConnectionOcr(ocrText);
    expect(conn.artists).toEqual(["The Weeknd", "Rosalía"]);
    expect(conn.genre).toBe("Alt R&B");
  });
});

describe("Zodiac & birthday-aware age rollover", () => {
  test("computes star signs accurately across boundaries", () => {
    expect(signFromBirthday(3, 6)).toBe("Pisces");
    expect(signFromBirthday(3, 21)).toBe("Aries");
    expect(signFromBirthday(12, 25)).toBe("Capricorn");
    expect(signFromBirthday(1, 15)).toBe("Capricorn");
    expect(signFromBirthday(1, 20)).toBe("Aquarius");
  });

  test("detects birthdays after Nov 1 Wrapped lock", () => {
    const dec2 = new Date(2026, 11, 2); // Dec 2, 2026
    expect(birthdaySinceWrappedLock("11-18", dec2)).toBe(true);
    expect(birthdaySinceWrappedLock("12-01", dec2)).toBe(true);
    expect(birthdaySinceWrappedLock("06-15", dec2)).toBe(false);
    expect(birthdaySinceWrappedLock("12-20", dec2)).toBe(false);
  });
});

describe("Handshake normalization & two-way matching engine", () => {
  test("normalizes artists & produces order-independent handshake keys", () => {
    expect(normArtist("The Weeknd")).toBe("weeknd");
    expect(normArtist("Rosalía")).toBe("rosalia");
    expect(normArtist("Simon & Garfunkel")).toBe("simon and garfunkel");

    const k1 = computeHandshakeKey("The Weeknd", "Rosalía");
    const k2 = computeHandshakeKey("Rosalia", "weeknd");
    expect(k1).not.toBeNull();
    expect(k1).toBe(k2);
  });

  test("haversine distance & radius scoring", () => {
    const km = haversineKm(43.2567, 76.9286, 43.2567, 76.9286);
    expect(km).toBe(0);

    const dec2 = new Date(2026, 11, 2);
    const oneWay = scoreOneWay(
      {
        age: 23,
        sign: "Scorpio",
        city: "Lagos",
        country: "Nigeria",
        countryCode: "NG",
        lat: 6.5244,
        lon: 3.3792,
        joinedYm: "2020-08",
        listens: "Late night",
      },
      {
        age: 24, // Turned 24 on Nov 18 (after Wrapped lock!)
        bdayMd: "11-18",
        sign: "Scorpio",
        city: "Lagos",
        country: "Nigeria",
        countryCode: "NG",
        lat: 6.55,
        lon: 3.39,
        joinedYm: null, // Blank optional field should be rescaled, not penalized!
        listens: "Late night",
      },
      dec2
    );

    expect(oneWay.ageNote).toBe("birthday_rollover");
    expect(oneWay.agePoints).toBe(20);
    expect(oneWay.joinedPoints).toBeNull();
    expect(oneWay.score).toBe(100);
  });

  test("enforces different-country filter and ranks handshake matches first", () => {
    const dec2 = new Date(2026, 11, 2);
    const key = computeHandshakeKey("Frank Ocean", "Khruangbin");

    const solenoid: MatchableProfile = {
      id: "solenoid",
      self: {
        age: 24,
        bdayMd: "11-18",
        sign: "Scorpio",
        city: "Lagos",
        country: "Nigeria",
        countryCode: "NG",
        lat: 6.5244,
        lon: 3.3792,
        joinedYm: "2020-08",
        listens: "Late night",
      },
      twin: {
        age: 26,
        sign: "Pisces",
        city: "Almaty",
        country: "Kazakhstan",
        countryCode: "KZ",
        lat: 43.2567,
        lon: 76.9286,
        joinedYm: "2022-04",
        listens: "Late night",
      },
      handshakeKey: key,
    };

    const amina: MatchableProfile = {
      id: "amina",
      self: {
        age: 26,
        bdayMd: "03-06",
        sign: "Pisces",
        city: "Almaty",
        country: "Kazakhstan",
        countryCode: "KZ",
        lat: 43.2567,
        lon: 76.9286,
        joinedYm: "2022-04",
        listens: "Late night",
      },
      twin: {
        age: 23,
        sign: "Scorpio",
        city: "Lagos",
        country: "Nigeria",
        countryCode: "NG",
        lat: 6.5244,
        lon: 3.3792,
        joinedYm: "2020-08",
        listens: "Late night",
      },
      handshakeKey: key,
    };

    const sameCountryDecoy: MatchableProfile = {
      ...amina,
      id: "decoy-ng",
      self: {
        ...amina.self,
        city: "Abuja",
        country: "Nigeria",
        countryCode: "NG",
      },
    };

    // Hard different-country filter rejects same-country candidate even with identical handshake
    expect(scoreTwoWay(solenoid, sameCountryDecoy, dec2)).toBeNull();

    const ranked = rankMatches(solenoid, [sameCountryDecoy, amina], dec2);
    expect(ranked.length).toBe(1);
    expect(ranked[0].candidateId).toBe("amina");
    expect(ranked[0].handshakeMatch).toBe(true);
    expect(ranked[0].tier).toBe("confirmed_handshake");
    expect(ranked[0].score).toBe(100);
  });
});
