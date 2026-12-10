
## Lokal stack (maʼlumotlar bazasi)

`node local-stack/cli.mjs start` — PGlite ustida PostgREST-ga oʻxshash HTTP shim
(`http://127.0.0.1:54321`, port `KELESHEK_STACK_PORT` bilan oʻzgartiriladi).

- Server **uzoq muddatli** jarayon sifatida ishga tushiriladi. Uni `run_in_background`
  orqali qoʻyganingizda **timeout kamida 7200000 ms** (2 soat) bering: default 600000 ms
  oʻtgach Bash serverni oʻldiradi va ilova boʻsh maʼlumot qaytaradi.
- `migrate`, `sql`, `admin`, `stats` buyruqlari xuddi shu `pgdata` katalogini ochadi —
  ularni ishga tushirishdan **oldin serverni toʻxtating** (ikki yozuvchi xavfi).
- `db:audit` (`local-stack/policy-audit.mjs`) ham shu ogohlantirishga boʻysunadi: u
  `pgdata` nusxasini ochadi, lekin server yozayotgan paytdagi nusxa nomuvofiq boʻlib,
  PGlite `mutex already locked` / `Aborted()` bilan qulaydi. Serverni toʻxtating →
  audit → serverni qayta ishga tushiring.
