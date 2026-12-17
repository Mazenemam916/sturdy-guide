# TODO — Sprint 2+

## 🔴 Critical (قبل أي إطلاق)

### Payments
- [ ] Paymob integration (create payment intent, webhook, HMAC verify)
- [ ] Payment transaction idempotency
- [ ] Financial ledger (double-entry)
- [ ] Transparent invoice PDF generation
- [ ] Payout to provider bank account
- [ ] Refund flow

### AI Agent
- [ ] Tool calling framework (register/search/create/confirm)
- [ ] Slot filling state machine (persist in AiConversation.state)
- [ ] RAG embeddings (OpenAI ada-002 or multilingual-e5) → KnowledgeChunk
- [ ] Confirmation flow للعمليات الحساسة
- [ ] Character animation (SVG + Framer Motion → Rive)
- [ ] ElevenLabs TTS integration
- [ ] Multi-turn context management

### Security
- [ ] WebAuthn for owner (biometric login)
- [ ] Rate limit per-user (Redis)
- [ ] CSP headers (Next.js + API)
- [ ] Session cleanup cron

## 🟠 High (MVP quality)

### Features
- [ ] Chat (WebSocket + DB persistence)
- [ ] Push notifications (web + mobile)
- [ ] Reviews (after completion only)
- [ ] Disputes
- [ ] Advanced search (filters, sorting, pagination)
- [ ] Provider analytics dashboard
- [ ] Owner: broadcast message (AI-powered)

### Delivery (وصلني)
- [ ] Google Maps integration
- [ ] Distance + ETA calculation
- [ ] Dynamic pricing (base + per-km + time)
- [ ] Vehicle types (tuktuk/car/van/minibus)
- [ ] Live driver tracking
- [ ] Airport route presets

### Provider verticals
- [ ] Doctors: specialties + clinic booking
- [ ] Tutors: stages + subjects + home tuition
- [ ] Car market: buy/sell/rent with different commissions

## 🟡 Medium

### Quality
- [ ] Unit tests (Vitest)
- [ ] Integration tests (Supertest)
- [ ] E2E tests (Playwright)
- [ ] CI/CD (GitHub Actions)
- [ ] Error tracking (Sentry)
- [ ] Analytics (PostHog or Plausible)

### Mobile
- [ ] PWA install prompt
- [ ] Service Worker (offline)
- [ ] Google Play (PWA + TWA or Capacitor)
- [ ] iOS strategy

### Localization
- [ ] English support
- [ ] Multi-currency
- [ ] Regional policies

## 🟢 Nice to have

### Growth
- [ ] Referral system
- [ ] Coupons
- [ ] Featured placements
- [ ] Subscription billing (Paymob subscriptions)
- [ ] Provider tier system

### Intelligence
- [ ] Smart matching (ML ranking)
- [ ] Demand prediction
- [ ] Fraud detection
- [ ] Fake review detection
- [ ] Price suggestions

### Operations
- [ ] Support ticket system
- [ ] Knowledge base UI (help center)
- [ ] Runbooks + incident management
- [ ] Status page
