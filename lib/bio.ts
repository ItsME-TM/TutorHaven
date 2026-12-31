/** Bio length that ranks well and that a profile needs before review. */
export const BIO_GOAL = 300;
export const BIO_MAX = 3000;

/** Three short questions a new tutor answers instead of facing an empty box. */
export const BIO_QUESTIONS = [
  {
    label: "Who do you teach?",
    hint: "Grades, subjects and medium, e.g. “I teach O/L and A/L Physics in Sinhala medium, for students starting from the basics.”",
  },
  {
    label: "How do your classes run?",
    hint: "Group size, notes, past papers, online lessons, e.g. “Classes are 15 students at most, with printed notes and a past paper every week.”",
  },
  {
    label: "What do you bring as a teacher?",
    hint: "Experience, training and how past students did. Do not promise results.",
  },
] as const;

/** Each answer gets an equal share of the bio, leaving room for full stops and blank lines. */
export const BIO_ANSWER_MAX = Math.floor(BIO_MAX / BIO_QUESTIONS.length) - 5;

const ENDS_WITHOUT_STOP = /[\p{L}\p{M}\p{N})]$/u;

/** Joins the answers into one bio, a paragraph each. Works for text in any language. */
export function composeBio(answers: string[]): string {
  return answers
    .map((answer) => answer.trim())
    .filter((answer) => answer !== "")
    .map((answer) => (ENDS_WITHOUT_STOP.test(answer) ? `${answer}.` : answer))
    .join("\n\n");
}
