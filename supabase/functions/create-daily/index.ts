// create-daily: a Supabase Edge Function (runs on Supabase's servers, not in the browser).
// The first player of a day calls it; it asks The Trivia API for candidate questions and hands
// them to the database, which picks and saves that day's 10. Calling it again changes nothing.
// Setup: README.md "Daily Challenge". The secret key comes from Supabase; never write it here.

const API_URL = "https://the-trivia-api.com/v2/questions";
// Spare questions, in case some were used on an earlier day.
const CANDIDATES_PER_DIFFICULTY = 20;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const API_TIMEOUT_MS = 8000;
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

declare const Deno: {
  env: { get: (name: string) => string | undefined };
  serve: (handler: (request: Request) => Promise<Response>) => void;
};

interface ApiQuestion {
  id: string;
  category: string;
  difficulty: string;
  question: { text: string };
  correctAnswer: string;
  incorrectAnswers: string[];
  explanation?: string;
}

// Calls one database function with the secret key.
async function callDatabase(name: string, body: unknown): Promise<unknown> {
  const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  const secretKey = keys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const headers: Record<string, string> = { apikey: secretKey, "Content-Type": "application/json" };
  // Old-style keys are tokens and must also be sent this way.
  if (secretKey.startsWith("ey")) {
    headers.Authorization = `Bearer ${secretKey}`;
  }
  const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${name} failed: ${response.status} ${await response.text()}`);
  }
  const text = await response.text();
  return text === "" ? null : JSON.parse(text);
}

// Random questions of one difficulty, in the shape the database expects.
async function fetchCandidates(difficulty: string) {
  const url = `${API_URL}?limit=${CANDIDATES_PER_DIFFICULTY}&difficulties=${difficulty}&types=text_choice`;
  const response = await fetch(url, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`The Trivia API answered ${response.status}`);
  }
  const questions = (await response.json()) as ApiQuestion[];
  return questions.map((item) => ({
    id: item.id,
    text: item.question.text,
    category: item.category,
    difficulty: item.difficulty,
    correct: item.correctAnswer,
    wrong: item.incorrectAnswers.slice(0, 3),
    explanation: (item.explanation ?? "").length <= 500 ? (item.explanation ?? "") : "",
  }));
}

// A small JSON reply that browsers on our site may read.
function reply(status: number, body: unknown): Response {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

// The request handler: { "date": "YYYY-MM-DD" }.
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }
  try {
    const { date } = await request.json();
    if (typeof date !== "string" || !DATE_PATTERN.test(date)) {
      return reply(400, { error: "bad date" });
    }
    if ((await callDatabase("daily_set_exists", { d: date })) === true) {
      return reply(200, { ready: true });
    }
    const batches = await Promise.all(["easy", "medium", "hard"].map(fetchCandidates));
    // The database refuses dates that are not "today" somewhere.
    await callDatabase("save_daily_set", { d: date, candidates: batches.flat() });
    return reply(200, { ready: true });
  } catch {
    return reply(502, { error: "could not create the quiz" });
  }
});
