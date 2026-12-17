'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function OwnerPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [tab, setTab] = useState<'overview' | 'apps' | 'services' | 'users' | 'audit'>('overview');
  const [services, setServices] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.me().then((u) => {
      if (u.role !== 'owner') { router.push('/'); return; }
      load();
    }).catch(() => router.push('/login'));
  }, []);

  const load = async () => {
    try {
      setOverview(await api.ownerOverview());
      setApps(await api.ownerApplications());
    } catch (e: any) { setError(e.message); }
  };

  const loadTab = async (t: typeof tab) => {
    setTab(t);
    try {
      if (t === 'services') setServices(await api.ownerServices());
      if (t === 'users') setUsers(await api.ownerUsers());
      if (t === 'audit') setAudit(await api.ownerAuditLogs());
    } catch (e: any) { setError(e.message); }
  };

  const decide = async (id: string, status: 'verified' | 'rejected') => {
    if (!confirm(status === 'verified' ? 'اعتماد؟' : 'رفض؟')) return;
    await api.ownerDecide(id, status);
    load();
  };

  if (error) return <div className="p-8 text-red-600">{error}</div>;
  if (!overview) return <div className="p-8">جاري التحميل...</div>;

  return (
    <main className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-black mb-6">👑 لوحة المالك</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Metric label="مستخدمون" value={overview.users} />
        <Metric label="مقدمون معتمدون" value={overview.providers_verified} />
        <Metric label="بانتظار الاعتماد" value={overview.providers_pending} />
        <Metric label="طلبات" value={overview.orders_total} />
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {[
          ['overview', 'نظرة عامة'], ['apps', 'الاعتمادات'], ['services', 'الخدمات'],
          ['users', 'المستخدمون'], ['audit', 'سجل التدقيق'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => loadTab(k as any)}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${tab === k ? 'bg-primary-900 text-white' : 'bg-white border'}`}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'apps' && (
        <div className="space-y-3">
          {apps.length === 0 ? <div>لا توجد طلبات معلقة.</div> : apps.map((a) => (
            <div key={a.id} className="bg-white dark:bg-[#102321] rounded-2xl p-5 border flex justify-between items-center">
              <div>
                <div className="font-black">{a.public_name}</div>
                <div className="text-sm text-gray-500">{a.email} · {a.city}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => decide(a.id, 'verified')} className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-bold">اعتماد</button>
                <button onClick={() => decide(a.id, 'rejected')} className="bg-red-100 text-red-700 px-4 py-2 rounded-xl text-sm font-bold">رفض</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'services' && (
        <div className="space-y-2">
          {services.map((s) => (
            <div key={s.id} className="bg-white dark:bg-[#102321] rounded-xl p-4 border flex justify-between">
              <div>
                <div className="font-bold">{s.title}</div>
                <div className="text-xs text-gray-500">{s.provider_name} · {s.category_title}</div>
              </div>
              <div className="text-xs">{s.is_active ? '✅ نشطة' : '⛔ موقوفة'}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="bg-white dark:bg-[#102321] rounded-xl p-4 border flex justify-between">
              <div>
                <div className="font-bold">{u.full_name}</div>
                <div className="text-xs text-gray-500">{u.email} · {u.role}</div>
              </div>
              <div className="text-xs">{u.is_active ? '✅ نشط' : '⛔ موقوف'}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-2 text-sm">
          {audit.map((a) => (
            <div key={a.id} className="bg-white dark:bg-[#102321] rounded-xl p-3 border text-xs">
              {new Date(a.createdAt).toLocaleString('ar-EG')} · {a.action} · {a.targetType}:{a.targetId}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

function Metric({ label, value }: { label: string; value: any }) {
  return (
    <div className="bg-white dark:bg-[#102321] rounded-2xl p-4 border">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-2xl font-black">{value}</div>
    </div>
  );
                                      }
