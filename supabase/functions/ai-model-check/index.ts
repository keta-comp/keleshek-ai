// Diagnostika: kalit ko'rgan modellar ro'yxati (faqat nomlar qaytadi, kalit
// ochilmaydi). Ishga tushirilgach o'chiriladi.
Deno.serve(async (req: Request) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth) return new Response(JSON.stringify({ error: "auth required" }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });

  const key = Deno.env.get("GEMINI_API_KEY") ?? "";
  if (!key) return new Response(JSON.stringify({ error: "GEMINI_API_KEY yoq" }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });

  const out: Record<string, unknown> = {};
  const r1 = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
    headers: { "x-goog-api-key": key },
  });
  const t1 = await r1.text();
  out.list_status = r1.status;
  try {
    const j = JSON.parse(t1);
    out.models = (j.models ?? []).map((m: { name?: string }) => m.name ?? "").filter((n: string) => /flash|pro|gemini/i.test(n)).slice(0, 40);
  } catch {
    out.list_body = t1.slice(0, 300);
  }

  const candidates = ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-flash-lite"];
  const probes: Record<string, number> = {};
  for (const m of candidates) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "ping" }] }], generationConfig: { maxOutputTokens: 8 } }),
    });
    if (!r.ok) probes[m] = r.status;
    else {
      probes[m] = 200;
      break;
    }
  }
  out.probes = probes;
  return new Response(JSON.stringify(out), { headers: { ...cors, "Content-Type": "application/json" } });
});
