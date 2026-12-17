'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function ProviderPage() {
  const [me, setMe] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [applying, setApplying] = useState(false);
  const [form, setForm] = useState({ publicName: '', city: 'الزقازيق', bio: '' });

  useEffect(() => {
    api.categories().then(setCategories).catch(console.error);
    api.providerMe().then((p) => {
      setMe(p);
      api.providerServices().then(setServices).catch(console.error);
    }).catch(() => setMe(null));
  }, []);

  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.applyProvider(form);
      alert('تم إرسال الطلب. في انتظار اعتماد المالك.');
      location.reload();
    } catch (err: any) { alert(err.message); }
  };

  if (!me) return (
    <main className="container mx-auto px-4 py-6 max-w-2xl">
      <h1 className="text-2xl font-black mb-6">أصبح مقدم خدمة</h1>
      <form onSubmit={apply} className="bg-white dark:bg-[#102321] rounded-2xl p-6 space-y-4">
        <input value={form.publicName} onChange={(e) => setForm({ ...form, publicName: e.target.value })} required
          placeholder="اسم النشاط" className="w-full px-4 py-3 border rounded-xl" />
        <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required
          placeholder="المدينة" className="w-full px-4 py-3 border rounded-xl" />
        <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
          placeholder="نبذة عن خدمتك" className="w-full px-4 py-3 border rounded-xl h-24" />
        <button className="bg-primary-500 text-white w-full py-3 rounded-xl font-bold">إرسال للمراجعة</button>
      </form>
    </main>
  );

  return (
    <main className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-black mb-2">بوابة مقدم الخدمة</h1>
      <div className={`p-4 rounded-xl mb-6 ${me.verificationStatus === 'verified' ? 'bg-green-50' : 'bg-yellow-50'}`}>
        حالة الاعتماد: <strong>{
          me.verificationStatus === 'verified' ? '✅ معتمد' :
          me.verificationStatus === 'pending' ? '⏳ بانتظار الاعتماد' : '❌ ' + me.verificationStatus
        }</strong>
      </div>

      {me.verificationStatus === 'verified' && (
        <>
          <h2 className="text-xl font-black mb-4">إضافة خدمة</h2>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            try {
              await api.createService({
                categorySlug: fd.get('category'),
                title: fd.get('title'),
                description: fd.get('description'),
                city: fd.get('city'),
                priceFrom: fd.get('priceFrom') ? Number(fd.get('priceFrom')) : undefined,
              });
              location.reload();
            } catch (err: any) { alert(err.message); }
          }} className="bg-white dark:bg-[#102321] rounded-2xl p-6 space-y-3 mb-6">
            <select name="category" required className="w-full px-4 py-3 border rounded-xl">
              <option value="">اختر التصنيف</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.titleAr}</option>)}
            </select>
            <input name="title" placeholder="عنوان الخدمة" required className="w-full px-4 py-3 border rounded-xl" />
            <input name="city" placeholder="المدينة" required className="w-full px-4 py-3 border rounded-xl" />
            <input name="priceFrom" type="number" placeholder="السعر يبدأ من" className="w-full px-4 py-3 border rounded-xl" />
            <textarea name="description" placeholder="الوصف" className="w-full px-4 py-3 border rounded-xl h-20" />
            <button className="bg-primary-500 text-white w-full py-3 rounded-xl font-bold">نشر الخدمة</button>
          </form>

          <h2 className="text-xl font-black mb-3">خدماتي</h2>
          <div className="space-y-2">
            {services.map((s) => (
              <div key={s.id} className="bg-white dark:bg-[#102321] rounded-xl p-4 border">
                <div className="font-bold">{s.title}</div>
                <div className="text-xs text-gray-500">{s.city} · {s.categorySlug}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
                }
