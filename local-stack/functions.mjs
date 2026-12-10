import { existsSync, readdirSync } from 'node:fs';
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FUNCTIONS_DIR = join(HERE, '..', 'supabase', 'functions');

register('./loader.mjs', import.meta.url);

/**
 * supabase/functions/* dagi haqiqiy Edge Function kodini Node'da ishga tushiradi.
 * Maqsad: lokal stack bilan bulutda BIR XIL kod ishlaydi — funksiya shu
 * fayllarning o'zi Supabase'ga deploy qilinadi.
 */
export async function loadFunctions({ env = {} } = {}) {
  const handlers = new Map();
  const missing = [];

  for (const dirName of readdirSync(FUNCTIONS_DIR)) {
    const entry = join(FUNCTIONS_DIR, dirName, 'index.ts');
    if (!existsSync(entry)) continue;

    let handler = null;
    const previous = globalThis.Deno;
    globalThis.Deno = {
      env: { get: key => env[key] ?? process.env[key] ?? undefined },
      serve: fn => {
        handler = fn;
      },
    };
    try {
      await import(pathToFileURL(entry).href);
      if (handler) handlers.set(dirName, handler);
      else missing.push(`${dirName}: Deno.serve chaqirilmadi`);
    } catch (error) {
      missing.push(`${dirName}: ${error.message}`);
    } finally {
      globalThis.Deno = previous;
    }
  }

  return { handlers, missing };
}

export async function runFunction(handlers, name, req) {
  const handler = handlers.get(name);
  if (!handler) {
    return new Response(
      JSON.stringify({ error: `Edge Function “${name}” lokal muhitda topilmadi yoki yuklanmadi` }),
      { status: 501, headers: { 'content-type': 'application/json' } }
    );
  }
  return handler(req);
}
