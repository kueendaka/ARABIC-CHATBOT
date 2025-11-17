import OpenAI from 'openai';
import { normalizeForSearch } from './normalization';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    // Normalize text before generating embedding for better search quality
    const normalizedText = normalizeForSearch(text);
    
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small', // Good multilingual support including Arabic
      input: normalizedText,
    });
    
    return response.data[0].embedding;
  } catch (error) {
    console.error('Error generating embedding:', error);
    throw new Error('Failed to generate embedding');
  }
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  try {
    // Normalize all texts before generating embeddings
    const normalizedTexts = texts.map(text => normalizeForSearch(text));
    
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: normalizedTexts,
    });
    
    return response.data.map(item => item.embedding);
  } catch (error) {
    console.error('Error generating embeddings:', error);
    throw new Error('Failed to generate embeddings');
  }
}

