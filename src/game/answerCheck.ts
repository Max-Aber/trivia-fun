// answerCheck.ts
// Decides whether a typed answer counts as correct.
// normalise() is also used by the question build step to spot wrong options that equal the answer.

// Makes two answers comparable: lowercase, no accents, "&" as "and", no punctuation,
// single spaces, and no leading "the", "a" or "an".
export function normalise(text: string): string {
  const withoutAccents = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const withAnd = withoutAccents.replace(/&/g, " and ");
  const withoutPunctuation = withAnd.replace(/[^\p{L}\p{N}\s]/gu, "");
  const singleSpaced = withoutPunctuation.replace(/\s+/g, " ").trim();
  return singleSpaced.replace(/^(the|a|an) /, "");
}
