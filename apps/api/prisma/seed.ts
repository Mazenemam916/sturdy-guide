import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { authenticator } from 'otplib';

const prisma = new PrismaClient();

const CATEGORIES = [
  { slug: 'doctors', titleAr: 'الأطباء والعيادات', descriptionAr: 'التخصصات والحجوزات الطبية', icon: '🩺', sortOrder: 1 },
  { slug: 'tutors', titleAr: 'المدرسون والدروس', descriptionAr: 'المراحل والمواد والدروس', icon: '📚', sortOrder: 2 },
  { slug: 'delivery', titleAr: 'وصلني والتوصيل', descriptionAr: 'المشاوير والتوصيل حسب المركبة', icon: '🚘', sortOrder: 3 },
  { slug: 'lawyers', titleAr: 'المحامون', descriptionAr: 'الاستشارات القانونية', icon: '⚖️', sortOrder: 4 },
  { slug: 'pharmacies', titleAr: 'الصيدليات', descriptionAr: 'الصيدليات والخدمات', icon: '💊', sortOrder: 5 },
  { slug: 'mobile-store', titleAr: 'متاجر الموبايلات', descriptionAr: 'الأجهزة والإكسسوارات', icon: '📱', sortOrder: 6 },
  { slug: 'car-market', titleAr: 'سوق السيارات', descriptionAr: 'بيع وشراء وتأجير', icon: '🚗', sortOrder: 7 },
  { slug: 'clothing', titleAr: 'الملابس', descriptionAr: 'متاجر الملابس', icon: '👕', sortOrder: 8 },
  { slug: 'auto-repair', titleAr: 'صيانة السيارات', descriptionAr: 'مراكز الصيانة', icon: '⚙️', sortOrder: 9 },
];

const KNOWLEDGE_DOCS = [
  {
    slug: 'how-to-order',
    title: 'كيف تطلب خدمة',
    content: `لطلب خدمة من «خدمات بلدي»:
1. ابحث عن الخدمة من الصفحة الرئيسية أو قسم «استكشف».
2. اختر الخدمة المناسبة واضغط «اطلب الخدمة».
3. أدخل التفاصيل والموعد المطلوب.
4. أرسل الطلب — سيصلك من مقدم الخدمة قبول وسعر.
5. بعد موافقتك على السعر، يبدأ التنفيذ.
6. عند الاكتمال، قيّم الخدمة.`,
    tags: ['guide', 'order'],
  },
  {
    slug: 'pricing-and-fees',
    title: 'الأسعار والرسوم',
    content: `«خدمات بلدي» تعمل بنموذج شفاف:
- السعر الذي يعرضه مقدم الخدمة معلن بالكامل.
- تُضاف رسوم خدمة المنصة بشكل معلن في الفاتورة (خدمة + رسوم منصة = إجمالي).
- لا توجد رسوم مخفية.
- السعر النهائي يُحدده مقدم الخدمة بعد قبول الطلب، ويجب أن توافق عليه قبل التنفيذ.`,
    tags: ['pricing', 'fees'],
  },
  {
    slug: 'cancellation-policy',
    title: 'سياسة الإلغاء',
    content: `يمكنك إلغاء الطلب مجانًا في الحالات التالية:
- قبل قبول مقدم الخدمة للطلب.
- قبل تأكيد السعر النهائي.
- في حال عدم بدء التنفيذ خلال المدة المتفق عليها.
بعد بدء التنفيذ، يُطبق سياسة الإلغاء الخاصة بمقدم الخدمة وتظهر في تفاصيل الخدمة.`,
    tags: ['cancellation', 'policy'],
  },
  {
    slug: 'provider-verification',
    title: 'التحقق من مقدمي الخدمات',
    content: `جميع مقدمي الخدمات يمرون بعملية تحقق:
1. تسجيل الحساب وإنشاء ملف مقدم الخدمة.
2. رفع المستندات المطلوبة.
3. مراجعة يدوية من فريق المالك.
4. بعد الاعتماد، يظهر شعار «معتمد» على الخدمات.
مقدم الخدمة غير المعتمد لا يستطيع نشر خدمات أو استقبال طلبات.`,
    tags: ['provider', 'verification', 'trust'],
  },
];

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Categories
  for (const c of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { titleAr: c.titleAr, descriptionAr: c.descriptionAr, icon: c.icon, sortOrder: c.sortOrder },
      create: c,
    });
  }
  console.log(`✅ ${CATEGORIES.length} categories`);

  // 2. Knowledge docs (RAG)
  for (const d of KNOWLEDGE_DOCS) {
    await prisma.knowledgeDoc.upsert({
      where: { slug: d.slug },
      update: { title: d.title, content: d.content, tags: d.tags },
      create: d,
    });
  }
  console.log(`✅ ${KNOWLEDGE_DOCS.length} knowledge docs`);

  // 3. Owner account (only if not exists)
  const ownerEmail = process.env.OWNER_EMAIL || 'owner@mazen.local';
  const existing = await prisma.user.findUnique({ where: { email: ownerEmail } });
  if (!existing) {
    const password = process.env.OWNER_PASSWORD || 'ChangeMeNow!2025';
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4,
    });
    const totpSecret = authenticator.generateSecret();
    const totpBackupCodes = Array.from({ length: 10 }, () =>
      Math.random().toString(36).substring(2, 10).toUpperCase()
    );

    await prisma.user.create({
      data: {
        email: ownerEmail,
        passwordHash,
        fullName: 'مالك المنصة',
        role: 'owner',
        emailVerified: true,
        totpSecret,
        totpEnabled: true,
        totpBackupCodes,
      },
    });

    console.log('═══════════════════════════════════════════════════');
    console.log('👑 OWNER ACCOUNT CREATED — SAVE THESE CREDENTIALS:');
    console.log(`   Email:    ${ownerEmail}`);
    console.log(`   Password: ${password}`);
    console.log(`   TOTP Secret: ${totpSecret}`);
    console.log('   Add to Authenticator app: ' + authenticator.keyuri(ownerEmail, 'MazenPlatform', totpSecret));
    console.log('   Backup codes: ' + totpBackupCodes.join(', '));
    console.log('═══════════════════════════════════════════════════');
  } else {
    console.log('ℹ️  Owner account already exists.');
  }

  // 4. Feature flags
  const flags = [
    { key: 'ai_chat', enabled: true, description: 'Mazen AI chat widget' },
    { key: 'payments_live', enabled: false, description: 'Paymob live payments (off until configured)' },
    { key: 'provider_registration', enabled: true, description: 'Allow new provider applications' },
    { key: 'wasalny_live', enabled: false, description: 'Live ride tracking (needs maps API)' },
  ];
  for (const f of flags) {
    await prisma.featureFlag.upsert({ where: { key: f.key }, update: {}, create: f });
  }
  console.log(`✅ ${flags.length} feature flags`);

  console.log('🎉 Seed complete!');
}

main().catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
