import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { SAMPLE_TUTORS } from "./sample-tutors";
import type { District, Level, Subject, Town, TutorRecord } from "./types";

/**
 * LOCAL DATA SOURCE (temporary). Reads taxonomy from supabase/seed/*.csv and
 * tutors from sample-tutors.ts. When Supabase is set up, replace this file's
 * functions with Supabase queries; lib/data/index.ts and the pages stay the same.
 */

const SEED_DIR = path.join(process.cwd(), "supabase", "seed");

type CsvRow = Record<string, string>;

/** Minimal CSV reader. Seed files never contain commas or quotes inside values. */
export function parseCsv(text: string): CsvRow[] {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");
  const headers = lines[0].split(",");

  return lines.slice(1).map((line) => {
    const values = line.split(",");
    const row: CsvRow = {};
    headers.forEach((header, index) => {
      row[header] = (values[index] ?? "").trim();
    });
    return row;
  });
}

function readSeedCsv(fileName: string): CsvRow[] {
  return parseCsv(readFileSync(path.join(SEED_DIR, fileName), "utf8"));
}

export type Taxonomy = {
  districts: District[];
  towns: Town[];
  subjects: Subject[];
  levels: Level[];
};

let taxonomyCache: Taxonomy | null = null;

export function loadTaxonomy(): Taxonomy {
  if (taxonomyCache) {
    return taxonomyCache;
  }

  const districts = readSeedCsv("districts.csv").map((row) => ({
    id: Number(row.id),
    slug: row.slug,
    nameEn: row.name_en,
    nameSi: row.name_si,
    nameTa: row.name_ta,
    province: row.province,
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));

  const towns = readSeedCsv("towns.csv").map((row) => ({
    id: Number(row.id),
    districtId: Number(row.district_id),
    slug: row.slug,
    nameEn: row.name_en,
    nameSi: row.name_si,
    nameTa: row.name_ta,
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));

  const subjects = readSeedCsv("subjects.csv").map((row) => ({
    id: Number(row.id),
    slug: row.slug,
    nameEn: row.name_en,
    nameSi: row.name_si,
    nameTa: row.name_ta,
    category: row.category,
  }));

  const levels = readSeedCsv("levels.csv")
    .map((row) => ({
      id: Number(row.id),
      slug: row.slug,
      nameEn: row.name_en,
      nameSi: row.name_si,
      nameTa: row.name_ta,
      sort: Number(row.sort),
    }))
    .sort((first, second) => first.sort - second.sort);

  taxonomyCache = { districts, towns, subjects, levels };
  return taxonomyCache;
}

export function loadTutorRecords(): TutorRecord[] {
  return SAMPLE_TUTORS;
}
