// supabaseClient.ts
// The connection to Supabase (sign-in and database). Only src/accounts/ uses it.
// The address and "publishable" key are meant to be public; the database rules in
// supabase/schema.sql are what protect the data. Never put a secret key here.

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://tolyalxgzdhiwedrbetu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_U7c1dEkI_QUyMmV2SHic4A_8d2L9vLQ";

// The one shared connection. It keeps the sign-in token in this browser by itself.
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  // "pkce" returns from Google with a one-time code in "?code=", leaving our "#/" addresses alone.
  auth: { flowType: "pkce" },
});
