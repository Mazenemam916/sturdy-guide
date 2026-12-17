'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login({ email, password, totpCode: totpCode || undefined });
      api.setTokens(res.accessToken, res.refreshToken);
      if (res.user.role === 'owner') router.push('/owner');
      else if (res.user.role === 'provider') router.push('/provider');
      else router.push('/orders');
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen grid place-items-center p-4">
      <form onSubmit={handle} className="w-full max-w-md bg-white dark:bg-[#102321] rounded-2xl p-8 shadow-xl">
        <h1 className="text-2xl font-black mb-6">تسجيل الدخول</h1>
        <div className="space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
            placeholder="البريد الإلكتروني"
            className="w-full px-4 py-3 rounded-xl border dark:bg-[#172f2c] outline-none" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
            placeholder="كلمة المرور"
            className="w-full px-4 py-3 rounded-xl border dark:bg-[#172f2c] outline-none" />
          <input value={totpCode} onChange={(e) => setTotpCode(e.target.value)}
            placeholder="رمز TOTP (للمالك/الأدمن فقط)"
            className="w-full px-4 py-3 rounded-xl border dark:bg-[#172f2c] outline-none" />
          {error && <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full bg-primary-500 text-white py-3 rounded-xl font-bold disabled:opacity-50">
            {loading ? 'جاري الدخول...' : 'دخول'}
          </button>
          <div className="text-center text-sm">
            <a href="/register" className="text-primary-500 font-bold">ليس لديك حساب؟ إنشاء</a>
          </div>
        </div>
      </form>
    </main>
  );
          }
