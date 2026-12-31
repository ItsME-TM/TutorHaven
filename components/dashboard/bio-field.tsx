"use client";

import { useState } from "react";
import { Field, TextArea } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { BIO_ANSWER_MAX, BIO_GOAL, BIO_MAX, BIO_QUESTIONS, composeBio } from "@/lib/bio";

/**
 * The bio. A tutor without one answers three short questions, which are joined
 * into a bio; they can switch to one text box at any time. A live count shows
 * how far they are from the 300 characters a profile needs.
 */
export function BioField({ defaultValue }: { defaultValue: string }) {
  const [answers, setAnswers] = useState<string[]>(() => BIO_QUESTIONS.map(() => ""));
  const [text, setText] = useState(defaultValue);
  const [asking, setAsking] = useState(defaultValue.trim() === "");
  const bio = asking ? composeBio(answers) : text;

  if (asking) {
    return (
      <div className="flex flex-col gap-4">
        <input type="hidden" name="bio" value={bio} />
        {BIO_QUESTIONS.map((question, index) => (
          <Field key={question.label} label={question.label} hint={question.hint}>
            <TextArea
              rows={3}
              className="min-h-20"
              maxLength={BIO_ANSWER_MAX}
              value={answers[index]}
              onChange={(event) =>
                setAnswers(answers.map((old, at) => (at === index ? event.target.value : old)))
              }
            />
          </Field>
        ))}
        <BioCount length={bio.length} />
        <Button
          type="button"
          variant="link"
          className="h-auto w-fit p-0"
          onClick={() => {
            setText(bio);
            setAsking(false);
          }}
        >
          {bio === "" ? "Write it in one box instead" : "See and edit it as one text"}
        </Button>
      </div>
    );
  }

  return (
    <Field
      label="About you and your classes"
      hint="Any language is fine. Do not promise guaranteed results or share exam papers."
    >
      <TextArea
        name="bio"
        rows={10}
        maxLength={BIO_MAX}
        value={text}
        onChange={(event) => setText(event.target.value)}
        required
      />
      <BioCount length={text.trim().length} />
    </Field>
  );
}

function BioCount({ length }: { length: number }) {
  const enough = length >= BIO_GOAL;
  return (
    <span className={enough ? "text-xs text-primary" : "text-xs text-muted-foreground"}>
      {enough
        ? `${length} characters · long enough`
        : `${length} of ${BIO_GOAL} characters · ${BIO_GOAL - length} to go`}
    </span>
  );
}
