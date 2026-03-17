export interface Persona {
  id: number;
  name: string;
  role: string;
  experienceYears: number;
  contentPreference: string;
  platformBehavior: string;
  painPoints: string[];
  interests: string[];
}

export interface ContentScore {
  hookStrength: number;       // 1-10: Would I stop scrolling?
  engagementLikelihood: number; // 1-10: Would I engage?
  valueScore: number;         // 1-10: Does this teach me something?
  authorityBuilding: number;  // 1-10: Would I follow this person?
  reasoning: string;
}

export interface PersonaScore {
  persona: Persona;
  score: ContentScore;
  aggregate: number;
}

export interface ContentVariant {
  id: number;
  round: number;
  content: string;
  scores: PersonaScore[];
  averageScore: number;
}

export interface RunConfig {
  topic: string;
  draft?: string;
  audience: string;
  personaCount: number;
  rounds: number;
  platform: "twitter" | "linkedin" | "blog";
  outputPath?: string;
}

export interface RunResult {
  config: RunConfig;
  personas: Persona[];
  variants: ContentVariant[];
  winner: ContentVariant;
  improvementPct: number;
}
