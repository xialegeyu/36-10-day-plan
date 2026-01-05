import { GoogleGenAI, Type } from "@google/genai";
import { AIDailyPlanResponse } from "../types";

const apiKey = process.env.API_KEY || '';

// Safely initialize the AI client only when needed to handle missing keys gracefully in UI
const getAIClient = () => {
  if (!apiKey) {
    console.warn("API Key is missing. AI features will be disabled.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateDailyPlan = async (goal: string): Promise<string[]> => {
  const ai = getAIClient();
  if (!ai) throw new Error("API Key not configured");

  const prompt = `
    I have a 10-day sprint goal: "${goal}".
    
    Please generate a specific, logical day-by-day action plan (10 days) to achieve this.
    Return ONLY a JSON object with a "days" array containing exactly 10 strings.
    Each string should be a concise task (under 15 words) for that specific day.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            days: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of 10 daily tasks."
            }
          }
        }
      }
    });

    const jsonText = response.text || "{}";
    const data = JSON.parse(jsonText) as AIDailyPlanResponse;
    
    if (data.days && Array.isArray(data.days)) {
      // Ensure we have exactly 10, or fill/truncate
      const result = data.days.slice(0, 10);
      while (result.length < 10) {
        result.push("Continue progress...");
      }
      return result;
    }
    return Array(10).fill("");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const generateThemeImage = async (goal: string): Promise<string | null> => {
  const ai = getAIClient();
  if (!ai) throw new Error("API Key not configured");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
            { text: `Generate a very simple, flat, minimalist vector icon representing the goal: "${goal}". Use thick lines, flat colors, no shading, and no 3D effects. The design must be extremely simple and clear like a standard emoji. White background.` }
        ]
      },
    });

    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
                return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
        }
    }
    return null;
  } catch (error) {
    console.error("Gemini Image Gen Error:", error);
    throw error;
  }
};