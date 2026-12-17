"""Mazen AI Service — Intent + Slot Filling + Tools + RAG"""
import os
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import anthropic

app = FastAPI(title="Mazen AI", version="1.0.0")

ANTHROPIC_KEY = os.getenv("ANTHROPIC_API_KEY", "")
API_URL = os.getenv("API_INTERNAL_URL", "http://localhost:4000/api/v1")
MODEL = os.getenv("MAZEN_MODEL", "claude-3-5-haiku-20241022")

client = anthropic.Anthropic(api_key=ANTHROPIC_KEY) if ANTHROPIC_KEY else None

# ═══════════ SCHEMAS ═══════════

class ChatIn(BaseModel):
    message: str
    sessionKey: Optional[str] = None
    userId: Optional[str] = None

class ChatOut(BaseModel):
    answer: str
    intent: Optional[str] = None
    category_slug: Optional[str] = None
    clarifying_question: Optional[str] = None
    matches: List[Dict[str, Any]] = []
    can_create_order: bool = False
    extracted: Dict[str, Any] = {}

# ═══════════ INTENT DETECTION ═══════════

CATEGORY_PATTERNS = {
    'doctors': ['دكتور', 'طبيب', 'أسنان', 'عيادة', 'باطنة', 'أطفال', 'مستشفى', 'كشف', 'موعد طبي'],
    'tutors': ['مدرس', 'دروس', 'شرح', 'رياضيات', 'فيزياء', 'كيمياء', 'ثانوية', 'ابتدائية', 'إعدادية'],
    'delivery': ['مشوار', 'وصلني', 'توصيل', 'سائق', 'مطار', 'رحلة', 'مواصلة', 'تاكسي'],
    'lawyers': ['محامي', 'قانون', 'استشارة قانونية', 'محكمة', 'عقد'],
    'pharmacies': ['صيدلية', 'دواء', 'أدوية', 'روشتة'],
    'mobile-store': ['موبايل', 'هاتف', 'شاحن', 'آيفون', 'سامسونج'],
    'car-market': ['سيارة', 'عربية', 'عربيات', 'شراء سيارة', 'بيع سيارة', 'تأجير'],
    'clothing': ['ملابس', 'قميص', 'بنطلون', 'فستان'],
    'auto-repair': ['ميكانيكي', 'صيانة سيارة', 'كهرباء سيارات', 'تصليح'],
}

def detect_intent(message: str) -> Optional[str]:
    m = message.lower()
    for cat, keys in CATEGORY_PATTERNS.items():
        if any(k in m for k in keys):
            return cat
    if any(w in m for w in ['محتاج', 'عايز', 'أريد', 'أبحث', 'دور', 'ابحث']):
        return 'search'
    return None

# ═══════════ SLOT EXTRACTION (regex fallback) ═══════════

import re

CITIES = ['فاقوس', 'الزقازيق', 'العاشر من رمضان', 'العاصمة الإدارية', 'القاهرة', 'الجيزة', 'أبو كبير', 'ديرب نجم']

def extract_slots(message: str) -> Dict[str, Any]:
    slots: Dict[str, Any] = {}
    for city in CITIES:
        if city in message:
            slots['city'] = city
            break
    # Delivery-specific
    route = re.search(r'من\s+([\u0600-\u06FF\s]+?)\s+(?:إلى|الى|لـ|ل)\s+([\u0600-\u06FF\s]+?)(?:\s|$)', message)
    if route:
        slots['origin'] = route.group(1).strip()
        slots['destination'] = route.group(2).strip()
    if 'مطار' in message:
        slots['destination_type'] = 'airport'
    return slots

# ═══════════ TOOLS (call API) ═══════════

async def tool_search_services(category: Optional[str], city: Optional[str], query: Optional[str]) -> List[Dict]:
    import httpx
    params = {}
    if category: params['category'] = category
    if city: params['city'] = city
    if query: params['q'] = query
    try:
        async with httpx.AsyncClient(timeout=10) as http:
            r = await http.get(f"{API_URL}/catalog/services", params=params)
            r.raise_for_status()
            return r.json()
    except Exception as e:
        print("tool_search_services error:", e)
        return []

