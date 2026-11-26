export type AiAssistantMode = "universal" | "coding" | "math" | "aptitude" | "notes";

export type OpenAiAssistantOptions = {
  prompt?: string;
  autoSend?: boolean;
  mode?: AiAssistantMode;
  expanded?: boolean;
  newChat?: boolean;
};

const EVENT_NAME = "mystudyspace:open-ai-assistant";

export function openAiAssistant(options: OpenAiAssistantOptions = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OpenAiAssistantOptions>(EVENT_NAME, { detail: options }));
}

export function subscribeOpenAiAssistant(
  handler: (options: OpenAiAssistantOptions) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<OpenAiAssistantOptions>;
    handler(custom.detail ?? {});
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
