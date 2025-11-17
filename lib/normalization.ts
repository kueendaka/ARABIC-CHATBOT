/**
 * Arabic text normalization utilities
 * Normalizes Arabic text for better search and embedding quality
 */

/**
 * Normalize Arabic text by:
 * - Removing diacritics (tashkeel)
 * - Unifying Arabic characters (alif variations, etc.)
 * - Normalizing whitespace
 * - Handling numbers
 */
export function normalizeArabicText(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let normalized = text;

  // Step 1: Remove diacritics (tashkeel) - حركات التشكيل
  normalized = normalized.replace(/[\u064B-\u065F\u0670]/g, ''); // Remove all diacritics
  normalized = normalized.replace(/[\u0640]/g, ''); // Remove tatweel (ـ)

  // Step 2: Normalize Alif variations to standard Alif (ا)
  normalized = normalized.replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627'); // أ إ آ إ to ا

  // Step 3: Normalize Teh Marbuta (ة) to Heh (ه) for better matching
  // Keep original for display, but normalize for search
  // normalized = normalized.replace(/\u0629/g, '\u0647'); // Commented: keep ة as is for now

  // Step 4: Normalize Yeh variations (ي and ى)
  normalized = normalized.replace(/\u0649/g, '\u064A'); // ى to ي

  // Step 5: Normalize whitespace
  normalized = normalized.replace(/\s+/g, ' '); // Multiple spaces to single
  normalized = normalized.replace(/[\u200B-\u200D\uFEFF]/g, ''); // Remove zero-width characters
  normalized = normalized.trim();

  // Step 6: Normalize Arabic-Indic numerals to Arabic numerals (optional)
  // normalized = normalized.replace(/[\u0660-\u0669]/g, (char) => {
  //   return String.fromCharCode(char.charCodeAt(0) - 0x0660 + 0x0030);
  // });

  return normalized;
}

/**
 * Light normalization - only removes diacritics and normalizes whitespace
 * Use this when you want to keep character variations
 */
export function lightNormalizeArabicText(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let normalized = text;

  // Remove diacritics only
  normalized = normalized.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
  
  // Normalize whitespace
  normalized = normalized.replace(/\s+/g, ' ');
  normalized = normalized.replace(/[\u200B-\u200D\uFEFF]/g, '');
  normalized = normalized.trim();

  return normalized;
}

/**
 * Normalize for search - more aggressive normalization
 * Use this specifically for search queries and embeddings
 */
export function normalizeForSearch(text: string): string {
  return normalizeArabicText(text);
}

/**
 * Normalize for display - minimal changes, keeps readability
 * Use this when displaying text to users
 */
export function normalizeForDisplay(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  // Only normalize whitespace for display
  let normalized = text.replace(/\s+/g, ' ');
  normalized = normalized.replace(/[\u200B-\u200D\uFEFF]/g, '');
  return normalized.trim();
}

/**
 * Check if text contains Arabic characters
 */
export function containsArabic(text: string): boolean {
  if (!text || typeof text !== 'string') {
    return false;
  }
  // Arabic Unicode range: \u0600-\u06FF
  return /[\u0600-\u06FF]/.test(text);
}

/**
 * Remove extra punctuation but keep sentence structure
 */
export function cleanPunctuation(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  // Keep Arabic and English punctuation: . ! ? ؟ ، ؛
  // Remove other special characters that might interfere
  return text.replace(/[^\u0600-\u06FF\u0750-\u077F\s.,!?؟،؛a-zA-Z0-9]/g, '');
}

