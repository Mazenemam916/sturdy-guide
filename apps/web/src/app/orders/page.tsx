'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

const STATUS_LABELS: Record<string, string> = {
  requested: 'طلب جديد', accepted: 'مقبول', awaiting_confirmation: 'بانتظار تأكيد السعر',
  confirmed: 'مؤكد', in_progress: 'قيد التنفيذ', completed: 'مكتمل',
  cancelled: 'ملغي', disputed: 'قيد النزاع',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.myOrders().then(setOrders).catch(console.error).finally(() => setLoading(false));
  }, []);

  const cancel = async (id: string) => {
    if (!confirm('تأكيد إلغاء الطلب؟')) return;
    try {
      await api.cancelOrder(id);
      setOrders((o) => o.map((x) => x.id === id ? { ...x, status: 'cancelled' } : x));
    } catch (e: any) { alert(e.message); }
  };

  const confirmPrice = async (id: string) => {
    try {
      await api.confirmPrice(id);
      setOrders((o) => o.map((x) => x.id === id ? { ...x, status: 'confirmed' } : x));
    } catch (e: any) { alert(e.message); }
  };

  return (
    <main className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-black mb-6">طلباتي</h1>
      {loading && <div>جاري التحميل...</div>}
      {!loading && orders.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          لا توجد طلبات. <Link href="/explore" className="text-primary-500 font-bold">تصفّح الخدمات</Link>
        </div>
      )}
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="bg-white dark:bg-[#102321] rounded-2xl p-5 border">
            <div className="flex justify-between items-start mb-3">
              <div>
                <div className="font-black">{o.title}</div>
                <div className="text-xs text-gray-500">{o.publicCode}</div>
              </div>
              <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-500 text-xs font-bold">
                {STATUS_LABELS[o.status] || o.status}
              </span>
            </div>
            <div className="text-sm text-gray-600 mb-4 space-x-3">
              <span>👤 {o.provider?.fullName || 'مقدم الخدمة'}</span>
              {o.quotedPrice && <span>💰 {o.quotedPrice} {o.currency}</span>}
            </div>
            <div className="flex gap-2">
              {['requested', 'accepted', 'awaiting_confirmation'].includes(o.status) && (
                <button onClick={() => cancel(o.id)} className="text-red-600 text-sm font-bold">إلغاء</button>
              )}
              {o.status === 'awaiting_confirmation' && (
                <button onClick={() => confirmPrice(o.id)} className="bg-primary-500 text-white px-4 py-1 rounded-lg text-sm font-bold">
                  تأكيد السعر
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
        }
