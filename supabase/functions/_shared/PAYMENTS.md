# To'lov provayderlari — sozlash qo'llanmasi

Kod: `supabase/functions/_shared/paymentAdapters.ts` (adapterlar),
`payment-init` (niyat + yo'naltirish), `payment-webhook` (provayder tasdigi).

**Holat (halol):** adapterlar ochiq hujjatlarga asoslangan, lekin birorta
haqiqiy provayder hisobi bilan sinab ko'rilmagan — kalitlar yo'q. Kalit
bo'lmagan muhitda `payment-init` `no_provider` qaytaradi, to'lov qatori
`pending` + `is_test=true` holicha qoladi va **hech qanday premium kirish
ochilmaydi**. Soxta "to'lov o'tdi" javobi yo'q.

## 1. Supabase muhiti (Edge Function secrets)

| O'zgaruvchi | Majburiy | Izoh |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | ha | Avtomatik beriladi; webhook tasdiqni service_role bilan yozadi |
| `SITE_ORIGIN` | ha | CORS: `https://keleshek-ai.uz` |
| `PAYMENT_PROVIDER` | yo'q | Standart provayder (`payme`/`click`/`uzum`) |
| `PAYMENTS_LIVE` | yo'q | `true` bo'lsa tasdiqlangan to'lovlar `is_test=false` ga o'tadi. Demo/sandbkda **o'chiq** qoldiring |

## 2. Provayder kalitlari

| Provayder | Majburiy | Ixtiyoriy (standart) |
| --- | --- | --- |
| Payme | `PAYME_MERCHANT_ID`, `PAYME_SECRET_KEY` | `PAYME_API_URL` (`https://merchant.payme.uz/api/merchants/checkouts`), `PAYME_RETURN_URL`, `PAYME_AMOUNT_UNIT` (`tiyin`) |
| Click | `CLICK_PROJECT_ID`, `CLICK_SERVICE_ID`, `CLICK_SECRET_KEY` | `CLICK_LANDING_URL`, `CLICK_RETURN_URL`, `CLICK_AMOUNT_UNIT` (`tiyin`) |
| Uzum | `UZUM_CLIENT_ID`, `UZUM_CLIENT_SECRET`, `UZUM_CALLBACK_SECRET` | `UZUM_API_URL` (`https://checkout.uzum.uz/api/v1`), `UZUM_SUCCESS_URL`, `UZUM_FAIL_URL` |

Uchala provayderda ham pullik o'zgaruvchilar **faqat serverda** turadi —
brauzerga hech qanday `VITE_*` kalit tushmaydi (frontend uchun yagona kalit
`VITE_PAYMENT_PROVIDER`, u faqat tugma matnini belgilaydi).

## 3. Webhook manzillari va tekshiruv

```
POST https://<project>.supabase.co/functions/v1/payment-webhook?provider=payme
POST .../payment-webhook?provider=click
POST .../payment-webhook?provider=uzum
```

* `provider` parametrini yubormasangiz ham kanal jism/imzo shaklidan aniqlanadi.
* Tekshiruv: Payme — HTTP Basic (parol = `PAYME_SECRET_KEY`), Click — MD5 imzo
  (`CLICK_SECRET_KEY`), Uzum — `X-Signature: sha256=<HMAC(xom jism, UZUM_CALLBACK_SECRET)>`.
* Imzo o'tmasa: javob provayder tilida xato, `payments` qatoriga TEKMAYDI.
* Function `verify_jwt=off` bilan deploy qilinadi (provayderda Supabase token'i
  yo'q). Himoya — imzo + bazadagi `billing_record_payment_event` rol tekshiruvi.

Deploy:

```bash
supabase functions deploy payment-init --no-verify-jwt
supabase functions deploy payment-webhook --no-verify-jwt
```

## 4. Birinchi sinov ro'yxati (kalit kelgach)

1. **Summa birligi.** Payme/Click hujjatlarida `amount` tiyin, Uzumda so'm.
   Har bir hisob uchun `*_AMOUNT_UNIT` ni tekshiring: 19000 so'mlik to'lov
   `payments.amount = 19000` bo'lib tushishi kerak (adapter `round(x/100)`).
2. **Click imzo ketma-ketligi.** Imzo yagona joyda yig'iladi
   (`clickSignature([...])`) — hisobingizning API versiyasidagi
   `protect_params` ro'yxati bilan solishtiring.
3. **Transaksiya maydoni nomi.** Payme `account.id`, Click `order_id`,
   Uzum `payment_no` — bizning `payments.id` (UUID) shu maydonda qaytadi.
4. **Qaytarish (refund).** Webhook qaytarishni faqat QAYD ETADI va adminni
   xabardor qiladi; balansni `refund_issue` (admin amali) o'zgartiradi —
   kiruvchi HTTP so'rov pulni kamaytira olmaydi.
5. **Test rejimi.** `PAYMENTS_LIVE` o'chiq holatda qatorlar `is_test=true`
   qoladi; haqiqiy pullikka o'tishdan oldin buni tasdiqingiz bilan yoqing.

## 5. Sinov

```bash
node local-stack/payment-functions-test.mjs   # 69 tekshiruv, soxta kalitlar
node local-stack/monetization-test.mjs        # 123 tekshiruv, moliyaviy chegara
```

Ikkalasi ham `local-stack/pgdata-*` katalogini **noldan** yaratadi va
`running.close()` bilan toza yopadi — ishlayotgan stack bazasiga tegmaydi.
