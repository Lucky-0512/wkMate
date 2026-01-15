
import { GoogleGenAI, Type } from "@google/genai";
import { WorksheetConfig, GeneratedOutput } from "../types";

/**
 * Strips markdown code blocks and whitespace from AI responses.
 */
const cleanJsonResponse = (text: string): string => {
  return text
    .replace(/^```json\s*/, "")
    .replace(/```$/, "")
    .trim();
};

/**
 * Stage 1: Topic Verification
 */
export const verifySourceTopic = async (config: WorksheetConfig): Promise<string> => {
  if (config.file) return config.file.fileName;
  
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Identify the exact title and academic subject of this lecture resource: "${config.url}".`,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    return response.text?.trim() || "External Resource";
  } catch (e) {
    return "Knowledge Stream";
  }
};

/**
 * Stage 2: Organic Content Synthesis & Extraction
 * Updated to STICK STRICTLY to user criteria.
 */
export const generateWorksheetData = async (config: WorksheetConfig): Promise<GeneratedOutput> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const isFileMode = !!config.file;
  
  const modelName = "gemini-3-flash-preview";
  
  const parts: any[] = [];
  
  if (config.file) {
    parts.push({
      inlineData: {
        data: config.file.base64,
        mimeType: config.file.mimeType
      }
    });
  }

  // The prompt now explicitly demands strict adherence to the criteria box.
  const prompt = `
    ROLE: MASTER PEDAGOGICAL ENGINEER & CONTENT ARCHITECT
    
    PRIMARY DIRECTIVE: 
    You must adhere STRICTLY and ABSOLUTELY to the following user-provided synthesis logic:
    >>> CRITERIA: "${config.criteria || 'Analyze and deconstruct the entire source content comprehensively.'}" <<<
    
    INSTRUCTIONS:
    1. SOURCE ANALYSIS: Deconstruct the ${isFileMode ? 'ATTACHED document' : 'provided URL: ' + config.url}.
    2. CONTENT EXTRACTION: Extract concepts, logic, and data points that align with the CRITERIA above.
    3. PRIORITY: If the CRITERIA specifies a format (MCQ, True/False, Fill-in-blanks, specific difficulty, specific pages), you MUST follow that above all other default behaviors.
    
    REQUIRED OUTPUT STRUCTURE:
    - SYNOPSIS: A structured study guide reflecting the CRITERIA.
    - WORKSHEET: Exactly ${config.questionCount} questions following the CRITERIA.
    - ANSWERS: Solutions with step-by-step logic.
    
    STRICT FORMATTING:
    - Use LaTeX ($...$ and $$...$$) for ALL formulas/technical terms.
    - Return output as valid PURE JSON only.
  `;

  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: parts },
      config: {
        tools: isFileMode ? undefined : [{ googleSearch: {} }],
        temperature: 0.1, // Low temperature for high instruction following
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
                  content: { type: Type.STRING }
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
                  steps: { type: Type.ARRAY, items: { type: Type.STRING } }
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

    const rawText = response.text;
    if (!rawText) throw new Error("Synthesis engine returned empty data.");
    
    return JSON.parse(cleanJsonResponse(rawText)) as GeneratedOutput;
  } catch (e: any) {
    console.error("AI Synthesis Error:", e);
    throw new Error(e.message || "Synthesis failed. Please verify your instructions or file format.");
  }
};

export const refineItem = async (originalContent: string, userInstruction: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Refine this content based on the user instruction.
    INSTRUCTION: "${userInstruction}"
    ORIGINAL CONTENT: "${originalContent}"
    Return ONLY the refined content text.`,
    config: { temperature: 0.2 }
  });
  return response.text?.trim() || originalContent;
};
