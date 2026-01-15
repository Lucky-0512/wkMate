
export interface FileData {
  base64: string;
  mimeType: string;
  fileName: string;
}

export interface WorksheetConfig {
  url: string;
  file?: FileData;
  style: string;
  questionCount: number;
  criteria: string;
}

export interface Answer {
  id: number;
  finalAnswer: string;
  steps: string[];
  diagramPrompt?: string;
  imageUrl?: string;
}

export interface Question {
  id: number;
  content: string;
  diagramPrompt?: string;
  imageUrl?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface GeneratedOutput {
  synopsis: string;
  questions: Question[];
  answers: Answer[];
  markingScheme: string;
  latexCode: string;
  groundingSources?: GroundingSource[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  FLUSHING = 'FLUSHING',
  VALIDATING = 'VALIDATING',
  ANALYZING = 'ANALYZING',
  DRAWING = 'DRAWING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
