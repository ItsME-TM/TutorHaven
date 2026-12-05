import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { countLiveTutorsByTown, getDistricts, getTowns } from "@/lib/data";
import { districtPath, townPath, TOWNS_PATH } from "@/lib/routes";
import { CHIP, GLASS_CARD, REVEAL, revealDelay } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tuition Classes by Town in Sri Lanka",
  description:
    "Find tuition classes in your town. Browse towns across Sri Lanka by district and see every subject taught nearby.",
  alternates: { canonical: TOWNS_PATH },
};

export default async function TownsPage() {
  const [districts, towns, counts] = await Promise.all([
    getDistricts(),
    getTowns(),
    countLiveTutorsByTown(),
  ]);
  const countBySlug = new Map(counts.map((item) => [item.slug, item.count]));

  // Districts that have at least one town with tutors, each with only those towns.
  const groups = districts
    .map((district) => ({
      district,
      towns: towns
        .filter((town) => town.districtId === district.id && countBySlug.has(town.slug))
        .sort((first, second) => first.nameEn.localeCompare(second.nameEn)),
    }))
    .filter((group) => group.towns.length > 0)
    .sort((first, second) => first.district.nameEn.localeCompare(second.district.nameEn));

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Towns", path: TOWNS_PATH },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Tuition classes by town</h1>
        <p className="max-w-3xl text-muted-foreground">
          Choose your town to see every subject taught there, or open a district for the wider area.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group, index) => (
          <section
            key={group.district.id}
            className={cn("flex flex-col gap-3 p-4", GLASS_CARD, REVEAL)}
            style={revealDelay(index)}
          >
            <h2 className="flex items-baseline justify-between gap-2 font-semibold">
              {group.district.nameEn} District
              <Link
                href={districtPath(group.district.slug)}
                className="text-sm font-normal text-primary hover:underline"
              >
                All
              </Link>
            </h2>
            <ul className="flex flex-wrap gap-2">
              {group.towns.map((town) => (
                <li key={town.id}>
                  <Link href={townPath(town.slug)} className={CHIP}>
                    {town.nameEn}
                    <span className="text-muted-foreground">{countBySlug.get(town.slug)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
