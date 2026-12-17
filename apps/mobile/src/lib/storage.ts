/**
 * Supabase sessiyasi va til tanlovi qurilmada saqlanishi kerak. Expo SDK 58'da
 * `expo-sqlite` sinxron `localStorage` beradi — web kodidagi `localStorage`
 * ishlashlari shu bilan bir xil interfeysga tushadi. Import ketma-ketligi
 * muhim: bu fayl har qanday saqlagichni o'rnatishdan OLDIN yuklanishi kerak.
 */
import 'expo-sqlite/localStorage/install';

export const storage = globalThis.localStorage;
