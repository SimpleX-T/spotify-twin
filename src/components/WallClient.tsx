"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SIGNS } from "@/lib/types";
import { TwinCardPreview } from "./TwinCardPreview";
import styles from "./WallClient.module.css";

interface WallPoster {
  id: string;
  slug: string;
  selfCity: string;
  selfCountry: string;
  selfCountryCode: string;
  selfSign: string;
  selfAge: number;
  twinCity: string;
  twinCountry: string;
  twinCountryCode: string;
  twinAge: number;
  twinSign: string;
  twinListens: string | null;
  twinJoinedYm: string | null;
  hasHandshake: boolean;
  createdAt: number;
}

interface CountryCount {
  code: string;
  name: string;
  count: number;
}

export function WallClient() {
  const [posters, setPosters] = useState<WallPoster[]>([]);
  const [countries, setCountries] = useState<CountryCount[]>([]);
  const [totalPublic, setTotalPublic] = useState(0);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedSign, setSelectedSign] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadWall = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCountry) params.set("country", selectedCountry);
      if (selectedSign) params.set("sign", selectedSign);
      if (search.trim()) params.set("q", search.trim());
      params.set("limit", "48");

      const res = await fetch(`/api/wall?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          posters: WallPoster[];
          countries: CountryCount[];
          totalPublic: number;
        };
        setPosters(data.posters);
        setCountries(data.countries);
        setTotalPublic(data.totalPublic);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCountry, selectedSign, search]);

  useEffect(() => {
    const t = setTimeout(() => void loadWall(), 150);
    return () => clearTimeout(t);
  }, [loadWall]);

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <span className="badgeLime">Public Missing Wall · Opt-in Only</span>
          <h1 className="fontDisplay">Is someone looking for you?</h1>
          <p className={styles.sub}>
            Filter by the country on the twin card. Contact details are never listed here
            — if a poster sounds like you, upload your card to match and unlock handles
            mutually.
          </p>
        </div>
        <Link href="/join" className="btnPrimary">
          Post my twin card →
        </Link>
      </header>

      <div className={styles.filtersBar}>
        <input
          type="search"
          className={`fieldInput ${styles.searchInput}`}
          placeholder="Search city, country, age, sign…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={`fieldSelect ${styles.signSelect}`}
          aria-label="Filter by star sign"
          value={selectedSign}
          onChange={(e) => setSelectedSign(e.target.value)}
        >
          <option value="">All star signs</option>
          {SIGNS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {countries.length > 0 && (
        <div className={styles.countryChips} role="group" aria-label="Filter by country">
          <button
            type="button"
            className={`${styles.chip} ${selectedCountry === "" ? styles.chipActive : ""}`}
            onClick={() => setSelectedCountry("")}
          >
            All ({totalPublic})
          </button>
          {countries.slice(0, 18).map((c) => (
            <button
              key={c.code}
              type="button"
              className={`${styles.chip} ${selectedCountry === c.code ? styles.chipActive : ""}`}
              onClick={() =>
                setSelectedCountry((prev) => (prev === c.code ? "" : c.code))
              }
            >
              {c.name} <span className="fontMono">{c.count}</span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className={styles.empty}>Loading posters…</div>
      ) : posters.length === 0 ? (
        <div className={styles.empty}>
          <p>No posters match those filters yet.</p>
          <button
            type="button"
            className="btnGhost"
            onClick={() => {
              setSelectedCountry("");
              setSelectedSign("");
              setSearch("");
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className={styles.grid}>
          {posters.map((p) => (
            <Link key={p.id} href={`/p/${p.slug}`} className={styles.cardLink}>
              <TwinCardPreview
                compact
                badge={`LOOKING IN ${p.twinCountryCode}`}
                title="Missing Audio Twin"
                city={p.twinCity}
                country={p.twinCountry}
                age={p.twinAge}
                sign={p.twinSign}
                listens={p.twinListens}
                joinedYm={p.twinJoinedYm}
                hasHandshake={p.hasHandshake}
                searchedBy={`From ${p.selfCity}, ${p.selfCountry} · ${p.selfAge} ${p.selfSign}`}
                proximity={0.7}
                footerTag={`OPEN /p/${p.slug}`}
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
