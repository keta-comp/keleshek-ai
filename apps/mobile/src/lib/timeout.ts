/**
 * So'rov javob bermasa kutib qolmaslik uchun.
 *
 * Haqiqiy qurilmada kuzatildi: hisob o'chirilgandan keyin `auth.signUp`
 * umuman qaytmadi va tugma cheksiz aylanib qoldi. Bunday holatda
 * foydalanuvchiga ochiq xato ko'rsatiladi.
 */
export const TIMEOUT_MESSAGE = 'Amal bajarilmadi — ulanish sekin. Qayta urinib ko‘ring.';

export async function withTimeout<T>(promise: PromiseLike<T>, fallback: T, ms = 20000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const guard = new Promise<T>(resolve => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  try {
    return await Promise.race([promise, guard]);
  } finally {
    clearTimeout(timer);
  }
}
