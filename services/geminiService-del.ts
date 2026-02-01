
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { DocumentChunk } from "../types";

export const askGemini = async (
  query: string, 
  context: DocumentChunk[]
): Promise<string> => {
  // Always initialize GoogleGenAI with a named apiKey parameter from process.env.API_KEY
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const contextText = context.length > 0 
    ? context.map(c => `[Source: ${c.sourceName}]\n${c.content}`).join('\n\n---\n\n')
    : "No relevant document context found.";

  const prompt = `
You are a helpful assistant powered by Gemini. You have been provided with parts of a document to answer the user's question.

RULES:
1. Use the provided context to answer the question as accurately as possible.
2. If the context doesn't contain the answer, state that you don't know based on the documents provided, but try to be helpful.
3. Keep your response concise and professional.
4. Mention the source document names when citing information.

CONTEXT:
${contextText}

QUESTION:
${query}

YOUR ANSWER:`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.2, // Low temperature for factual RAG
        topP: 0.95,
        topK: 40,
      }
    });

    // Access the text property directly from the GenerateContentResponse object
    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to communicate with Gemini API.");
  }
};
