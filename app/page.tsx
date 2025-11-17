import ChatInterface from '@/components/ChatInterface';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8" dir="rtl">
        <h1 className="text-4xl font-bold text-center text-white mb-4 font-arabic">
          مساعد ذكي باللغة العربية
        </h1>
        <p className="text-center text-gray-300 mb-8 font-arabic">
          نظام RAG (Retrieval-Augmented Generation) مدعوم بـ Qdrant و Groq
        </p>
        <ChatInterface />
      </div>
    </main>
  );
}
