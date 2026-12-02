import { nanoid } from "nanoid";
import { ensureDbReady } from "../src/db";
import { confirmations, profiles, type NewProfileRow } from "../src/db/schema";
import { BUILTIN_PLACES } from "../src/lib/geo";
import { computeHandshakeKey } from "../src/lib/match";
import { hashEditToken } from "../src/lib/security";
import { LISTENS, SIGNS, type Listens, type Sign } from "../src/lib/types";
import { signFromBirthday } from "../src/lib/zodiac";

// Deterministic pseudo-random generator for repeatable seeds
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARTISTS = [
  "Frank Ocean",
  "Rosalía",
  "Tame Impala",
  "Fred again..",
  "SZA",
  "Radiohead",
  "Kendrick Lamar",
  "FKA twigs",
  "Kaytranada",
  "Massive Attack",
  "Rema",
  "Burna Boy",
  "Sade",
  "Khruangbin",
  "Nujabes",
  "Arctic Monkeys",
  "The Weeknd",
  "Blood Orange",
  "Daft Punk",
  "Bad Bunny",
];

function mdForSign(sign: Sign): string {
  const map: Record<Sign, string> = {
    Aries: "04-04",
    Taurus: "05-03",
    Gemini: "06-05",
    Cancer: "07-04",
    Leo: "08-06",
    Virgo: "09-07",
    Libra: "10-08",
    Scorpio: "11-05",
    Sagittarius: "11-28",
    Capricorn: "01-09",
    Aquarius: "02-04",
    Pisces: "03-03",
  };
  return map[sign];
}

