/**
 * Add funds and cash out, on the Stellar test network only.
 *
 * Uses the open Stellar standards for moving between cash and a wallet: SEP-10
 * to sign in and SEP-24 for the provider's own page. The provider here is the
 * Stellar Development Foundation's public test service. It moves test USDC and
 * never touches a bank.
 *
 * Remitpulse never holds the money. USDC goes from the provider to the user's
 * own wallet, or from their wallet to the provider, and they sign each step.
 *
 * Going live needs a licensed provider and legal sign-off. Until then
 * `RAMPS_ENABLED` is false on mainnet and every call here refuses to run.
 */
const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

/** Only an unset or explicit testnet setting counts. Anything else is off. */
export function rampsAllowed(network: string | undefined): boolean {
  const value = (network ?? "").trim().toLowerCase();
  return value === "" || value === "testnet";
}

export const RAMPS_ENABLED = rampsAllowed(import.meta.env.VITE_STELLAR_NETWORK as string | undefined);

/** Published at https://testanchor.stellar.org/.well-known/stellar.toml */
const PROVIDER = {
  domain: "testanchor.stellar.org",
  auth: "https://testanchor.stellar.org/auth",
  transfers: "https://testanchor.stellar.org/sep24",
  signingKey: "GCHLHDBOKG2JWMJQBTLSL5XG6NO7ESXI2TAQKZXCXWXB5WI2X6W233PR",
} as const;

const HORIZON = "https://horizon-testnet.stellar.org";
const FRIENDBOT = "https://friendbot.stellar.org";
const USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

/** The test service's own limits, in USDC. */
export const MIN_AMOUNT = 1;
export const MAX_AMOUNT = 10;

export type RampKind = "deposit" | "withdraw";

export interface WalletFunds {
  /** The account exists on the network. */
  exists: boolean;
  /** The account has agreed to hold USDC. */
  acceptsUsdc: boolean;
  /** USDC balance, "0" when there is none. */
  usdc: string;
}

export interface Transfer {
  id: string;
  status: string;
  amountIn?: string;
  message?: string;
  moreInfoUrl?: string;
  /** Where to send USDC, once the provider is ready for a withdrawal. */
  payTo?: { account: string; memo?: string; memoType?: string };
}

function assertTestnet(): void {
  if (!RAMPS_ENABLED) throw new Error("Adding funds and cashing out are only available on the test network.");
}

async function readJson(res: Response, fallback: string): Promise<any> {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(typeof body?.error === "string" ? body.error : fallback);
  return body;
}

/** Reads what the wallet holds. */
export async function getWalletFunds(address: string): Promise<WalletFunds> {
  assertTestnet();
  const res = await fetch(`${HORIZON}/accounts/${encodeURIComponent(address)}`);
  if (res.status === 404) return { exists: false, acceptsUsdc: false, usdc: "0" };
  const account = await readJson(res, "Your balance could not be loaded.");
  const line = (account.balances ?? []).find(
    (b: any) => b.asset_code === "USDC" && b.asset_issuer === USDC_ISSUER,
  );
  return { exists: true, acceptsUsdc: Boolean(line), usdc: line?.balance ?? "0" };
}

async function signWithWallet(xdr: string, address: string): Promise<string> {
  const { signTransaction } = await import("@stellar/freighter-api");
  const res = await signTransaction(xdr, { networkPassphrase: TESTNET_PASSPHRASE, address });
  if (res.error) throw new Error(res.error.message || "The request was declined in Freighter.");
  if (res.signerAddress && res.signerAddress !== address) {
    throw new Error("Freighter signed with a different account. Switch back and try again.");
  }
  return res.signedTxXdr;
}

