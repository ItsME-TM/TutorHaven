"use client";

import { useState } from "react";
import { LocateFixed, Plus, Trash2 } from "lucide-react";
import { Checkbox, Field, Select, TextInput } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import type { District, Town } from "@/lib/data/types";

export type LocationValue = {
  townId: number | null;
  venueName: string;
  addressLine: string;
  isHomeVisit: boolean;
  showExactLocation: boolean;
  venueLat: string;
  venueLng: string;
};

const EMPTY: LocationValue = {
  townId: null,
  venueName: "",
  addressLine: "",
  isHomeVisit: false,
  showExactLocation: false,
  venueLat: "",
  venueLng: "",
};

/** Class locations. The address and exact pin stay private unless the tutor ticks the box. */
export function LocationsEditor({
  districts,
  towns,
  initial,
}: {
  districts: District[];
  towns: Town[];
  initial: LocationValue[];
}) {
  const [rows, setRows] = useState(() =>
    initial.map((value, index) => ({ key: `l${index}`, value })),
  );
  const [counter, setCounter] = useState(initial.length);

  function update(key: string, patch: Partial<LocationValue>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, value: { ...row.value, ...patch } } : row)),
    );
  }

  function fillFromGeolocation(key: string) {
    navigator.geolocation?.getCurrentPosition((position) => {
      update(key, {
        venueLat: position.coords.latitude.toFixed(5),
        venueLng: position.coords.longitude.toFixed(5),
      });
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No class locations yet. Add a town, or tick “Online” above if you only teach online.
        </p>
      )}
      {rows.map(({ key, value }) => (
        <fieldset key={key} className="flex flex-col gap-3 rounded-lg border bg-background/60 p-3">
          <input type="hidden" name="loc" value={key} />
          <div className="flex items-end gap-2">
            <Field label="Town" className="flex-1">
              <Select
                name={`town-${key}`}
                required
                value={value.townId ?? ""}
                onChange={(event) => update(key, { townId: Number(event.target.value) || null })}
              >
                <option value="">Choose a town</option>
                {districts.map((district) => (
                  <optgroup key={district.id} label={district.nameEn}>
                    {towns
                      .filter((town) => town.districtId === district.id)
                      .map((town) => (
                        <option key={town.id} value={town.id}>
                          {town.nameEn}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </Select>
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="Remove this location"
              onClick={() => setRows((current) => current.filter((row) => row.key !== key))}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Class venue (optional)" hint="e.g. Sasip Institute, Kandy">
              <TextInput
                name={`venue-${key}`}
                maxLength={120}
                value={value.venueName}
                onChange={(event) => update(key, { venueName: event.target.value })}
              />
            </Field>
            <Field label="Venue address (optional)" hint="Only shown if you tick the box below.">
              <TextInput
                name={`address-${key}`}
                maxLength={200}
                value={value.addressLine}
                onChange={(event) => update(key, { addressLine: event.target.value })}
              />
            </Field>
          </div>
          <Checkbox
            name={`homeVisit-${key}`}
            checked={value.isHomeVisit}
            onChange={(event) => update(key, { isHomeVisit: event.target.checked })}
            label="I also visit students' homes in this area"
          />
          <Checkbox
            name={`exact-${key}`}
            checked={value.showExactLocation}
            onChange={(event) => update(key, { showExactLocation: event.target.checked })}
            label="Show this venue's address and exact pin publicly (only for a public class hall, never your home)"
          />
          {value.showExactLocation && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Field label="Latitude">
                <TextInput
                  name={`lat-${key}`}
                  inputMode="decimal"
                  value={value.venueLat}
                  onChange={(event) => update(key, { venueLat: event.target.value })}
                />
              </Field>
              <Field label="Longitude">
                <TextInput
                  name={`lng-${key}`}
                  inputMode="decimal"
                  value={value.venueLng}
                  onChange={(event) => update(key, { venueLng: event.target.value })}
                />
              </Field>
              <Button
                type="button"
                variant="outline"
                className="col-span-2 h-10 sm:col-span-1"
                onClick={() => fillFromGeolocation(key)}
              >
                <LocateFixed aria-hidden />I am at the venue now
              </Button>
            </div>
          )}
        </fieldset>
      ))}
      <Button
        type="button"
        variant="outline"
        className="w-fit"
        onClick={() => {
          setRows((current) => [...current, { key: `l${counter}`, value: EMPTY }]);
          setCounter((count) => count + 1);
        }}
      >
        <Plus aria-hidden />
        Add a town
      </Button>
    </div>
  );
}
