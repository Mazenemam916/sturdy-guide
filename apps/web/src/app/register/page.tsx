'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.register(form);
      api.setTokens(res.accessToken, res.refreshToken);
      router.push('/orders');
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen grid place-items-center p-4">
      <form onSubmit={handle} className="w-full max-w-md bg-white dark:bg-[#102321] rounded-2xl p-8 shadow-xl">
        <h1 className="text-2xl font-black mb-6">إنشاء حساب عميل</h1>
        <div className="space-y-4">
          <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required minLength={2}
            placeholder="الاسم الكامل"
            className="w-full px-4 py-3 rounded-xl border dark:bg-[#172f2c] outline-none" />
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required
            placeholder="البريد الإلكتروني"
            className="w-full px-4 py-3 rounded-xl border dark:bg-[#172f2c] outline-none" />
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="رقم الهاتف (اختياري)"
            className="w-full px-4 py-3 rounded-xl border dark:bg-[#172f2c] outline-none" />
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            required minLength={12}
            placeholder="كلمة المرور (12 حرف على الأقل)"
            className="w-full px-4 py-3 rounded-xl border dark:bg-[#172f2c] outline-none" />
          {error && <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full bg-primary-500 text-white py-3 rounded-xl font-bold disabled:opacity-50">
            {loading ? 'جاري الإنشاء...' : 'إنشاء حساب'}
          </button>
        </div>
      </form>
    </main>
  );
          }
