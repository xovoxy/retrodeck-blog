import { GoogleGenAI, Type } from "@google/genai";
import { Article } from "../types";

// Random covers for generated content
const GENERATED_COVERS = [
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=500", // Abstract liquid
  "https://images.unsplash.com/photo-1614728853913-1e22ba800361?auto=format&fit=crop&q=80&w=500", // Abstract particles
  "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&q=80&w=500", // Abstract mesh
  "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=500", // Cyberpunk city
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=500"  // Space network
];

export const getRandomCover = () => {
    return GENERATED_COVERS[Math.floor(Math.random() * GENERATED_COVERS.length)];
};

export const generateBlogTrack = async (topic: string): Promise<Article> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `Write a creative and engaging tech blog post about: "${topic}". 
  The content MUST be in Chinese (Simplified).
  It should be formatted as a JSON object.
  The content should be in Markdown format, around 300-500 words.
  Make it sound slightly retro-futuristic or cyberpunk if possible.
  For the 'duration' field, use Chinese format like '5 分钟'.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            content: { type: Type.STRING },
            duration: { type: Type.STRING },
          },
          required: ["title", "author", "content", "duration"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");

    return {
      id: crypto.randomUUID(),
      title: data.title || "未知信号",
      author: data.author || "佚名",
      duration: data.duration || "5 分钟",
      content: data.content || "检测到数据损坏。",
    };
  } catch (error) {
    console.error("Gemini generation error:", error);
    throw error;
  }
};