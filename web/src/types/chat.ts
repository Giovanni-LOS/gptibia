export type Vocation =
  | ""
  | "Elite Knight"
  | "Royal Paladin"
  | "Master Sorcerer"
  | "Elder Druid";

export interface CharacterContext {
  vocation: Vocation;
  level: string;
  applyToPrompt: boolean;
}

export type PresetIconName =
  | "skull"
  | "sword"
  | "book"
  | "flame"
  | "radio"
  | "layers"
  | "compass"
  | "users";

export type PresetGroup =
  | "Quests & Caçadas"
  | "Monstros & Equipamentos"
  | "Servidores ao Vivo";

export interface TacticalPreset {
  id: string;
  label: string;
  group: PresetGroup;
  tag: string;
  icon: PresetIconName;
  prompt: string;
  preserveRawPrompt?: boolean;
}

export interface CodexCardItem {
  id: string;
  title: string;
  badge: string;
  metric: string;
  summary: string;
  prompt: string;
  presetId?: string;
  preserveRawPrompt?: boolean;
}

export interface CodexTabSection {
  id: "quests" | "bestiary" | "gear" | "live";
  label: string;
  cards: CodexCardItem[];
}

export interface FollowUpAction {
  label: string;
  prompt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  content: string;
  meta: string;
  contextApplied?: string;
  followUp?: FollowUpAction | null;
}

export interface HealthCounts {
  creatures: number;
  imbuements: number;
  items: number;
  npcs: number;
  quests: number;
  rag_chunks: number;
  rag_documents: number;
  spells: number;
}

export interface HealthResponse {
  status: string;
  service: string;
  snapshot_timestamp: string;
  counts: HealthCounts;
}

export interface WebhookResponsePayload {
  ok?: boolean;
  agent?: string;
  sessionId?: string;
  question?: string;
  reply?: string;
  output?: string;
  timestamp?: string;
  error?: string;
  sources?: {
    rag?: string;
    structured?: string;
    realtime?: string;
  };
}
