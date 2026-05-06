import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface DiaryEntry {
  title: string;
  date: string;
  content: string;
  mood: string;
  summary: string;
  keyEmotions: string[];
  mainEvents: string[];
}

export async function transformLetterToDiary(letter: string, recipient?: string): Promise<DiaryEntry> {
  const prompt = `
    Transform the following raw, aimless letter into a polished, reflective diary entry.
    The letter was addressed "To: ${recipient || 'the unknown'}".
    The letter might be messy, emotional, or fragmented. 
    Your goal is to extract the core sentiment and events, and rewrite them into a concise, cohesive journal entry and a brief summary.
    
    Letter:
    """
    ${letter}
    """
    
    Please provide the output in JSON format with the following keys:
    - title: A poetic title for the entry.
    - date: A string representing a likely date or moment (e.g., "A Tuesday in late Autumn").
    - content: The rewritten journal entry (keep it polished and reflective).
    - summary: A very concise summary of the letter's core message.
    - mood: A single word describing the overall mood.
    - keyEmotions: An array of 2-4 key emotions identified in the text.
    - mainEvents: An array of significant events or thoughts mentioned.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            date: { type: Type.STRING },
            content: { type: Type.STRING },
            summary: { type: Type.STRING },
            mood: { type: Type.STRING },
            keyEmotions: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            mainEvents: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
          },
          required: ["title", "date", "content", "summary", "mood", "keyEmotions", "mainEvents"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return result as DiaryEntry;
  } catch (error) {
    console.error("Error transforming letter:", error);
    throw new Error("Failed to process the letter. The abyss is silent tonight.");
  }
}
