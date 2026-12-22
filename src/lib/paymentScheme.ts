import { ExactStellarScheme } from "@x402/stellar/exact/client";
import type { ClientStellarSigner } from "@x402/stellar";

/**
 * Payment scheme for the wallet. Stellar runs no public mainnet RPC, so on
 * mainnet the payment library refuses to work until a provider URL is given.
 */
export function createPaymentScheme(
  signer: ClientStellarSigner,
  x402Network: string,
): ExactStellarScheme {
  const url = (import.meta.env.VITE_SOROBAN_RPC_URL as string | undefined)?.trim();
  if (x402Network === "stellar:pubnet" && !url) {
    throw new Error("Payments are not set up on this site yet. You have not been charged.");
  }
  return new ExactStellarScheme(signer, url ? { url } : undefined);
}
