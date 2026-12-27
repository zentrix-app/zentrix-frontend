import { parseRate } from '../format';

/** Rates typed but not saved, by F1 id. Outlives the form, which unmounts with its dialog. */
export interface RateDrafts {
  read: (agentId: string) => string | undefined;
  write: (agentId: string, text: string, currentRate: number | null) => void;
  clear: (agentId: string) => void;
}

export function createRateDrafts(): RateDrafts {
  const texts = new Map<string, string>();
  return {
    read: (agentId) => texts.get(agentId),
    write: (agentId, text, currentRate) => {
      // Back at the active rate: nothing to keep, and it must not outlive a later rate change
      if (parseRate(text) === currentRate) texts.delete(agentId);
      else texts.set(agentId, text);
    },
    clear: (agentId) => void texts.delete(agentId)
  };
}
