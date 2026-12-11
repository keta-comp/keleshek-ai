// Diagnostika: qaysi model tez va to'liq javob qaytaradi (kalit ochilmaydi).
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

  const prompt = "O'zbekistonda matematikaga qiziqqan o'quvchi uchun 2 ta kasb tavsiya qil, 2-3 gapda.";
  const candidates = ["gemini-flash-latest", "gemini-3.5-flash", "gemini-3.8-flash", "gemini-flash-lite-latest"];
  const results: Record<string, unknown>[] = [];
  for (const m of candidates) {
    const t0 = Date.now();
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 520 },
      }),
    });
    const ms = Date.now() - t0;
    const j = await r.json().catch(() => null);
    if (!r.ok) {
      results.push({ model: m, status: r.status, ms, err: JSON.stringify(j).slice(0, 200) });
      continue;
    }
    const text = (j?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("\n").trim();
    const usage = j?.usageMetadata ?? {};
    results.push({
      model: m, status: 200, ms,
      textLen: text.length,
      text: text.slice(0, 120),
      promptTokens: usage.promptTokenCount ?? null,
      thinkTokens: usage.thoughtsTokenCount ?? null,
      outTokens: usage.candidatesTokenCount ?? null,
    });
  }
  return new Response(JSON.stringify(results, null, 1), { headers: { ...cors, "Content-Type": "application/json" } });
});