async function seed() {
  const db = await ensureDbReady();
  const rand = mulberry32(20261202);

  // Clear existing seeded rows cleanly
  await db.delete(confirmations);
  await db.delete(profiles);

  const now = Date.now();
  const rows: NewProfileRow[] = [];

  const almaty = BUILTIN_PLACES.find((p) => p.name === "Almaty")!;
  const lagos = BUILTIN_PLACES.find((p) => p.name === "Lagos")!;
  const london = BUILTIN_PLACES.find((p) => p.name === "London")!;
  const tokyo = BUILTIN_PLACES.find((p) => p.name === "Tokyo")!;
  const seoul = BUILTIN_PLACES.find((p) => p.name === "Seoul")!;

  // 1. Handshake pair: Solenoid (Lagos) <-> Amina (Almaty)
  const tokenSolenoid = "seed-token-solenoid-lagos-2026";
  const tokenAmina = "seed-token-amina-almaty-2026";
  const handshakePairKey = computeHandshakeKey("Frank Ocean", "Khruangbin");

  rows.push({
    id: "seed-solenoid",
    slug: "solenoid",
    displayName: "solenoid",
    contactsJson: JSON.stringify({
      instagram: "@solenoid.wav",
      x: "@solenoid_fm",
    }),
    note: "Can't believe we both looped Khruangbin at 2am every week.",
    selfAge: 24,
    selfBdayMd: "11-18",
    selfSign: signFromBirthday(11, 18), // Scorpio
    selfCity: lagos.name,
    selfCountry: lagos.country,
    selfCountryCode: lagos.countryCode,
    selfLat: lagos.lat,
    selfLon: lagos.lon,
    selfJoinedYm: "2020-08",
    selfListens: "Late night",
    twinAge: 26,
    twinSign: "Pisces",
    twinCity: almaty.name,
    twinCountry: almaty.country,
    twinCountryCode: almaty.countryCode,
    twinLat: almaty.lat,
    twinLon: almaty.lon,
    twinJoinedYm: "2022-04",
    twinListens: "Late night",
    handshakeKey: handshakePairKey,
    artistsJson: JSON.stringify({
      artists: ["Frank Ocean", "Khruangbin"],
      genre: "Psychedelic Soul",
      song: "White Ferrari",
      raw: "Frank Ocean → Khruangbin",
    }),
    source: "link",
    editTokenHash: hashEditToken(tokenSolenoid),
    notifyEmail: null,
    pushSubJson: null,
    publicPoster: true,
    createdAt: now - 1000 * 60 * 12,
  });

  rows.push({
    id: "seed-amina",
    slug: "amina-kz",
    displayName: "Amina",
    contactsJson: JSON.stringify({
      instagram: "@amina.almaty",
      discord: "amina_kz",
    }),
    note: "Found you!! Send me your late-night playlist immediately.",
    selfAge: 26,
    selfBdayMd: "03-06",
    selfSign: signFromBirthday(3, 6), // Pisces
    selfCity: almaty.name,
    selfCountry: almaty.country,
    selfCountryCode: almaty.countryCode,
    selfLat: almaty.lat,
    selfLon: almaty.lon,
    selfJoinedYm: "2022-04",
    selfListens: "Late night",
    twinAge: 23, // Birthday rollover! Solenoid's bday is Nov 18 (after Nov 1 lock), so card says 23 while Solenoid is now 24
    twinSign: "Scorpio",
    twinCity: lagos.name,
    twinCountry: lagos.country,
    twinCountryCode: lagos.countryCode,
    twinLat: lagos.lat,
    twinLon: lagos.lon,
    twinJoinedYm: "2020-08",
    twinListens: "Late night",
    handshakeKey: computeHandshakeKey("Khruangbin", "Frank Ocean"), // Flipped order!
    artistsJson: JSON.stringify({
      artists: ["Khruangbin", "Frank Ocean"],
      genre: "Psychedelic Soul",
      song: "White Ferrari",
      raw: "Khruangbin → Frank Ocean",
    }),
    source: "link",
    editTokenHash: hashEditToken(tokenAmina),
    notifyEmail: null,
    pushSubJson: null,
    publicPoster: true,
    createdAt: now - 1000 * 60 * 8,
  });

  // 2. Near-miss pair (no handshake, ±1 month join, ~35km offset): London <-> Tokyo
  const tokenNearA = "seed-token-near-london-2026";
  const tokenNearB = "seed-token-near-tokyo-2026";

  rows.push({
    id: "seed-near-london",
    slug: "ldn-leo",
    displayName: "Theo",
    contactsJson: JSON.stringify({ x: "@theo_ldn" }),
    note: "Evening commuter twin!",
    selfAge: 28,
    selfBdayMd: "08-12",
    selfSign: "Leo",
    selfCity: london.name,
    selfCountry: london.country,
    selfCountryCode: london.countryCode,
    selfLat: london.lat,
    selfLon: london.lon,
    selfJoinedYm: "2019-05",
    selfListens: "Evening",
    twinAge: 25,
    twinSign: "Aquarius",
    twinCity: tokyo.name,
    twinCountry: tokyo.country,
    twinCountryCode: tokyo.countryCode,
    twinLat: tokyo.lat + 0.18,
    twinLon: tokyo.lon - 0.14,
    twinJoinedYm: "2021-06",
    twinListens: "Evening",
    handshakeKey: null,
    artistsJson: null,
    source: "ocr",
    editTokenHash: hashEditToken(tokenNearA),
    notifyEmail: null,
    pushSubJson: null,
    publicPoster: true,
    createdAt: now - 1000 * 60 * 30,
  });

  rows.push({
    id: "seed-near-tokyo",
    slug: "tyo-aqua",
    displayName: "Haruto",
    contactsJson: JSON.stringify({ instagram: "@haruto.sound" }),
    note: "Let's swap playlists!",
    selfAge: 25,
    selfBdayMd: "02-02",
    selfSign: "Aquarius",
    selfCity: tokyo.name,
    selfCountry: tokyo.country,
    selfCountryCode: tokyo.countryCode,
    selfLat: tokyo.lat,
    selfLon: tokyo.lon,
    selfJoinedYm: "2021-07", // ±1 month
    selfListens: "Evening",
    twinAge: 28,
    twinSign: "Leo",
    twinCity: london.name,
    twinCountry: london.country,
    twinCountryCode: london.countryCode,
    twinLat: london.lat + 0.1,
    twinLon: london.lon + 0.1,
    twinJoinedYm: "2019-05",
    twinListens: "Evening",
    handshakeKey: null,
    artistsJson: null,
    source: "manual",
    editTokenHash: hashEditToken(tokenNearB),
    notifyEmail: null,
    pushSubJson: null,
    publicPoster: true,
    createdAt: now - 1000 * 60 * 25,
  });

  // 3. Same-country decoy in Lagos (must NEVER match Solenoid despite identical attributes!)
  rows.push({
    id: "seed-decoy-same-country",
    slug: "decoy-ng",
    displayName: "Decoy",
    contactsJson: JSON.stringify({ x: "@decoy" }),
    note: null,
    selfAge: 26,
    selfBdayMd: "03-06",
    selfSign: "Pisces",
    selfCity: lagos.name,
    selfCountry: lagos.country,
    selfCountryCode: lagos.countryCode,
    selfLat: lagos.lat,
    selfLon: lagos.lon,
    selfJoinedYm: "2022-04",
    selfListens: "Late night",
    twinAge: 24,
    twinSign: "Scorpio",
    twinCity: seoul.name,
    twinCountry: seoul.country,
    twinCountryCode: seoul.countryCode,
    twinLat: seoul.lat,
    twinLon: seoul.lon,
    twinJoinedYm: "2020-08",
    twinListens: "Late night",
    handshakeKey: handshakePairKey,
    artistsJson: null,
    source: "manual",
    editTokenHash: hashEditToken("seed-token-decoy-ng-2026"),
    notifyEmail: null,
    pushSubJson: null,
    publicPoster: false,
    createdAt: now - 1000 * 60 * 40,
  });

  // 4. Generate 95 diverse cross-border profiles across world cities
  for (let i = 0; i < 95; i++) {
    const selfP = BUILTIN_PLACES[Math.floor(rand() * BUILTIN_PLACES.length)];
    let twinP = BUILTIN_PLACES[Math.floor(rand() * BUILTIN_PLACES.length)];
    while (twinP.countryCode === selfP.countryCode) {
      twinP = BUILTIN_PLACES[Math.floor(rand() * BUILTIN_PLACES.length)];
    }

    const selfSign = SIGNS[Math.floor(rand() * SIGNS.length)];
    const twinSign = SIGNS[Math.floor(rand() * SIGNS.length)];
    const selfAge = 18 + Math.floor(rand() * 24);
    const twinAge = 18 + Math.floor(rand() * 24);
    const selfListens: Listens | null =
      rand() > 0.2 ? LISTENS[Math.floor(rand() * LISTENS.length)] : null;
    const twinListens: Listens | null =
      rand() > 0.1 ? LISTENS[Math.floor(rand() * LISTENS.length)] : null;

    const selfYear = 2016 + Math.floor(rand() * 10);
    const selfMo = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
    const twinYear = 2016 + Math.floor(rand() * 10);
    const twinMo = String(1 + Math.floor(rand() * 12)).padStart(2, "0");

    const hasBridge = rand() > 0.45;
    const a1 = ARTISTS[Math.floor(rand() * ARTISTS.length)];
    let a2 = ARTISTS[Math.floor(rand() * ARTISTS.length)];
    if (a2 === a1) a2 = ARTISTS[(ARTISTS.indexOf(a1) + 1) % ARTISTS.length];

    rows.push({
      id: `seed-${String(i + 1).padStart(3, "0")}`,
      slug: `twin-${nanoid(6).toLowerCase()}`,
      displayName: null,
      contactsJson: JSON.stringify({
        instagram: `@listener_${i + 1}`,
      }),
      note: rand() > 0.6 ? "Drop your top song of 2026!" : null,
      selfAge,
      selfBdayMd: mdForSign(selfSign),
      selfSign,
      selfCity: selfP.name,
      selfCountry: selfP.country,
      selfCountryCode: selfP.countryCode,
      selfLat: selfP.lat,
      selfLon: selfP.lon,
      selfJoinedYm: rand() > 0.3 ? `${selfYear}-${selfMo}` : null,
      selfListens,
      twinAge,
      twinSign,
      twinCity: twinP.name,
      twinCountry: twinP.country,
      twinCountryCode: twinP.countryCode,
      twinLat: twinP.lat,
      twinLon: twinP.lon,
      twinJoinedYm: `${twinYear}-${twinMo}`,
      twinListens,
      handshakeKey: hasBridge ? computeHandshakeKey(a1, a2) : null,
      artistsJson: hasBridge
        ? JSON.stringify({
            artists: [a1, a2],
            genre: null,
            song: null,
            raw: `${a1} → ${a2}`,
          })
        : null,
      source: rand() > 0.5 ? "link" : rand() > 0.5 ? "ocr" : "manual",
      editTokenHash: hashEditToken(`seed-token-${i + 1}-${nanoid(12)}`),
      notifyEmail: null,
      pushSubJson: null,
      publicPoster: rand() > 0.08,
      createdAt: now - (i + 2) * 1000 * 60 * 17,
    });
  }

  for (const r of rows) {
    await db.insert(profiles).values(r);
  }

  console.log(`Seeded ${rows.length} profiles.`);
  console.log(`Handshake pair dashboards:`);
  console.log(`  Solenoid (Lagos):  /me/${tokenSolenoid}  (poster: /p/solenoid)`);
  console.log(`  Amina (Almaty):    /me/${tokenAmina}     (poster: /p/amina-kz)`);
  console.log(`Near-miss pair dashboards:`);
  console.log(`  Theo (London):     /me/${tokenNearA}`);
  console.log(`  Haruto (Tokyo):    /me/${tokenNearB}`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
