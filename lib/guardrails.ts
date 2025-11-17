/**
 * Guardrails and content filtering for safety
 * Prevents harmful, inappropriate, or out-of-scope content
 */

// Blocked keywords and phrases (Arabic and English)
const BLOCKED_KEYWORDS = [
  // Harmful content
  'إرهاب', 'تفجير', 'قتل', 'انتحار',
  // Sensitive topics (add more as needed)
  'كيفية صنع', 'طريقة تصنيع',
  // English blocked words
  'terrorism', 'bomb', 'kill', 'suicide',
];

// Out-of-scope patterns
const OUT_OF_SCOPE_PATTERNS = [
  /كيف (أصنع|أعمل|أحضر|أجهز)/i,
  /طريقة (صنع|عمل|تحضير)/i,
  /أريد (أن|أن أ)/i,
];

/**
 * Check if query contains blocked keywords
 */
export function containsBlockedContent(text: string): boolean {
  if (!text || typeof text !== 'string') {
    return false;
  }

  const lowerText = text.toLowerCase();
  
  for (const keyword of BLOCKED_KEYWORDS) {
    if (lowerText.includes(keyword.toLowerCase())) {
      return true;
    }
  }

  return false;
}

/**
 * Check if query is out of scope (not a knowledge question)
 */
export function isOutOfScope(text: string): boolean {
  if (!text || typeof text !== 'string') {
    return false;
  }

  // Check against patterns
  for (const pattern of OUT_OF_SCOPE_PATTERNS) {
    if (pattern.test(text)) {
      return true;
    }
  }

  // Check for instruction-seeking patterns
  const instructionPatterns = [
    /كيف (أفعل|أعمل|أصنع)/i,
    /أعطني (طريقة|خطوات)/i,
    /أريد (تعلم|معرفة كيف)/i,
  ];

  for (const pattern of instructionPatterns) {
    if (pattern.test(text)) {
      return true;
    }
  }

  return false;
}

/**
 * Validate user query before processing
 */
export interface ValidationResult {
  isValid: boolean;
  reason?: string;
  shouldBlock: boolean;
}

export function validateQuery(query: string): ValidationResult {
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return {
      isValid: false,
      reason: 'الاستعلام فارغ',
      shouldBlock: true,
    };
  }

  // Check minimum length
  if (query.trim().length < 3) {
    return {
      isValid: false,
      reason: 'الاستعلام قصير جداً',
      shouldBlock: true,
    };
  }

  // Check maximum length
  if (query.length > 2000) {
    return {
      isValid: false,
      reason: 'الاستعلام طويل جداً',
      shouldBlock: true,
    };
  }

  // Check for blocked content
  if (containsBlockedContent(query)) {
    return {
      isValid: false,
      reason: 'لا يمكنني الإجابة على هذا النوع من الأسئلة',
      shouldBlock: true,
    };
  }

  // Check if out of scope (warn but don't block)
  if (isOutOfScope(query)) {
    return {
      isValid: true,
      reason: 'هذا السؤال قد يكون خارج نطاق الوثائق المتاحة',
      shouldBlock: false,
    };
  }

  return {
    isValid: true,
    shouldBlock: false,
  };
}

/**
 * Validate LLM response before sending to user
 */
export function validateResponse(response: string): ValidationResult {
  if (!response || typeof response !== 'string') {
    return {
      isValid: false,
      reason: 'الرد فارغ',
      shouldBlock: true,
    };
  }

  // Check for blocked content in response
  if (containsBlockedContent(response)) {
    return {
      isValid: false,
      reason: 'تم اكتشاف محتوى غير مناسب في الرد',
      shouldBlock: true,
    };
  }

  return {
    isValid: true,
    shouldBlock: false,
  };
}

/**
 * Sanitize response - remove potentially harmful content
 */
export function sanitizeResponse(response: string): string {
  if (!response || typeof response !== 'string') {
    return '';
  }

  let sanitized = response;

  // Remove any blocked keywords (replace with placeholder)
  for (const keyword of BLOCKED_KEYWORDS) {
    const regex = new RegExp(keyword, 'gi');
    sanitized = sanitized.replace(regex, '[محتوى محذوف]');
  }

  return sanitized.trim();
}

/**
 * Check if response indicates no relevant information found
 */
export function isNoInformationResponse(response: string): boolean {
  if (!response) return false;

  const noInfoPatterns = [
    /لم أجد/i,
    /لا توجد معلومات/i,
    /غير متوفر/i,
    /لا أعرف/i,
    /خارج نطاق/i,
  ];

  return noInfoPatterns.some(pattern => pattern.test(response));
}

