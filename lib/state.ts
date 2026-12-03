import elasticlunr from 'elasticlunr';
import { TranslationProgress } from './translation/types';
import type { Thesis, Chapter, ChapterVersion, ChapterChunk } from './thesis/types';
import type { SkillsSettings } from './skills/types';
import { DEFAULT_SKILLS_SETTINGS } from './skills/types';
import { RECOMMENDED_MODELS } from './ai/model-registry';
import type { Multi3Settings } from './multi-ai/types';
import { DEFAULT_MULTI3_SETTINGS, normalizeMulti3Settings } from './multi-ai/models';
import type { CommandPromptOverrides } from './book-workflow/prompts';

export type Chunk = {
  ix: number;
  pageFrom: number;
  pageTo: number;
  text: string;
};

export type InMemoryDoc = {
  id: string;
  title: string;
  pages: number;
  pathTmp: string;
  chunks: Chunk[];
  index: elasticlunr.Index<any>;
  projectId?: string; // Documento pode pertencer a um projeto
};

export type TranslationJob = {
  id: string;
  documentId: string;
  progress: TranslationProgress;
  outputPath?: string;
  createdAt: Date;
  logs: string[];
};

export type Project = {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
};

// ============================================================================
// THESIS SYSTEM TYPES (In-Memory)
// ============================================================================

/**
 * In-memory thesis with cached chapters
 */
export type ThesisInMemory = Thesis & {
  chapters?: Chapter[]; // Cached chapters (loaded on-demand)
};

/**
 * In-memory chapter version with loaded chunks and index
 */
export type ChapterVersionInMemory = {
  id: string;
  chapter_id: string;
  version_number: number;
  file_path: string;
  pages: number | null;
  chunks: ChapterChunk[]; // Loaded chunks
  index: elasticlunr.Index<any>; // BM25 index for search
  metadata: Record<string, any>;
  created_at: string;
};

export type DocumentSendMode =
  | 'auto'
  | 'whole-document'
  | 'batches'
  | 'rag'
  | 'full-context';

export type DocumentProcessingSettings = {
  mode: DocumentSendMode;
  maxWholeDocumentChars?: number;
  ragTopK?: number;
  fullContextMaxChars?: number;
};

export type Settings = {
  openaiKey: string;
  googleKey: string;
  xaiKey: string;
  anthropicKey: string;
  models: {
    openai: string[];
    gemini: string[];
    grok: string[];
    anthropic: string[];
  };
  multi3: Multi3Settings;
  documentProcessing?: DocumentProcessingSettings;
  skills?: SkillsSettings;
  commandPrompts?: CommandPromptOverrides;
  pricesUSD: {
    [modelName: string]: {
      in: number;
      out: number;
    };
  };
};

export type PublicSettings = Omit<
  Settings,
  'openaiKey' | 'googleKey' | 'xaiKey' | 'anthropicKey'
> & {
  hasOpenaiKey: boolean;
  hasGoogleKey: boolean;
  hasXaiKey: boolean;
  hasAnthropicKey: boolean;
};

export function toPublicSettings(settings: Settings): PublicSettings {
  const { openaiKey, googleKey, xaiKey, anthropicKey, ...rest } = settings;
  return {
    ...rest,
    multi3: normalizeMulti3Settings(settings.multi3, settings.models),
    hasOpenaiKey: Boolean(openaiKey),
    hasGoogleKey: Boolean(googleKey),
    hasXaiKey: Boolean(xaiKey),
    hasAnthropicKey: Boolean(anthropicKey),
  };
}

// Use globalThis para garantir singleton mesmo com hot reload
const globalForState = globalThis as unknown as {
  __appState?: {
    docs: Map<string, InMemoryDoc>;
    translations: Map<string, TranslationJob>;
    projects: Map<string, Project>;
    theses: Map<string, ThesisInMemory>;
    chapterVersions: Map<string, ChapterVersionInMemory>;
    settings: Settings;
  };
};

