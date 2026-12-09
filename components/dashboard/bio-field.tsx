"use client";

import { useState } from "react";
import { TextArea } from "@/components/forms/fields";

const GOOD_LENGTH = 300;

/** Bio box with a live character count toward the 300 characters that rank well. */
export function BioField({ defaultValue }: { defaultValue: string }) {
  const [length, setLength] = useState(defaultValue.length);
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">About you and your classes</span>
      <TextArea
        name="bio"
        rows={10}
        maxLength={3000}
        defaultValue={defaultValue}
        onChange={(event) => setLength(event.target.value.length)}
        required
      />
      <span
        className={length >= GOOD_LENGTH ? "text-xs text-primary" : "text-xs text-muted-foreground"}
      >
        {length} characters
        {length < GOOD_LENGTH ? ` · ${GOOD_LENGTH - length} more for a strong profile` : " · great"}
      </span>
      <span className="text-xs text-muted-foreground">
        Say what you teach, your results, how your classes run and who they suit. Any language is
        fine. Do not promise guaranteed results or share exam papers.
      </span>
    </label>
  );
}
