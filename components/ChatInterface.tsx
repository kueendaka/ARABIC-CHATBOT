'use client';

import { useState, useRef, useEffect } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    
    // Focus input after sending
    setTimeout(() => inputRef.current?.focus(), 100);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input }),
      });

      const data = await response.json();

      if (data.error) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `خطأ: ${data.error}` },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.response,
            sources: data.sources,
          },
        ]);
      }
    } catch (error) {
      console.error('Error:', error);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'عذراً، حدث خطأ أثناء الاتصال. يرجى المحاولة مرة أخرى.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 shadow-2xl">
        {/* Messages */}
        <div className="h-96 overflow-y-auto mb-4 space-y-4 pr-4" dir="rtl">
          {messages.length === 0 ? (
            <div className="text-center text-gray-400 mt-8" dir="rtl">
              <p className="text-lg mb-2 font-arabic">مرحباً! 👋</p>
              <p className="font-arabic">ابدأ محادثة مع المساعد الذكي</p>
              <p className="text-sm mt-2 opacity-75 font-arabic">
                اسأل أي سؤال وسأجيب بناءً على الوثائق المتاحة
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                dir="rtl"
              >
                <div
                  className={`max-w-[80%] rounded-lg p-4 shadow-md ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700/90 text-white'
                  } text-right`}
                >
                  <p className="whitespace-pre-wrap font-arabic leading-relaxed">{msg.content}</p>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/20">
                      <p className="text-xs text-gray-300 mb-2 font-semibold">المصادر:</p>
                      {msg.sources.slice(0, 2).map((source, i) => (
                        <div key={i} className="text-xs text-gray-400 mb-1 line-clamp-2">
                          {source.substring(0, 120)}...
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex justify-start" dir="rtl">
              <div className="bg-gray-700/90 text-white rounded-lg p-4 shadow-md">
                <p className="font-arabic">جاري التفكير...</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex gap-2" dir="rtl">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب سؤالك هنا..."
            dir="rtl"
            className="flex-1 px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-right font-arabic"
            disabled={isLoading}
            autoFocus
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-arabic"
          >
            {isLoading ? '...' : 'إرسال'}
          </button>
        </form>
      </div>
    </div>
  );
}

