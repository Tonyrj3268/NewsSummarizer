import { GoogleGenAI, Type } from "@google/genai";
import { NewsItem } from "../types";

// Helper to sanitize JSON string if the model returns markdown code blocks
const cleanJsonString = (str: string): string => {
  return str.replace(/^```json\s*/, '').replace(/\s*```$/, '');
};

// Now accepts base64Image instead of raw text, and apiKey explicitly
export const analyzePageContent = async (base64Image: string, pageNumber: number, apiKey: string): Promise<NewsItem[]> => {
  if (!apiKey) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey });

  // Define the strict categories provided by the user
  const categories = [
    "財經", "金融", "政治", "社會", "產業", 
    "科技", "房地產", "國際", "兩岸", "社論", "專欄"
  ];

  // Remove the data URL prefix to get just the base64 bytes
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");

  const prompt = `
    Analyze this image of page ${pageNumber} from a news document (PDF).
    Identify distinct news articles, reports, or columns visible in the layout.
    
    Output Format (JSON):
    Return an object with a "newsItems" array. Each item must have:
    - title: Professional headline in Traditional Chinese (extracted or summarized from the visual header).
    - summary: Concise summary (max 2 sentences) in Traditional Chinese.
    - category: Exact match from the allowed list.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Data
            }
          },
          { text: prompt }
        ]
      },
      config: {
        // System instruction for persona and style
        systemInstruction: `
          你是一位專業、嚴謹的新聞分析師與助理。
          
          風格要求：
          1. 語言簡潔、專業、客觀。
          2. 避免使用過於口語化或情緒化的詞語。
          3. 回應時直接切入主題，完全不進行寒暄。
          4. 所有輸出內容（標題、摘要、類別）必須使用繁體中文 (Traditional Chinese)。
          5. 請仔細閱讀圖片中的文字與排版，區分不同的新聞區塊。
          
          允許的分類 (必須精確使用以下詞彙):
          ${categories.join('、')}
        `,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            newsItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  category: { type: Type.STRING }
                },
                required: ["title", "summary", "category"]
              }
            }
          }
        }
      }
    });

    const resultText = response.text;
    if (!resultText) return [];

    const parsed = JSON.parse(cleanJsonString(resultText));
    
    // Map response to our internal type and add page number
    return (parsed.newsItems || []).map((item: any) => ({
      pageNumber,
      title: item.title,
      summary: item.summary,
      category: item.category
    }));

  } catch (error) {
    console.error(`Gemini API error on page ${pageNumber}:`, error);
    // Return a placeholder error item so the process doesn't halt entirely
    return [{
      pageNumber,
      title: "Error Processing Page",
      summary: "Could not analyze this page due to an AI service error.",
      category: "Error"
    }];
  }
};