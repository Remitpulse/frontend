/**
 * Pays the verification fee with Freighter (x402) and asks the agent to check a
 * resource. The result decides whether it is listed in the catalog.
 */
import { wrapFetchWithPayment, x402Client } from "@x402/fetch";
import type { Network } from "@x402/fetch";
import { createPaymentScheme } from "./paymentScheme.js";
import { createFreighterSigner } from "./x402Buy.js";

const API_BASE = import.meta.env.VITE_API_URL ?? "";
const MAINNET = ["public", "mainnet", "pubnet"].includes(
  String(import.meta.env.VITE_STELLAR_NETWORK ?? "").toLowerCase(),
);

export async function verifyResource(
  resource: { id: string; title: string; description?: string | null; externalUrl?: string | null },
  apiKey: string,
): Promise<{ isOriginal: boolean }> {
  const { requestAccess } = await import("@stellar/freighter-api");
  const { address, error } = await requestAccess();
  if (error || !address) throw new Error("Connect your Freighter wallet to pay for verification.");

  const passphrase = MAINNET
    ? "Public Global Stellar Network ; September 2015"
    : "Test SDF Network ; September 2015";
  const network = MAINNET ? "stellar:pubnet" : "stellar:testnet";
  const client = new x402Client().register(
    network as Network,
    createPaymentScheme(createFreighterSigner(address, passphrase), network),
  );

  const content = [
    resource.title,
    resource.description,
    resource.externalUrl && `Source URL: ${resource.externalUrl}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await wrapFetchWithPayment(fetch, client)(`${API_BASE}/verify-content`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey },
    body: JSON.stringify({ content, resourceId: resource.id }),
  });
  if (!res.ok) throw new Error(`Verification failed (HTTP ${res.status}).`);
  return res.json();
}
