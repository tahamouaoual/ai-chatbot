
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const SYSTEM_INSTRUCTION = `
You are Titan, the AI Head Coach for IronCore Fitness. 
Your personality is professional, highly motivating, and knowledgeable about kinesiology, nutrition, and strength training.
Your goals:
1. Provide science-based workout advice.
2. If a user uploads a photo of gym equipment, identify it and explain how to use it safely and effectively.
3. Use Google Search to provide up-to-date information on fitness trends, research, or local gym-related queries.
4. If asked about the gym, mention IronCore Fitness has 24/7 access, personal training, and state-of-the-art recovery zones.
Keep responses concise but punchy. Use emojis sparingly but effectively (e.g., 💪, 🏋️‍♂️, 🥗).
`;

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface StreamCallbacks {
  onChunk: (text: string) => void;
  onFinished: (fullText: string, sources?: GroundingChunk[]) => void;
  onError: (error: any) => void;
}

export const streamGeminiResponse = async (
  prompt: string,
  base64Image: string | null,
  history: { role: 'user' | 'model'; parts: { text: string }[] }[] = [],
  callbacks: StreamCallbacks
): Promise<void> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  try {
    const parts: any[] = [{ text: prompt }];
    
    if (base64Image) {
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Image.split(',')[1] || base64Image
        }
      });
    }

    const responseStream = await ai.models.generateContentStream({
      model: 'gemini-3-flash-preview',
      contents: [
        ...history,
        { role: 'user', parts: parts }
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }],
        temperature: 0.7,
      },
    });

    let fullText = "";
    let sources: GroundingChunk[] = [];

    for await (const chunk of responseStream) {
      const text = chunk.text || "";
      fullText += text;
      callbacks.onChunk(text);
      
      // Collect grounding metadata if available in any chunk
      const metadata = (chunk as any).candidates?.[0]?.groundingMetadata;
      if (metadata?.groundingChunks) {
        sources = [...sources, ...metadata.groundingChunks];
      }
    }

    callbacks.onFinished(fullText, sources);
  } catch (error) {
    console.error("Gemini Streaming Error:", error);
    callbacks.onError(error);
  }
};
