const API_BASE = import.meta.env.VITE_API_URL ?? "";

/** Create a publisher account. The returned API key is shown only once. */
export async function registerPublisher(data: {
  name: string;
  email: string;
  walletAddress: string;
}): Promise<{ apiKey: string }> {
  const res = await fetch(`${API_BASE}/publishers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({ error: undefined }));
    throw new Error(typeof error === "string" ? error : "Could not create the creator account");
  }
  return res.json();
}

/** Throws unless the server recognises the key. */
export async function verifyPublisherKey(apiKey: string): Promise<void> {
  const res = await fetch(`${API_BASE}/publishers/me`, { headers: { "x-api-key": apiKey } });
  if (!res.ok) throw new Error("That API key was not accepted");
}
