
import { GoogleGenAI, Type } from "@google/genai";
import { WorksheetConfig, GeneratedOutput, GroundingSource } from "../types";

export const generateWorksheetData = async (config: WorksheetConfig): Promise<GeneratedOutput> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const parts: any[] = [];
  
  if (config.file) {
    parts.push({
      inlineData: {
        data: config.file.base64,
        mimeType: config.file.mimeType
      }
    });
  }

  // Use a freshness token (timestamp) to ensure the model doesn't stick to a cached response
  const freshnessToken = Date.now().toString();

  const prompt = `
    MASTER DIRECTIVE: YOU ARE A SOURCE-LOCKED PEDAGOGICAL AGENT.
    FRESHNESS TOKEN: ${freshnessToken} (Ensure this generation is distinct from previous versions).
    
    CRITICAL MISSION: 
    Analyze the provided URL (${config.url || 'None'}) and/or attached lecture data. 
    Your primary goal is TOPIC FIDELITY and RELEVANCE ACCURACY.
    
    SPECIFICATIONS:
    - Number of Questions requested: ${config.questionCount}
    - Custom Criteria/Style: ${config.criteria || 'Standard Academic Excellence'}
    
    DIAGRAM LOGIC (STRICT SELECTIVITY):
    - DO NOT provide a "diagramPrompt" for every question.
    - DIAGRAMS ARE SUPPORTIVE AND SUBJECTED TO QUESTION TYPE AND NEED.
    - ONLY include a "diagramPrompt" if the question fundamentally requires a visual aid (e.g., Free Body Diagrams, complex pulleys, circuit diagrams, geometric proofs, molecular structures, or graphs).
    - For theoretical, definition-based, or standard text-only calculation questions, OMIT the "diagramPrompt" field.
    - If providing a prompt, it must be a highly descriptive, technical instruction for an image generator. 
    Example: "A clean black and white technical line drawing of a 30-degree inclined plane with a block and labeled force arrows."

    DELIVERABLES:
    1. SYNOPSIS: Structured, in-depth summary of the lecture key concepts.
    2. QUESTIONS: Exactly ${config.questionCount} questions. Ensure a mix of difficulty.
    3. ANSWER KEY: Detailed logic and step-by-step explanations for every question.
    4. MARKING SCHEME: Professional grading rubric.
    5. LATEX SOURCE: Valid, professional LaTeX build code for the entire worksheet.

    OUTPUT FORMAT: JSON ONLY. Use valid LaTeX ($...$ and $$...$$) for all mathematical expressions.
  `;

  parts.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: { parts: parts },
    config: {
      systemInstruction: `You are a world-class academic content creator. Produce exactly ${config.questionCount} questions. Only generate diagram prompts for questions that truly benefit from a visual representation.`,
      tools: [{ googleSearch: {} }], 
      thinkingConfig: { thinkingBudget: 15000 },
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
                diagramPrompt: { 
                  type: Type.STRING, 
                  description: "Technical description for an image generator. ONLY include this if the question REQUIRES a visual aid (e.g., physics diagrams, geometry, molecular structures)." 
                }
              },
              required: ["id", "content"]
            }
          },
          answerKey: { type: Type.STRING },
          markingScheme: { type: Type.STRING },
          latexCode: { type: Type.STRING }
        },
        required: ["synopsis", "questions", "answerKey", "markingScheme", "latexCode"]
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

export const generateDiagram = async (prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { text: `Create a professional, clear, black and white technical scientific diagram for a textbook: ${prompt}. Use clean lines and high contrast. No background.` }
      ]
    },
    config: {
      imageConfig: { aspectRatio: "1:1" }
    }
  });

  for (const part of response.candidates?.[0]?.content.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to generate diagram");
};
