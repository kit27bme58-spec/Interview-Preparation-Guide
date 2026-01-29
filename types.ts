
export enum InterviewType {
  TECHNICAL = 'Technical',
  HR = 'HR',
  BEHAVIORAL = 'Behavioral',
  CODING = 'Coding'
}

export interface InterviewConfig {
  role: string;
  type: InterviewType;
  language?: string;
  experienceLevel: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface InterviewFeedback {
  overallSummary: string;
  technicalAssessment: string;
  communicationClarity: string;
  strengths: string[];
  areasForImprovement: string[];
  tips: string[];
  technicalScore: number;
  communicationScore: number;
}
