/**
 * Metro statik resurs importlari uchun tur e'loni.
 * Native tomonda rasm importi `require()` natijasi bilan bir xil — asset
 * identifikatori (son), shuning uchun `expo-image` `source`iga to'g'ri keladi.
 */
declare module '*.png' {
  const source: number;
  export default source;
}

declare module '*.webp' {
  const source: number;
  export default source;
}

declare module '*.jpg' {
  const source: number;
  export default source;
}
