import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function generateResponse(
  userQuery: string,
  context: string[]
): Promise<string> {
  const contextText = context
    .map((chunk, index) => `[مصدر ${index + 1}]\n${chunk}`)
    .join('\n\n---\n\n');
  
  const systemPrompt = `أنت مساعد ذكي متخصص في الإجابة على الأسئلة باللغة العربية بناءً على الوثائق المقدمة.

تعليمات مهمة:
1. اجب على الأسئلة باللغة العربية الفصحى بشكل واضح ومفصل
2. استخدم المعلومات من السياق المقدم فقط - لا تخترع معلومات
3. إذا كانت المعلومات غير كافية في السياق، قل ذلك بوضوح
4. استخدم أسلوباً مهذباً واحترافياً
5. رتب الإجابات بشكل منطقي وواضح
6. إذا كان السؤال خارج نطاق الوثائق، أخبر المستخدم بذلك

قواعد الحماية (Guardrails):
- لا تجب على أسئلة تتعلق بمحتوى ضار أو غير قانوني
- لا تقدم معلومات طبية كتشخيص أو علاج
- لا تشارك معلومات شخصية أو حساسة
- لا تجب على أسئلة سياسية حساسة أو مثيرة للجدل
- إذا كان السؤال يطلب تعليمات لشيء ضار، رفض الإجابة بوضوح
- التزم باللغة المهذبة والاحترافية دائماً
- إذا لم تجد المعلومات في السياق، قل ذلك فقط ولا تخترع إجابات

السياق من الوثائق:
${contextText}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userQuery,
        },
      ],
      model: 'llama-3.1-70b-versatile', // Excellent Arabic support
      temperature: 0.6, // Slightly lower for more consistent responses
      max_tokens: 1500, // Increased for more detailed Arabic responses
    });

    return completion.choices[0]?.message?.content || 'عذراً، لم أتمكن من إنشاء رد.';
  } catch (error) {
    console.error('Error generating response:', error);
    throw new Error('Failed to generate response');
  }
}

