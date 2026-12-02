"use client";

import { useEffect, useRef, useState } from "react";
import type { Place } from "@/lib/types";
import styles from "./CityAutocomplete.module.css";

export interface SelectedPlace {
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
}

interface CityAutocompleteProps {
  id: string;
  label: string;
  placeholder?: string;
  value: SelectedPlace | null;
  onChange: (place: SelectedPlace | null) => void;
  initialText?: string;
}

export function CityAutocomplete({
  id,
  label,
  placeholder = "Start typing a city (e.g. Almaty, London, Lagos)...",
  value,
  onChange,
  initialText = "",
}: CityAutocompleteProps) {
  const [query, setQuery] = useState(
    value ? `${value.city}, ${value.country}` : initialText
  );
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync display text when parent updates value (e.g., after parsing a link or OCR)
  useEffect(() => {
    if (value) {
      setQuery(`${value.city}, ${value.country}`);
    } else if (initialText) {
      setQuery(initialText);
    }
  }, [value, initialText]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Debounced fetch from /api/geo
  useEffect(() => {
    const trimmed = query.trim();
    if (
      trimmed.length < 2 ||
      (value && trimmed === `${value.city}, ${value.country}`)
    ) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/geo?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const json = (await res.json()) as { places: Place[] };
          setResults(json.places || []);
          setActiveIdx(0);
          setOpen(true);
        }
      } catch {
        // ignore network blips
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, value]);

  function selectPlace(p: Place) {
    const next: SelectedPlace = {
      city: p.name,
      country: p.country,
      countryCode: p.countryCode,
      lat: p.lat,
      lon: p.lon,
    };
    onChange(next);
    setQuery(`${p.name}, ${p.country}`);
    setOpen(false);
    setResults([]);
  }

  return (
    <div className={styles.wrap} ref={containerRef}>
      <label className="fieldLabel" htmlFor={id}>
        {label}
      </label>
      <div className={styles.inputWrap}>
        <input
          id={id}
          type="text"
          className="fieldInput"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={`${id}-list`}
          onChange={(e) => {
            setQuery(e.target.value);
            if (value) onChange(null);
          }}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (!open || results.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIdx((i) => (i + 1) % results.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIdx((i) => (i - 1 + results.length) % results.length);
            } else if (e.key === "Enter") {
              e.preventDefault();
              selectPlace(results[activeIdx]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        {value && (
          <span className={`${styles.coordBadge} fontMono`}>
            {value.countryCode} · {value.lat.toFixed(1)}, {value.lon.toFixed(1)}
          </span>
        )}
        {loading && !value && <span className={styles.spinner} aria-hidden="true" />}
      </div>

      {open && results.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className={styles.dropdown}>
          {results.map((p, idx) => (
            <li key={`${p.name}-${p.countryCode}-${p.lat}-${p.lon}`}>
              <button
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                className={`${styles.option} ${idx === activeIdx ? styles.active : ""}`}
                onClick={() => selectPlace(p)}
              >
                <span className={styles.optName}>
                  {p.name}
                  {p.admin1 && p.admin1 !== p.name ? `, ${p.admin1}` : ""}
                </span>
                <span className={`${styles.optCountry} fontMono`}>
                  {p.country} ({p.countryCode})
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
