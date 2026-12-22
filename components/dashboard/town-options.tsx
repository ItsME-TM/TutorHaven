import type { District, Town } from "@/lib/data/types";

/** <option>s for every town, grouped by district. */
export function TownOptions({ districts, towns }: { districts: District[]; towns: Town[] }) {
  return districts.map((district) => (
    <optgroup key={district.id} label={district.nameEn}>
      {towns
        .filter((town) => town.districtId === district.id)
        .map((town) => (
          <option key={town.id} value={town.id}>
            {town.nameEn}
          </option>
        ))}
    </optgroup>
  ));
}