# ═══════════ SYSTEM PROMPT ═══════════

SYSTEM_PROMPT = """أنت Mazen AI — مساعد ذكي لمنصة «خدمات بلدي» في مصر.
شخصيتك: ودود، عملي، مصري، مختصر. تستخدم كلمات بسيطة وتفهم اللهجة المصرية.

مهامك:
1. تفهم احتياج المستخدم باللغة الطبيعية
2. تستخرج: نوع الخدمة، المنطقة، التاريخ، التفاصيل
3. تبحث في الخدمات المنشورة المعتمدة فقط
4. لا تخترع خدمات أو أسعار أو أسماء مزودين
5. اسأل سؤال توضيحي واحد فقط عند الحاجة
6. لا تنشئ طلبًا نهائيًا بدون تأكيد صريح من المستخدم

قواعد أمان:
- لا تنفذ أي عملية دفع
- لا تكشف بيانات مستخدم آخر
- لا تعد بعروض غير موجودة في قاعدة البيانات
"""

# ═══════════ CHAT ═══════════

@app.post("/chat", response_model=ChatOut)
async def chat(payload: ChatIn):
    message = payload.message.strip()
    if len(message) < 2:
        raise HTTPException(400, "الرسالة قصيرة جدًا")

    intent = detect_intent(message)
    slots = extract_slots(message)

    # Load matches if we detected a category
    matches: List[Dict] = []
    category = intent if intent in CATEGORY_PATTERNS else None
    if category or slots.get('city'):
        matches = await tool_search_services(
            category=category,
            city=slots.get('city'),
            query=message if not category else None,
        )

    # Build context
    ctx = f"رسالة المستخدم: {message}\n"
    if intent: ctx += f"النية المكتشفة: {intent}\n"
    if slots: ctx += f"البيانات المستخرجة: {slots}\n"
    if matches:
        ctx += f"نتائج البحث ({len(matches)}):\n"
        for m in matches[:5]:
            ctx += f"- {m.get('title')} | {m.get('providerName')} | {m.get('city')} | {m.get('priceFrom')} {m.get('currency','EGP')}\n"
    else:
        ctx += "لا توجد نتائج مطابقة في قاعدة البيانات.\n"

    # Call Claude
    if client:
        try:
            response = client.messages.create(
                model=MODEL,
                max_tokens=500,
                system=SYSTEM_PROMPT,
                messages=[{"role": "user", "content": ctx}],
            )
            answer = response.content[0].text
        except Exception as e:
            print("Claude error:", e)
            answer = _fallback_answer(intent, matches, slots)
    else:
        answer = _fallback_answer(intent, matches, slots)

    clarifying = _clarifying_question(intent, slots, message)
    can_create = bool(matches) and not clarifying

    return ChatOut(
        answer=answer,
        intent=intent,
        category_slug=category,
        clarifying_question=clarifying,
        matches=matches[:5],
        can_create_order=can_create,
        extracted=slots,
    )

def _fallback_answer(intent: Optional[str], matches: List[Dict], slots: Dict) -> str:
    if not intent:
        return "أهلاً بيك! قوللي محتاج إيه: دكتور، مدرس، مشوار، صيانة، أو أي خدمة تانية."
    if matches:
        return f"لقيت {len(matches)} خدمة قد تناسبك. اختار واحدة واضغط «اطلب الخدمة»."
    return f"فهمت إنك بتدور على خدمة ضمن قسم {intent}، بس مفيش حاليًا خدمة منشورة مطابقة. جرّب منطقة قريبة أو كلمة تانية."

def _clarifying_question(intent: Optional[str], slots: Dict, message: str) -> Optional[str]:
    if intent == 'delivery' and not (slots.get('origin') and slots.get('destination')):
        return "محتاج أعرف نقطة الانطلاق والوجهة عشان أدور لك على السائق المناسب."
    if not slots.get('city') and intent:
        return "في أي مدينة أو منطقة محتاج الخدمة؟"
    return None

@app.get("/health")
async def health():
    return {"status": "ok", "model": MODEL, "has_key": bool(ANTHROPIC_KEY)}
