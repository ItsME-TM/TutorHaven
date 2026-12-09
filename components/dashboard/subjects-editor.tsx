"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Checkbox, Select } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import type { Level, Subject } from "@/lib/data/types";

type Row = { key: string; subjectId: number | null; levelIds: number[] };

/** One row per subject, with a checkbox for each grade or exam. */
export function SubjectsEditor({
  subjects,
  levels,
  initial,
}: {
  subjects: Subject[];
  levels: Level[];
  initial: { subjectId: number; levelIds: number[] }[];
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    initial.length > 0
      ? initial.map((item, index) => ({ key: `r${index}`, ...item }))
      : [{ key: "r0", subjectId: null, levelIds: [] }],
  );
  const [counter, setCounter] = useState(rows.length);

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row) => (
        <fieldset
          key={row.key}
          className="flex flex-col gap-3 rounded-lg border bg-background/60 p-3"
        >
          <input type="hidden" name="row" value={row.key} />
          <div className="flex items-end gap-2">
            <label className="flex flex-1 flex-col gap-1.5 text-sm">
              <span className="font-medium">Subject</span>
              <Select name={`subject-${row.key}`} defaultValue={row.subjectId ?? ""} required>
                <option value="">Choose a subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.nameEn}
                  </option>
                ))}
              </Select>
            </label>
            {rows.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label="Remove this subject"
                onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
              >
                <Trash2 aria-hidden />
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {levels.map((level) => (
              <Checkbox
                key={level.id}
                name={`levels-${row.key}`}
                value={level.id}
                defaultChecked={row.levelIds.includes(level.id)}
                label={level.nameEn}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <Button
        type="button"
        variant="outline"
        className="w-fit"
        onClick={() => {
          setRows((current) => [...current, { key: `r${counter}`, subjectId: null, levelIds: [] }]);
          setCounter((value) => value + 1);
        }}
      >
        <Plus aria-hidden />
        Add another subject
      </Button>
    </div>
  );
}
