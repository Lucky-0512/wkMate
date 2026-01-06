
import { GoogleGenAI, Type } from "@google/genai";
import { WorksheetConfig, GeneratedOutput, GroundingSource } from "../types";

/**
 * Stage 1: Absolute Topic Identification
 * This forces the model to define the topic based ONLY on the provided URL,
 * preventing inheritance of previous session topics (like "Inertia").
 */
export const verifySourceTopic = async (url: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `EXTRACT SUBJECT: What is the specific academic topic of this lecture URL: "${url}"? 
    Return ONLY the subject name. If inaccessible, return "INACCESSIBLE".`,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  const topic = response.text?.trim() || "Unknown Academic Topic";
  if (topic.includes("INACCESSIBLE")) throw new Error("Target source is unreachable or private.");
  return topic;
};

/**
 * Stage 2: Context-Locked Synthesis
 */
export const generateWorksheetData = async (config: WorksheetConfig): Promise<GeneratedOutput> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Mandatory Memory Clear & Subject Lock
  const lockedSubject = config.url ? await verifySourceTopic(config.url) : "Provided Document Analysis";

  const parts: any[] = [];
  if (config.file) {
    parts.push({
      inlineData: {
        data: config.file.base64,
        mimeType: config.file.mimeType
      }
    });
  }

  // Purely abstracted prompt - zero hardcoded examples
  const prompt = `
    MASTER SUBJECT LOCK: "${lockedSubject}"
    SOURCE: ${config.url || 'Attached Document'}

    DIRECTIVE:
    1. Base 100% of this worksheet on the organic content of "${lockedSubject}" found at the source.
    2. IGNORE ALL PREVIOUS DISCUSSIONS. DO NOT use generic knowledge about unrelated fields.
    3. Generate ${config.questionCount} questions based ONLY on this lecture's logic.
    4. Provide detailed, step-by-step mathematical/logical derivations for every answer.
    
    DIAGRAMS:
    - Include 'diagramPrompt' ONLY if a visual aid is critical (e.g., coordinate system, vector field, geometric proof).
    - Prompt format: A descriptive noun phrase for a technical diagram.

    JSON OUTPUT SCHEMA:
    - synopsis: Comprehensive overview of "${lockedSubject}".
    - questions: Array of {id, content, diagramPrompt?}.
    - answers: Array of {id, finalAnswer, steps: string[], diagramPrompt?}.
    - markingScheme: Technical breakdown.
    - latexCode: Pure LaTeX source.
  `;

  parts.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: { parts: parts },
    config: {
      systemInstruction: `You are a Context-Locked Academic Engine. Your current reality is ONLY "${lockedSubject}". You must extract derivations organically from the source provided. Do not hallucinate or reuse previous session data.`,
      tools: [{ googleSearch: {} }], 
      thinkingConfig: { thinkingBudget: 32768 },
      temperature: 0.0, 
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          synopsis: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                content: { type: Type.STRING },
                diagramPrompt: { type: Type.STRING }
              },
              required: ["id", "content"]
            }
          },
          answers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                finalAnswer: { type: Type.STRING },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                diagramPrompt: { type: Type.STRING }
              },
              required: ["id", "finalAnswer", "steps"]
            }
          },
          markingScheme: { type: Type.STRING },
          latexCode: { type: Type.STRING }
        },
        required: ["synopsis", "questions", "answers", "markingScheme", "latexCode"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Agent failed to process content.");
  const resultData = JSON.parse(text) as GeneratedOutput;

  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (groundingChunks) {
    resultData.groundingSources = groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri
      }));
  }
  
  return resultData;
};

/**
 * Stage 3: Visual Synthesis with Fallback to prevent "Render Fail"
 */
export const generateDiagram = async (prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Strip common command words that might trigger filters
  const cleanPrompt = prompt.replace(/^(Draw|Illustrate|Create|Generate|Show)\s+(a|an)?\s+/i, '').trim();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { text: `Scientific technical line art illustration: ${cleanPrompt}. White background, precise minimalist lines, labeled, pedagogical clarity.` }
        ]
      },
      config: { imageConfig: { aspectRatio: "1:1" } }
    });

    for (const part of response.candidates?.[0]?.content.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
  } catch (error) {
    console.warn("Retrying with simplified visual prompt...", error);
    // Fallback logic
    const fallback = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A simple scientific diagram of ${cleanPrompt} on a white background.` }]
      }
    });
    for (const part of fallback.candidates?.[0]?.content.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Visual Render Error");
};