/** Builds, signs and sends one operation from the user's own account. */
async function submit(
  address: string,
  build: (sdk: typeof import("@stellar/stellar-sdk")) => { operation: any; memo?: any },
): Promise<string> {
  const sdk = await import("@stellar/stellar-sdk");
  const server = new sdk.Horizon.Server(HORIZON);
  const { operation, memo } = build(sdk);
  const builder = new sdk.TransactionBuilder(await server.loadAccount(address), {
    fee: sdk.BASE_FEE,
    networkPassphrase: TESTNET_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(180);
  if (memo) builder.addMemo(memo);
  const signed = sdk.TransactionBuilder.fromXDR(
    await signWithWallet(builder.build().toXDR(), address),
    TESTNET_PASSPHRASE,
  );
  const hash = Array.from(signed.hash(), (byte) => byte.toString(16).padStart(2, "0")).join("");
  try {
    await server.submitTransaction(signed);
  } catch (err) {
    // A slow reply does not mean it failed. Look before saying so, or a second
    // try could send the money twice.
    for (let i = 0; i < 6; i++) {
      const found = await fetch(`${HORIZON}/transactions/${hash}`).catch(() => null);
      if (found?.ok) {
        if ((await found.json()).successful) return hash;
        break;
      }
      if ((err as any)?.response?.status === 400) break;
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    throw new Error("The network did not accept this transaction. Check your wallet before trying again.");
  }
  return hash;
}

/** Creates the test account if needed and lets it hold USDC. */
export async function setUpWallet(address: string, funds: WalletFunds): Promise<void> {
  assertTestnet();
  if (!funds.exists) {
    const res = await fetch(`${FRIENDBOT}?addr=${encodeURIComponent(address)}`);
    if (!res.ok) throw new Error("The test account could not be created. Try again in a moment.");
  }
  if (!funds.acceptsUsdc) {
    await submit(address, (sdk) => ({
      operation: sdk.Operation.changeTrust({ asset: new sdk.Asset("USDC", USDC_ISSUER) }),
    }));
  }
}

/** Signs in to the provider with the wallet. Returns a short-lived token. */
export async function signIn(address: string): Promise<string> {
  assertTestnet();
  const query = new URLSearchParams({ account: address, home_domain: PROVIDER.domain });
  const challenge = await readJson(await fetch(`${PROVIDER.auth}?${query}`), "The cash service did not respond.");

  // Refuse to sign anything that is not a genuine sign-in request from them.
  const { WebAuth } = await import("@stellar/stellar-sdk");
  const { clientAccountID } = WebAuth.readChallengeTx(
    challenge.transaction,
    PROVIDER.signingKey,
    TESTNET_PASSPHRASE,
    PROVIDER.domain,
    PROVIDER.domain,
  );
  if (clientAccountID !== address) throw new Error("The sign-in request was for a different wallet.");

  const transaction = await signWithWallet(challenge.transaction, address);
  const { token } = await readJson(
    await fetch(PROVIDER.auth, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transaction }),
    }),
    "Sign-in to the cash service failed.",
  );
  if (!token) throw new Error("Sign-in to the cash service failed.");
  return token;
}

/** Starts a transfer and returns the provider's page to finish it on. */
export async function startTransfer(
  kind: RampKind,
  address: string,
  amount: string,
  token: string,
  lang: string,
): Promise<{ id: string; url: string }> {
  assertTestnet();
  const { id, url } = await readJson(
    await fetch(`${PROVIDER.transfers}/transactions/${kind}/interactive`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ asset_code: "USDC", asset_issuer: USDC_ISSUER, account: address, amount, lang }),
    }),
    "The transfer could not be started.",
  );
  if (!id || !/^https:\/\//.test(url ?? "")) throw new Error("The transfer could not be started.");
  return { id, url };
}

export async function getTransfer(id: string, token: string): Promise<Transfer> {
  assertTestnet();
  const { transaction: t } = await readJson(
    await fetch(`${PROVIDER.transfers}/transaction?id=${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
    "The transfer could not be checked.",
  );
  return {
    id: t.id,
    status: t.status,
    amountIn: t.amount_in,
    message: t.message,
    moreInfoUrl: /^https:\/\//.test(t.more_info_url ?? "") ? t.more_info_url : undefined,
    payTo: t.withdraw_anchor_account
      ? { account: t.withdraw_anchor_account, memo: t.withdraw_memo, memoType: t.withdraw_memo_type }
      : undefined,
  };
}

/** Sends the USDC for a cash-out from the user's wallet to the provider. */
export async function payTransfer(address: string, transfer: Transfer): Promise<string> {
  assertTestnet();
  const { payTo, amountIn } = transfer;
  const amount = Number(amountIn);
  if (!payTo || !amountIn || !(amount > 0) || amount > MAX_AMOUNT) {
    throw new Error("The cash service sent details that do not look right. Nothing was sent.");
  }
  return submit(address, (sdk) => {
    const memo = !payTo.memo
      ? undefined
      : payTo.memoType === "id"
        ? sdk.Memo.id(payTo.memo)
        : payTo.memoType === "hash"
          ? sdk.Memo.hash(Uint8Array.from(atob(payTo.memo), (c) => c.charCodeAt(0)) as any)
          : sdk.Memo.text(payTo.memo);
    return {
      operation: sdk.Operation.payment({
        destination: payTo.account,
        asset: new sdk.Asset("USDC", USDC_ISSUER),
        amount: amountIn,
      }),
      memo,
    };
  });
}
