"""
AWS SigV4 imzosi uchun MUSTAQIL etalon: botocore (AWS rasmiy mijoz kutubxonasi)
bilan bir xil so'rovlar imzolanadi va natija JSON bo'lib chiqariladi.

    python scripts/oracle_sig_ref.py > .cache/sig-ref.json

Node tomoni (`scripts/verify-objectstore-signature.mjs`) xuddi shu
kirishlardan imzo hisoblab, ularni solishtiradi. Maqsad — `objectStore.mjs`
qo'lda yozilgan imzo mantig'i AWS/Boto implementatsiyasi bilan aynan bir
natija berishini isbotlash (Oracle S3-uyg'un API SigV4 kutadi).
"""
import datetime
import json
import sys
import types
import urllib.parse

import botocore.auth
from botocore.awsrequest import AWSRequest
from botocore.credentials import Credentials

# Test sanasi qotirilgan — ikkala tomon ham shu vaqtdan foydalanadi.
FIXED = datetime.datetime(2026, 12, 19, 2, 15, 30)


class _FrozenDateTime(datetime.datetime):
    @classmethod
    def utcnow(cls):
        return FIXED

    @classmethod
    def now(cls, tz=None):
        return FIXED if tz is None else FIXED.replace(tzinfo=tz)


# botocore `datetime.datetime.utcnow()` chaqiradi, shuning uchun modul
# o'rniga `datetime` atributi bo'lgan obyekt qo'yiladi.
botocore.auth.datetime = types.SimpleNamespace(datetime=_FrozenDateTime)

ENDPOINT = "https://axsmns.compat.objectstorage.eu-frankfurt-1.oraclecloud.com"
REGION = "eu-frankfurt-1"
BUCKET = "keleshek-videos"
AK = "AKIAEXAMPLEEXAMPLE1234"
SK = "wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY"

CREDS = Credentials(AK, SK, None)

XML_BODY = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    "<CompleteMultipartUpload>"
    "<Part><PartNumber>1</PartNumber><ETag>&quot;aaa&quot;</ETag></Part>"
    "</CompleteMultipartUpload>"
)


def sign(method, key, query=None, body=None, headers=None, expires=None):
    path = "/%s/%s" % (BUCKET, key.lstrip("/"))
    url = ENDPOINT + urllib.parse.quote(path)
    if query:
        url += "?" + urllib.parse.urlencode(query)
    req = AWSRequest(method=method, url=url, data=body, headers=headers or {})
    # botocore sanasi `request.context['timestamp']`dan oladi — qotirilgan
    # qiymat berilsa, ikkala tomon bir xil `X-Amz-Date` bilan imzolaydi.
    req.context["timestamp"] = FIXED.strftime("%Y%m%dT%H%M%SZ")
    if expires is None:
        # S3SigV4Auth — `x-amz-content-sha256` ham imzolangan ro'yxatga kiradi
        # (bizning implementatsiya ham shunday qiladi).
        botocore.auth.S3SigV4Auth(CREDS, "s3", REGION).add_auth(req)
        return {
            "authorization": req.headers.get("Authorization"),
            "amz_date": req.headers.get("X-Amz-Date"),
            "payload_hash": req.headers.get("X-Amz-Content-Sha256"),
            # Kanonik YO'L ham solishtiriladi: imzo yo‘lning kodlangan
            # ko‘rinishi bilan hisoblanadi, shuning uchun yuboriladigan URL
            # shu bilan bir xil bo‘lishi shart.
            "url": req.url,
        }
    # S3SigV4QueryAuth — presigned URL uchun kanonik payload `UNSIGNED-PAYLOAD`
    # (oddiy SigV4QueryAuth tanasiz jismning hashini ishlatadi, S3 emas).
    botocore.auth.S3SigV4QueryAuth(CREDS, "s3", REGION, expires=expires).add_auth(req)
    q = urllib.parse.parse_qs(urllib.parse.urlparse(req.url).query)
    return {
        "presign_signature": q.get("X-Amz-Signature", [None])[0],
        "amz_date": q.get("X-Amz-Date", [None])[0],
        "signed_headers": q.get("X-Amz-SignedHeaders", [None])[0],
        "expires": q.get("X-Amz-Expires", [None])[0],
        "url": req.url,
    }


CASES = [
    ("get-obj", lambda: sign("GET", "videos/2026/dars-01.mp4")),
    ("put-obj", lambda: sign("PUT", "videos/2026/dars-01.mp4", body=b"hello",
                             headers={"Content-Type": "video/mp4"})),
    ("mp-create", lambda: sign("POST", "videos/2026/dars-01.mp4", query={"uploads": ""},
                               body=b"", headers={"Content-Type": "video/mp4"})),
    ("mp-complete", lambda: sign("POST", "videos/2026/dars-01.mp4",
                                 query={"uploadId": "7xQ~abc/123"}, body=XML_BODY.encode(),
                                 headers={"Content-Type": "application/xml"})),
    ("delete-obj", lambda: sign("DELETE", "videos/2026/dars-01.mp4", body=b"")),
    ("get-weird-key", lambda: sign("GET", "videos/20 26/файл (1).mp4")),
    ("presign-get", lambda: sign("GET", "videos/2026/dars-01.mp4", expires=3600,
                                 query={"response-content-disposition":
                                        'attachment; filename="dars 01.mp4"'})),
    ("presign-part", lambda: sign("PUT", "videos/2026/dars-01.mp4", expires=900,
                                  query={"uploadId": "7xQ~abc/123", "partNumber": "3"})),
    ("presign-plain", lambda: sign("GET", "videos/2026/dars-01.mp4", expires=600)),
]

out = {}
for name, fn in CASES:
    try:
        out[name] = fn()
    except Exception as exc:  # noqa: BLE001
        out[name] = {"error": "%s: %s" % (type(exc).__name__, exc)}

json.dump({"region": REGION, "endpoint": ENDPOINT, "bucket": BUCKET,
           "access_key": AK, "secret_key": SK, "cases": out}, sys.stdout, indent=1)
