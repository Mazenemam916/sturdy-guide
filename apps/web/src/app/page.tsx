'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import AIWidget from '@/components/AIWidget';

export default function HomePage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.categories().then(setCategories).catch(console.error);
    api.services({ limit: 6 }).then(setServices).catch(console.error);
  }, []);

  return (
    <main className="container mx-auto px-4 py-6">
      <header className="flex justify-between items-center mb-6">
        <Link href="/" className="text-2xl font-black text-primary-900 dark:text-white">خدمات بلدي</Link>
        <nav className="flex gap-3 text-sm font-bold">
          <Link href="/explore">استكشف</Link>
          <Link href="/wasalny">وصلني</Link>
          <Link href="/orders">طلباتي</Link>
          <Link href="/provider">مقدم خدمة</Link>
          <Link href="/login">دخول</Link>
        </nav>
      </header>

      <section className="rounded-3xl bg-gradient-to-br from-primary-900 via-primary-500 to-[#142f45] text-white p-8 md:p-12 mb-8">
        <h1 className="text-3xl md:text-5xl font-black mb-4 leading-tight">
          خدمتك أقرب مما <span className="text-gold">تتخيل</span>
        </h1>
        <p className="text-lg opacity-90 mb-6 max-w-2xl">
          ابحث عن الخدمة المناسبة، اعرف مقدمها، أرسل طلبك وتابع مراحله. Mazen AI يساعدك تفهم احتياجك.
        </p>
        <form onSubmit={(e) => { e.preventDefault(); window.location.href = `/explore?q=${encodeURIComponent(search)}`; }}
          className="flex gap-2 bg-white rounded-2xl p-2 max-w-2xl">
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="مثال: محتاج دكتور أسنان في الزقازيق"
            className="flex-1 px-4 py-3 text-black outline-none" />
          <button type="submit" className="bg-primary-900 text-white px-6 py-3 rounded-xl font-bold">
            ابحث
          </button>
        </form>
      </section>

      <section className="mb-10">
        <h2 className="text-2xl font-black mb-4">تصفح حسب المجال</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {categories.map((c) => (
            <Link key={c.slug} href={`/explore?category=${c.slug}`}
              className="bg-white dark:bg-[#102321] rounded-2xl p-4 text-center border hover:border-primary-500 transition">
              <div className="text-3xl mb-2">{c.icon || '✦'}</div>
              <div className="font-bold text-sm">{c.titleAr}</div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-black mb-4">خدمات منشورة</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((s) => (
            <div key={s.id} className="bg-white dark:bg-[#102321] rounded-2xl p-5 border">
              <div className="text-lg font-black mb-2">{s.title}</div>
              <div className="text-sm text-gray-500 mb-3">{s.providerName} · {s.city}</div>
              <div className="text-primary-500 font-black mb-4">
                {s.priceFrom ? `من ${s.priceFrom} ${s.currency}` : 'السعر بالاتفاق'}
              </div>
              <Link href={`/orders/new?service=${s.id}`}
                className="block text-center bg-primary-500 text-white py-2 rounded-xl font-bold text-sm">
                اطلب الخدمة
              </Link>
            </div>
          ))}
          {services.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-500">
              لم يتم نشر خدمات بعد. سجّل كمقدم خدمة لتبدأ.
            </div>
          )}
        </div>
      </section>

      <AIWidget />
    </main>
  );
            }
