
import { GoogleGenAI, Type } from "@google/genai";
import { SearchParams, AdResult, GroundingSource } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

/**
 * Expands a single keyword into a list of phrases used in Facebook Ads
 */
export const expandKeywords = async (keyword: string): Promise<string[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Act as a senior Media Buyer. For the niche "${keyword}", list 6-8 specific phrases or "hooks" that advertisers ALWAYS use in their Facebook Ad copy or headlines.
    Examples: "Get a free valuation", "Limited time discount", "Book your demo", "New stock arrived".
    Return ONLY a JSON array of strings.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    return [keyword]; 
  }
};

export const performAdScrape = async (params: SearchParams): Promise<{ ads: AdResult[], sources: GroundingSource[] }> => {
  const currentYear = new Date().getFullYear().toString();
  const query = `site:facebook.com/ads/library "${params.country}" "${params.keyword}" "Started running on" "${currentYear}"`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Find recent Facebook Ad Library pages for: ${query}. Focus on advertisers using the hook: "${params.keyword}".
    Format output as JSON with an "ads" array.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ads: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pageName: { type: Type.STRING },
                adLink: { type: Type.STRING },
                category: { type: Type.STRING },
                status: { type: Type.STRING },
                launchDate: { type: Type.STRING }
              },
              required: ["pageName", "adLink", "launchDate"]
            }
          }
        },
        required: ["ads"]
      }
    },
  });

  let ads: AdResult[] = [];
  try {
    const parsed = JSON.parse(response.text || '{"ads": []}');
    ads = parsed.ads.map((ad: any, idx: number) => ({
      ...ad,
      id: `ad-${Date.now()}-${idx}`
    }));
  } catch (e) {
    console.error("Failed to parse Ads JSON", e);
  }

  const sources: GroundingSource[] = [];
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  chunks.forEach((chunk: any) => {
    if (chunk.web) {
      sources.push({
        uri: chunk.web.uri,
        title: chunk.web.title
      });
    }
  });

  return { ads, sources };
};
