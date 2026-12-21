import { useCallback, useState } from "react";

const STORAGE_KEY = "remitpulse-publisher-key";

function read(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * The signed-in creator's own API key. It is entered at runtime and kept for
 * this browser tab only, so no key is ever built into the public bundle.
 */
export function usePublisherKey() {
  const [apiKey, setApiKey] = useState(read);

  const signIn = useCallback((key: string) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, key);
    } catch {
      /* storage unavailable: stay signed in until reload */
    }
    setApiKey(key);
  }, []);

  const signOut = useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing stored */
    }
    setApiKey("");
  }, []);

  return { apiKey, signIn, signOut };
}
