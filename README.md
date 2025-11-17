# مساعد ذكي باللغة العربية - Arabic RAG Chatbot

نظام RAG (Retrieval-Augmented Generation) متكامل للذكاء الاصطناعي باللغة العربية، مدعوم بـ Qdrant و Groq API.

## 🚀 المميزات

- ✅ دعم كامل للغة العربية مع RTL
- ✅ خطوط عربية جميلة (Cairo, Noto Sans Arabic)
- ✅ قاعدة بيانات متجهات (Qdrant) للبحث الدلالي
- ✅ تكامل مع Groq API (Llama 3.1 70B) للردود الذكية
- ✅ استخدام OpenAI Embeddings للبحث الدلالي
- ✅ واجهة مستخدم عربية جميلة مع تحسينات UX
- ✅ تحميل الوثائق تلقائياً
- ✅ تقسيم ذكي للنصوص العربية (chunking)
- ✅ دعم كامل للترقيم العربي (؟ ، ؛)
- ✅ وثيقة عربية نموذجية للاختبار

## 🛠️ التقنيات المستخدمة

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Vector Database:** Qdrant (Cloud or Local)
- **LLM:** Groq API (Llama 3.1 70B)
- **Embeddings:** OpenAI text-embedding-3-small
- **Deployment:** Vercel-ready

## 📋 المتطلبات

1. **Node.js** 18+ 
2. **Qdrant** (Local or Cloud)
   - Local: Install via Docker or download from [qdrant.io](https://qdrant.io)
   - Cloud: Sign up at [cloud.qdrant.io](https://cloud.qdrant.io)
3. **API Keys:**
   - Groq API key from [console.groq.com](https://console.groq.com)
   - OpenAI API key from [platform.openai.com](https://platform.openai.com)

## 🔧 التثبيت والإعداد

### 1. تثبيت المتطلبات

```bash
npm install
```

### 2. إعداد Qdrant

**خيار 1: استخدام Qdrant محلياً (Docker)**

```bash
docker run -p 6333:6333 qdrant/qdrant
```

**خيار 2: استخدام Qdrant Cloud**

1. سجل في [cloud.qdrant.io](https://cloud.qdrant.io)
2. أنشئ cluster جديد
3. احصل على URL و API Key

### 3. إعداد متغيرات البيئة

انسخ `.env.local.example` إلى `.env.local`:

```bash
cp .env.local.example .env.local
```

ثم عدّل الملف وأضف مفاتيح API الخاصة بك:

```env
GROQ_API_KEY=your_actual_groq_key
OPENAI_API_KEY=your_actual_openai_key
QDRANT_URL=http://localhost:6333  # أو URL من Qdrant Cloud
QDRANT_API_KEY=your_qdrant_key  # فقط للـ Cloud
QDRANT_COLLECTION_NAME=arabic_documents
```

### 4. تشغيل المشروع

```bash
npm run dev
```

افتح [http://localhost:3000](http://localhost:3000)

## 📚 تحميل الوثائق

### طريقة 1: عبر API

```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "text": "نص الوثيقة العربية هنا..."
  }'
```

### طريقة 2: من ملف

ضع ملفاتك في `data/documents/` ثم:

```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "filePath": "data/documents/your-file.txt"
  }'
```

### طريقة 3: استخدام السكريبت المساعد

```bash
node scripts/ingest-document.js data/documents/sample-arabic.txt
```

**ملاحظة:** تأكد من تشغيل الخادم أولاً (`npm run dev`)

## 🎯 الاستخدام

1. تأكد من تشغيل Qdrant
2. حمّل وثائقك عبر `/api/ingest`
3. ابدأ المحادثة في الواجهة
4. اسأل أي سؤال بالعربية!

## 📁 هيكل المشروع

```
arabic-chatbot/
├── app/
│   ├── api/
│   │   ├── chat/route.ts      # API للمحادثة
│   │   └── ingest/route.ts    # API لتحميل الوثائق
│   ├── page.tsx               # الصفحة الرئيسية
│   └── layout.tsx              # Layout مع دعم العربية
├── components/
│   └── ChatInterface.tsx       # واجهة المحادثة
├── lib/
│   ├── vector-store.ts        # تكامل Qdrant
│   ├── embeddings.ts          # توليد Embeddings
│   ├── llm.ts                 # تكامل Groq
│   └── chunking.ts            # تقسيم النصوص العربية
└── data/
    └── documents/             # ملفات الوثائق
```

## 🔍 كيف يعمل النظام

1. **تحميل الوثائق:** تقسم الوثائق إلى أجزاء صغيرة
2. **توليد Embeddings:** كل جزء يتحول إلى متجه رقمي
3. **التخزين:** المتجهات تُحفظ في Qdrant
4. **الاستعلام:** عند السؤال، يُبحث عن الأجزاء المشابهة
5. **الرد:** Groq يولد رداً ذكياً بناءً على السياق المسترجع

## 🚀 النشر على Vercel

1. ادفع الكود إلى GitHub
2. اربط المشروع بـ Vercel
3. أضف متغيرات البيئة في Vercel Dashboard
4. **ملاحظة:** ستحتاج Qdrant Cloud للنشر (لا يمكن استخدام Qdrant محلياً على Vercel)

## 📝 ملاحظات

- Qdrant محلي يعمل فقط في التطوير
- للنشر، استخدم Qdrant Cloud
- تأكد من وجود رصيد كافٍ في OpenAI و Groq
- حجم Embedding: 1536 (text-embedding-3-small)

## 🐛 حل المشاكل

**خطأ في الاتصال بـ Qdrant:**
- تأكد من تشغيل Qdrant محلياً أو صحة URL
- تحقق من API Key للـ Cloud

**خطأ في API Keys:**
- تأكد من إضافة المفاتيح في `.env.local`
- تحقق من صلاحية المفاتيح

**لا توجد نتائج:**
- تأكد من تحميل الوثائق أولاً
- تحقق من أن Qdrant يحتوي على بيانات

## 📄 الترخيص

مشروع خاص
