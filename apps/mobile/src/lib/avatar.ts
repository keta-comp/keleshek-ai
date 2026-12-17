/**
 * Profil rasmini tanlash, kichraytirish va Supabase Storage'ga yuklash.
 *
 * Bucket `avatars`, yo'l `<uid>/avatar.jpg` — vebdagi `src/pages/Settings.tsx`
 * bilan bir xil, shuning uchun rasm ikki tomonda ham ko'rinadi. Hisob
 * o'chirilganda `purgeOwnFiles()` (`src/lib/account.ts`) shu papkani ham ketkazadi.
 *
 * Kamera ishlatilmaydi: galereya tanlagichi Android 13+ tizim tanlagichiga
 * tayanadi, eski versiyalarda `ACTION_OPEN_DOCUMENT` o'zi ruxsat so'raydi.
 * Shuning uchun ilova CAMERA yoki READ_MEDIA_IMAGES e'lon qilmaydi
 * (qarang app.json: `cameraPermission: false`).
 */
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

/** Yuklanadigan rasmning eng katta tomoni — avatar uchun 512 px yetarli. */
const SIDE = 512;
const COMPRESS = 0.82;

export type AvatarFailure = 'cancelled' | 'empty' | 'upload' | 'save' | 'read-back';

async function toSquareJpeg(uri: string): Promise<ArrayBuffer> {
  const ctx = ImageManipulator.manipulate(uri);
  ctx.resize({ width: SIDE, height: SIDE });
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: COMPRESS });
  const bytes = await new File(saved.uri).bytes();
  ctx.release();
  image.release();
  // storage-js hujjati: React Native'da Blob/File/FormData ishlamaydi,
  // ArrayBuffer yuboriladi.
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/**
 * Rasm tanlaydi va `profiles.avatar_url`ni yangilaydi.
 * Muvaffaqiyat — yangi `avatar_url`; `cancelled` foydalanuvchi chiqib ketgani.
 */
export async function uploadAvatar(
  userId: string,
): Promise<{ ok: true; url: string } | { ok: false; error: AvatarFailure }> {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.9,
  }).catch(() => null);
  if (!picked || picked.canceled || !picked.assets?.length) return { ok: false, error: 'cancelled' };

  const buffer = await toSquareJpeg(picked.assets[0].uri).catch(() => null);
  if (!buffer || buffer.byteLength === 0) return { ok: false, error: 'empty' };

  const path = `${userId}/avatar.jpg`;
  const { error: upError } = await supabase.storage
    .from('avatars')
    .upload(path, buffer, { contentType: 'image/jpeg', upsert: true });
  if (upError) return { ok: false, error: 'upload' };

  const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  const { error: saveError } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId);
  if (saveError) return { ok: false, error: 'save' };

  // RLS yozuvni jim yeb qo'yishi mumkin (xato qaytmaydi) — qayta o'qib
  // tasdiqlamay turib «saqlandi» demaymiz.
  const { data: row } = await supabase.from('profiles').select('avatar_url').eq('id', userId).maybeSingle();
  if (row?.avatar_url !== url) return { ok: false, error: 'read-back' };
  return { ok: true, url };
}

/** Rasmni o'chiradi: fayl ham, ustun ham — profil yana qalpoq logoga qaytadi. */
export async function removeAvatar(userId: string): Promise<boolean> {
  await supabase.storage.from('avatars').remove([`${userId}/avatar.jpg`]).catch(() => undefined);
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', userId);
  if (error) return false;
  const { data } = await supabase.from('profiles').select('avatar_url').eq('id', userId).maybeSingle();
  return !data?.avatar_url;
}
