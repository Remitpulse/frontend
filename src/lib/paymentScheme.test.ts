import { afterEach, describe, expect, it, vi } from "vitest";
import { createPaymentScheme } from "./paymentScheme.js";

const signer = { address: "GBUYER" } as never;
afterEach(() => vi.unstubAllEnvs());

describe("createPaymentScheme", () => {
  it("works on testnet without extra setup", () => {
    vi.stubEnv("VITE_SOROBAN_RPC_URL", "");
    expect(createPaymentScheme(signer, "stellar:testnet").scheme).toBe("exact");
  });

  it("stops before paying on mainnet when no provider is set", () => {
    vi.stubEnv("VITE_SOROBAN_RPC_URL", "");
    expect(() => createPaymentScheme(signer, "stellar:pubnet")).toThrow(/not been charged/);
  });

  it("works on mainnet with a provider", () => {
    vi.stubEnv("VITE_SOROBAN_RPC_URL", "https://rpc.example.com");
    expect(createPaymentScheme(signer, "stellar:pubnet").scheme).toBe("exact");
  });
});