// Estado em memória (singleton global)
export const state: {
  docs: Map<string, InMemoryDoc>;
  translations: Map<string, TranslationJob>;
  projects: Map<string, Project>;
  theses: Map<string, ThesisInMemory>;
  chapterVersions: Map<string, ChapterVersionInMemory>;
  settings: Settings;
} = globalForState.__appState ?? {
  docs: new Map(),
  translations: new Map(),
  projects: new Map(),
  theses: new Map(),
  chapterVersions: new Map(),
  settings: {
    openaiKey: process.env.OPENAI_API_KEY ?? "",
    googleKey: process.env.GOOGLE_API_KEY ?? "",
    xaiKey: process.env.XAI_API_KEY ?? "",
    anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
    models: {
      openai: [...RECOMMENDED_MODELS.openai],
      gemini: [...RECOMMENDED_MODELS.gemini],
      grok: [...RECOMMENDED_MODELS.grok],
      anthropic: [...RECOMMENDED_MODELS.anthropic]
    },
    multi3: {
      defaultProviders: [...DEFAULT_MULTI3_SETTINGS.defaultProviders],
      defaultModels: { ...DEFAULT_MULTI3_SETTINGS.defaultModels },
      judgeProvider: DEFAULT_MULTI3_SETTINGS.judgeProvider,
    },
    documentProcessing: {
      mode: 'auto',
      maxWholeDocumentChars: 96000,
      ragTopK: 12,
      fullContextMaxChars: 120000,
    },
    skills: { ...DEFAULT_SKILLS_SETTINGS },
    commandPrompts: {},
    pricesUSD: {
      "gpt-5.6-terra": { in: 0.005, out: 0.03 },
      "gpt-5.6-sol": { in: 0.005, out: 0.03 },
      "grok-4.5": { in: 0.002, out: 0.006 },
      "claude-fable-5": { in: 0.01, out: 0.05 },
      "claude-opus-5": { in: 0.005, out: 0.025 },
      // Preços aproximados por 1K tokens (valores legados mantidos para settings antigos)
      "gpt-5.4": { in: 0.0025, out: 0.015 },
      "gpt-5.4-mini": { in: 0.00075, out: 0.0045 },
      "gpt-4o-mini": { in: 0.00015, out: 0.0006 },
      "gpt-4o": { in: 0.005, out: 0.015 },
      // Gemini atuais: estimativa conservadora (por 1K tokens) para o budget por capítulo
      // não ficar zerado. Conferir a tabela oficial do Google e ajustar se preciso.
      "gemini-3.5-flash": { in: 0.0005, out: 0.003 },
      "gemini-3.6-flash": { in: 0.0005, out: 0.003 },
      "gemini-3.5-flash-lite": { in: 0.0001, out: 0.0004 },
      "gemini-3.1-pro-preview": { in: 0.002, out: 0.012 },
      "gemini-3-flash-preview": { in: 0.000075, out: 0.0003 },
      "gemini-2.5-flash": { in: 0.000075, out: 0.0003 },
      "gemini-2.5-flash-lite": { in: 0.00005, out: 0.0002 },
      "gemini-2.5-pro": { in: 0.00125, out: 0.005 },
      "gemini-2.0-flash": { in: 0.000075, out: 0.0003 },
      "gemini-flash-latest": { in: 0.000075, out: 0.0003 },
      "gemini-pro-latest": { in: 0.00125, out: 0.005 },
      "grok-4-1-fast-non-reasoning": { in: 0.0002, out: 0.0005 },
      "grok-4-1-fast-reasoning": { in: 0.0002, out: 0.0005 },
      "grok-4.20-0309-non-reasoning": { in: 0.002, out: 0.006 },
      "grok-4.20-0309-reasoning": { in: 0.002, out: 0.006 },
      "grok-2-1212": { in: 0.002, out: 0.01 },
      "grok-2-vision-1212": { in: 0.002, out: 0.01 },
      "claude-sonnet-4-6": { in: 0.003, out: 0.015 },
      "claude-opus-4-6": { in: 0.005, out: 0.025 },
      "claude-haiku-4-5": { in: 0.001, out: 0.005 },
      "claude-sonnet-4-20250514": { in: 0.003, out: 0.015 },
      "claude-3-5-sonnet-20241022": { in: 0.003, out: 0.015 },
      "claude-3-5-haiku-20241022": { in: 0.0008, out: 0.004 }
    }
  }
};

// Guarda no globalThis para persistir entre hot reloads
if (process.env.NODE_ENV === 'development') {
  globalForState.__appState = state;
}

// Constrói índice BM25 para busca semântica
export function buildIndex(chunks: Chunk[]): elasticlunr.Index<any> {
  const index = elasticlunr<any>(function (this: any) {
    this.addField('text');
    this.setRef('ix');
  });

  chunks.forEach((chunk) => {
    index.addDoc({
      ix: chunk.ix,
      text: chunk.text,
      pageFrom: chunk.pageFrom,
      pageTo: chunk.pageTo
    });
  });

  return index;
}

// Busca top K chunks relevantes
export function searchIndex(
  index: elasticlunr.Index<any>,
  chunks: Chunk[],
  query: string,
  topK: number = 8
): Chunk[] {
  const results = index.search(query, {
    fields: {
      text: { boost: 1 }
    }
  });

  const topResults = results.slice(0, topK);
  const topChunks = topResults
    .map((r) => chunks.find((c) => c.ix === parseInt(r.ref)))
    .filter((c): c is Chunk => c !== undefined);

  return topChunks;
}
