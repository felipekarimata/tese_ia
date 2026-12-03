/**
 * Modelos Gemini aposentados → substituto atual.
 *
 * Contas/projetos Google criados depois da descontinuação recebem 404
 * ("no longer available to new users") nos modelos 1.5 / 2.0 / 2.5 / 3-pro.
 * Settings salvos, defaults antigos e seleções de usuário ainda podem trazer
 * esses nomes, então todo call-site do SDK passa o modelo por aqui.
 */
const RETIRED_GEMINI_MODELS: Record<string, string> = {
  'gemini-pro': 'gemini-3.1-pro-preview',
  'gemini-1.5-pro': 'gemini-3.1-pro-preview',
  'gemini-2.5-pro': 'gemini-3.1-pro-preview',
  'gemini-3-pro-preview': 'gemini-3.1-pro-preview',
  'gemini-1.5-flash': 'gemini-3.5-flash',
  'gemini-2.0-flash': 'gemini-3.5-flash',
  'gemini-2.0-flash-exp': 'gemini-3.5-flash',
  'gemini-2.5-flash': 'gemini-3.5-flash',
  'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
};

/** Modelo usado quando nenhum é informado. */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash';

export function resolveGeminiModel(model: string | undefined | null): string {
  const name = (model || DEFAULT_GEMINI_MODEL).trim().replace(/^models\//, '');
  const replacement = RETIRED_GEMINI_MODELS[name];
  if (replacement) {
    console.warn(`[GEMINI] modelo aposentado "${name}" → usando "${replacement}"`);
    return replacement;
  }
  return name;
}
