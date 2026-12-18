# Seed data

Taxonomy CSVs (UTF-8, comma-separated, **no commas or quotes inside values**):

| File            | Rows | Notes                                                                                                                   |
| --------------- | ---- | ----------------------------------------------------------------------------------------------------------------------- |
| `districts.csv` | 25   | All districts with province                                                                                             |
| `towns.csv`     | 57   | Starter set; coordinates are approximate town centres. Replace/extend with a GeoNames import (~300 towns) before launch |
| `subjects.csv`  | 30   | `slug` is the subject part of URLs (`/maths-tuition`)                                                                   |
| `levels.csv`    | 8    | `sort` orders levels in the UI                                                                                          |

Without a database (demo mode) the app reads these files directly through `lib/data/source.ts`.
With a database, `npm run db:push` loads them through `db/seed.sql`; rebuild it after editing a CSV with `npm run db:seed-sql`.
Sinhala and Tamil names should be reviewed by a native speaker before launch.
