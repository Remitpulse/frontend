// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Account, Asset, Keypair, Operation, TransactionBuilder, WebAuth } from "@stellar/stellar-sdk";

const TESTNET = "Test SDF Network ; September 2015";
const user = Keypair.random();
const signTransaction = vi.fn();
vi.mock("@stellar/freighter-api", () => ({ signTransaction }));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fetchMock = vi.fn();

async function load(network?: string) {
  vi.resetModules();
  vi.stubEnv("VITE_STELLAR_NETWORK", network ?? "");
  return import("./ramp.js");
}

beforeEach(() => {
  fetchMock.mockReset();
  signTransaction.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("test network lock", () => {
  it.each([undefined, "", "testnet", " TestNet "])("is on for %j", async (value) => {
    const { rampsAllowed } = await load();
    expect(rampsAllowed(value)).toBe(true);
  });

  it.each(["mainnet", "public", "pubnet", "stellar:pubnet", "main", "anything"])("is off for %j", async (value) => {
    const { rampsAllowed } = await load();
    expect(rampsAllowed(value)).toBe(false);
  });

  it("refuses every call on mainnet without touching the network or the wallet", async () => {
    const ramp = await load("mainnet");
    const address = user.publicKey();
    expect(ramp.RAMPS_ENABLED).toBe(false);
    const calls = [
      ramp.getWalletFunds(address),
      ramp.setUpWallet(address, { exists: false, acceptsUsdc: false, usdc: "0" }),
      ramp.signIn(address),
      ramp.startTransfer("deposit", address, "5", "token", "en"),
      ramp.getTransfer("1", "token"),
      ramp.payTransfer(address, { id: "1", status: "x", amountIn: "5", payTo: { account: address } }),
    ];
    for (const call of calls) await expect(call).rejects.toThrow(/only available on the test network/);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(signTransaction).not.toHaveBeenCalled();
  });
});

describe("getWalletFunds", () => {
  it("counts only USDC from the expected issuer", async () => {
    const { getWalletFunds } = await load();
    fetchMock.mockResolvedValue(json({ balances: [
      { asset_code: "USDC", asset_issuer: "GFAKE", balance: "999.0000000" },
      { asset_type: "native", balance: "10.0000000" },
    ] }));
    expect(await getWalletFunds("G1")).toEqual({ exists: true, acceptsUsdc: false, usdc: "0" });
  });

  it("treats a missing account as new", async () => {
    const { getWalletFunds } = await load();
    fetchMock.mockResolvedValue(json({}, 404));
    expect(await getWalletFunds("G1")).toEqual({ exists: false, acceptsUsdc: false, usdc: "0" });
  });
});

describe("signIn", () => {
  it("never asks the wallet to sign a challenge from someone else", async () => {
    const { signIn } = await load();
    const forged = WebAuth.buildChallengeTx(
      Keypair.random(), user.publicKey(), "testanchor.stellar.org", 300, TESTNET, "testanchor.stellar.org");
    fetchMock.mockResolvedValue(json({ transaction: forged }));
    await expect(signIn(user.publicKey())).rejects.toThrow();
    expect(signTransaction).not.toHaveBeenCalled();
  });

  it("never signs a payment dressed up as a sign-in", async () => {
    const { signIn } = await load();
    const payment = new TransactionBuilder(new Account(user.publicKey(), "1"), { fee: "100", networkPassphrase: TESTNET })
      .addOperation(Operation.payment({ destination: Keypair.random().publicKey(), asset: Asset.native(), amount: "50" }))
      .setTimeout(60).build().toXDR();
    fetchMock.mockResolvedValue(json({ transaction: payment }));
    await expect(signIn(user.publicKey())).rejects.toThrow();
    expect(signTransaction).not.toHaveBeenCalled();
  });
});

describe("payTransfer", () => {
  const payTo = { account: Keypair.random().publicKey(), memo: "42", memoType: "id" };

  it.each([undefined, "0", "-1", "11", "abc"])("refuses an amount of %j", async (amountIn) => {
    const { payTransfer } = await load();
    await expect(payTransfer(user.publicKey(), { id: "1", status: "s", amountIn, payTo })).rejects.toThrow(/Nothing was sent/);
    expect(signTransaction).not.toHaveBeenCalled();
  });

  it("sends test USDC with the provider's memo, and confirms a payment whose reply was lost", async () => {
    const { payTransfer } = await load();
    const { Horizon } = await import("@stellar/stellar-sdk");
    vi.spyOn(Horizon.Server.prototype, "loadAccount").mockResolvedValue(new Account(user.publicKey(), "1") as never);
    vi.spyOn(Horizon.Server.prototype, "submitTransaction").mockRejectedValue(new Error("timeout"));
    let hash = "";
    signTransaction.mockImplementation(async (xdr: string) => {
      const tx = TransactionBuilder.fromXDR(xdr, TESTNET) as any;
      expect(tx.memo.type).toBe("id");
      expect(String(tx.memo.value)).toBe("42");
      expect(tx.operations).toHaveLength(1);
      expect(tx.operations[0]).toMatchObject({ type: "payment", destination: payTo.account, amount: "5.0000000" });
      expect(tx.operations[0].asset.code).toBe("USDC");
      tx.sign(user);
      hash = Buffer.from(tx.hash()).toString("hex");
      return { signedTxXdr: tx.toXDR(), signerAddress: user.publicKey() };
    });
    fetchMock.mockResolvedValue(json({ successful: true }));
    const sent = await payTransfer(user.publicKey(), { id: "1", status: "s", amountIn: "5", payTo });
    expect(sent).toMatch(/^[0-9a-f]{64}$/);
    expect(sent).toBe(hash);
    expect(fetchMock.mock.calls[0][0]).toContain(`/transactions/${hash}`);
  });
});
