const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

class ApiClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  setTokens(access: string, refresh: string) {
    this.accessToken = access;
    this.refreshToken = refresh;
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('access_token', access);
      sessionStorage.setItem('refresh_token', refresh);
    }
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('access_token');
      sessionStorage.removeItem('refresh_token');
    }
  }

  loadTokens() {
    if (typeof window === 'undefined') return;
    this.accessToken = sessionStorage.getItem('access_token');
    this.refreshToken = sessionStorage.getItem('refresh_token');
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (!options.skipAuth && this.accessToken) {
      headers.set('Authorization', `Bearer ${this.accessToken}`);
    }
    if (options.body && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    let res = await fetch(`${API_BASE}${path}`, { ...options, headers });

    // Auto-refresh on 401
    if (res.status === 401 && this.refreshToken && !options.skipAuth) {
      const refreshed = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });
      if (refreshed.ok) {
        const data = await refreshed.json();
        this.setTokens(data.accessToken, data.refreshToken);
        headers.set('Authorization', `Bearer ${data.accessToken}`);
        res = await fetch(`${API_BASE}${path}`, { ...options, headers });
      } else {
        this.clearTokens();
        if (typeof window !== 'undefined') window.location.href = '/login';
      }
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
      throw new Error(err.message || err.detail || `HTTP ${res.status}`);
    }
    return res.json();
  }

  // ─── Auth ───
  register(data: any) { return this.request('/auth/register', { method: 'POST', body: JSON.stringify(data), skipAuth: true }); }
  login(data: any) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify(data), skipAuth: true }); }
  me() { return this.request('/auth/me'); }
  logoutAll() { return this.request('/auth/logout-all', { method: 'POST' }); }

  // ─── Catalog ───
  categories() { return this.request('/catalog/categories', { skipAuth: true }); }
  services(params: Record<string, string | number> = {}) {
    const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
    return this.request(`/catalog/services${qs ? '?' + qs : ''}`, { skipAuth: true });
  }

  // ─── Orders ───
  createOrder(data: any) { return this.request('/orders', { method: 'POST', body: JSON.stringify(data) }); }
  myOrders() { return this.request('/orders/mine'); }
  cancelOrder(id: string) { return this.request(`/orders/${id}/cancel`, { method: 'POST' }); }
  confirmPrice(id: string) { return this.request(`/orders/${id}/confirm-price`, { method: 'POST' }); }

  // ─── Provider ───
  applyProvider(data: any) { return this.request('/providers/apply', { method: 'POST', body: JSON.stringify(data) }); }
  providerMe() { return this.request('/providers/me'); }
  providerServices() { return this.request('/providers/services/mine'); }
  createService(data: any) { return this.request('/providers/services', { method: 'POST', body: JSON.stringify(data) }); }

  // ─── Owner ───
  ownerOverview() { return this.request('/owner/overview'); }
  ownerApplications() { return this.request('/owner/provider-applications'); }
  ownerDecide(id: string, status: 'verified' | 'rejected', note = '') {
    return this.request(`/owner/provider-applications/${id}`, { method: 'PATCH', body: JSON.stringify({ status, note }) });
  }
  ownerServices() { return this.request('/owner/services'); }
  ownerToggleService(id: string, isActive: boolean) {
    return this.request(`/owner/services/${id}/status`, { method: 'PATCH', body: JSON.stringify({ is_active: isActive }) });
  }
  ownerUsers() { return this.request('/owner/users'); }
  ownerAuditLogs() { return this.request('/owner/audit-logs'); }

  // ─── AI ───
  async chat(message: string, sessionKey?: string) {
    const res = await fetch(`${process.env.NEXT_PUBLIC_AI_URL || 'http://localhost:8000'}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, sessionKey }),
    });
    if (!res.ok) throw new Error(`AI error: ${res.status}`);
    return res.json();
  }
}

export const api = new ApiClient();
if (typeof window !== 'undefined') api.loadTokens();
