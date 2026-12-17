# خدمات بلدي | Mazen AI — Platform

منصة خدمات محلية + مساعد ذكي (Mazen AI) — مصر أولًا.

## المتطلبات

- Node.js 20+
- pnpm 9+
- Docker Desktop
- Python 3.12+ (للـAI service)
- Anthropic API key (اختياري — بدونه AI يعمل بدون LLM)

## التشغيل السريع

```bash
# 1. تثبيت الاعتماديات
pnpm install

# 2. ارفع خدمات الـinfra (PostgreSQL + Redis + MinIO)
pnpm db:up

# 3. انسخ ملفات البيئة
cp apps/api/.env.example apps/api/.env
cp apps/ai/.env.example apps/ai/.env
cp apps/web/.env.example apps/web/.env.local

# 4. اضبط أسرار JWT (استخدم openssl rand -base64 64)
#    وعدّل apps/api/.env يدويًا

# 5. Migrations + Seeds
pnpm db:migrate
pnpm db:seed
```

**مهم**: بعد `db:seed` هيظهر في الـterminal:
- بيانات دخول المالك (Email + Password)
- TOTP Secret → أضفه في Google Authenticator
- Backup codes → احفظهم

## التشغيل

في 3 terminals منفصلة:

**Terminal 1 — API (NestJS):**
```bash
cd apps/api && pnpm dev
# → http://localhost:4000/api/v1
# → Swagger: http://localhost:4000/api/docs
```

**Terminal 2 — AI Service:**
```bash
cd apps/ai
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# → http://localhost:8000
```

**Terminal 3 — Frontend (Next.js):**
```bash
cd apps/web && pnpm dev
# → http://localhost:3000
```

## أوامر مفيدة

```bash
pnpm db:studio    # Prisma Studio (تصفح قاعدة البيانات)
pnpm db:migrate   # Migration جديدة بعد تعديل schema.prisma
pnpm db:seed      # إعادة الـseeds (آمن مع upsert)
pnpm db:down      # إيقاف الـcontainers
```

## حسابات الدخول

### المالك (Owner)
- **الدخول**: من `/login` → أدخل Email + Password + TOTP code
- **بعد الدخول**: توجيه تلقائي إلى `/owner`
- **تحذير**: المسار محمي من الخادم (`OwnerGuard`) — لا يمكن تجاوزه من الـclient

### عميل عادي
- سجّل من `/register` → يُنشأ كـ`customer`
- **لا يمكن** أن يصبح owner أو admin من الـAPI

### مقدم خدمة
- سجّل عادي ثم اذهب إلى `/provider`
- املأ طلب الاعتماد
- انتظر اعتماد المالك من `/owner` → «الاعتمادات»
- بعد الاعتماد → يمكن نشر الخدمات

## بنية المشروع

```
mazen-platform/
├── apps/
│   ├── api/          # NestJS + Prisma + PostgreSQL
│   │   ├── prisma/   # Schema + Seeds
│   │   └── src/
│   │       ├── auth/       # Register, Login, 2FA, Refresh
│   │       ├── catalog/    # Categories + Services
│   │       ├── orders/     # Order state machine
│   │       ├── providers/  # Provider profiles
│   │       └── owner/      # Owner-only endpoints
│   ├── ai/           # FastAPI + Anthropic + RAG
│   └── web/          # Next.js 15 + Tailwind
│       ├── src/app/        # Pages (App Router)
│       ├── src/components/ # Reusable components
│       └── public/         # PWA assets
└── infra/            # Docker compose
```

## الأمان

- ✅ كلمات المرور: Argon2id
- ✅ JWT: Access 15m + Refresh 30d rotation
- ✅ Refresh tokens: hashed في DB، revocable
- ✅ 2FA إجباري لـOWNER/ADMIN
- ✅ Owner endpoints: `OwnerGuard` server-side
- ✅ Validation: `class-validator` + `whitelist: true`
- ✅ CORS محدّد بدقة
- ✅ Rate limiting (ThrottlerModule)
- ✅ Audit logs لكل عملية حساسة
- ✅ Object-level authorization في Orders
