import { NextRequest, NextResponse } from 'next/server';
import { hybridSearch } from '@/lib/vector-store';
import { generateEmbedding } from '@/lib/embeddings';
import { generateResponse } from '@/lib/llm';
import { validateQuery, validateResponse, sanitizeResponse } from '@/lib/guardrails';
import { normalizeForSearch } from '@/lib/normalization';

const COLLECTION_NAME = process.env.QDRANT_COLLECTION_NAME || 'arabic_documents';

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Validate query with guardrails
    const validation = validateQuery(message);
    if (validation.shouldBlock) {
      return NextResponse.json({
        response: validation.reason || 'لا يمكنني معالجة هذا الاستعلام',
        sources: [],
        blocked: true,
      });
    }

    // Normalize query for better search
    const normalizedQuery = normalizeForSearch(message);
    
    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(normalizedQuery);

    // Use hybrid search: combines vector (semantic) + keyword search
    const searchResults = await hybridSearch(
      COLLECTION_NAME,
      queryEmbedding,
      normalizedQuery,
      5, // Get top 5 most relevant chunks
      0.7, // 70% weight for vector search
      0.3  // 30% weight for keyword search
    );

    if (!searchResults.documents || searchResults.documents.length === 0) {
      return NextResponse.json({
        response: 'عذراً، لم أجد معلومات ذات صلة في قاعدة البيانات. يرجى التأكد من تحميل الوثائق أولاً.',
        sources: [],
      });
    }

    // Generate response using LLM with retrieved context
    let response = await generateResponse(message, searchResults.documents);

    // Validate and sanitize response
    const responseValidation = validateResponse(response);
    if (responseValidation.shouldBlock) {
      response = 'عذراً، لا يمكنني تقديم رد على هذا السؤال.';
    } else {
      // Sanitize response to remove any potentially harmful content
      response = sanitizeResponse(response);
    }

    // Warn if query was out of scope
    const warning = validation.reason && !validation.shouldBlock 
      ? validation.reason 
      : undefined;

    return NextResponse.json({
      response,
      sources: searchResults.documents.slice(0, 3), // Return top 3 sources
      warning,
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      {
        error: 'حدث خطأ أثناء معالجة طلبك',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

