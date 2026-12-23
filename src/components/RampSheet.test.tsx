import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "../i18n/config.js";
import * as ramp from "../lib/ramp.js";
import { BuyModal } from "./BuyModal.js";
import { RampSheet } from "./RampSheet.js";

vi.mock("../hooks/useNetworkCheck.js", () => ({ checkNetwork: vi.fn().mockResolvedValue(null) }));
vi.mock("../lib/ramp.js", async (original) => ({
  ...(await original<typeof ramp>()),
  getWalletFunds: vi.fn(),
  setUpWallet: vi.fn(),
  signIn: vi.fn(),
  startTransfer: vi.fn(),
  getTransfer: vi.fn(),
  payTransfer: vi.fn(),
}));

const has = (usdc: string, acceptsUsdc = true) =>
  vi.mocked(ramp.getWalletFunds).mockResolvedValue({ exists: true, acceptsUsdc, usdc });
const sheet = (kind: ramp.RampKind) =>
  render(<RampSheet kind={kind} walletAddress="GWALLET" onClose={vi.fn()} onFinished={vi.fn()} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(ramp.signIn).mockResolvedValue("token");
  vi.mocked(ramp.startTransfer).mockResolvedValue({ id: "t1", url: "https://testanchor.stellar.org/page" });
});

describe("RampSheet", () => {
  it("says it is a test and sets the wallet up before adding funds", async () => {
    has("0", false);
    const user = userEvent.setup();
    sheet("deposit");
    expect(screen.getByText(/no real money moves/i)).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: /set up wallet/i }));
    expect(ramp.setUpWallet).toHaveBeenCalledOnce();
  });

  it("only accepts amounts inside the limits", async () => {
    has("0");
    const user = userEvent.setup();
    sheet("deposit");
    const input = await screen.findByLabelText(/amount in usdc/i);
    const go = screen.getByRole("button", { name: "Continue" });
    expect(go).toBeEnabled();
    for (const bad of ["0.5", "11", "abc", "1.234"]) {
      await user.clear(input);
      await user.type(input, bad);
      expect(go).toBeDisabled();
    }
  });

  it("does not offer a cash-out below the minimum", async () => {
    has("0.4");
    sheet("withdraw");
    expect(await screen.findByText(/at least 1 USDC/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
  });

  it("asks before sending USDC, and sends it once", async () => {
    has("6");
    vi.mocked(ramp.getTransfer).mockResolvedValue({
      id: "t1", status: "pending_user_transfer_start", amountIn: "6", payTo: { account: "GPROVIDER", memo: "1", memoType: "id" },
    });
    const user = userEvent.setup();
    sheet("withdraw");
    await user.click(await screen.findByRole("button", { name: "Continue" }));
    expect(ramp.startTransfer).toHaveBeenCalledWith("withdraw", "GWALLET", "6", "token", "en");
    const send = await screen.findByRole("button", { name: "Send 6 USDC" }, { timeout: 5000 });
    expect(ramp.payTransfer).not.toHaveBeenCalled();
    await user.dblClick(send);
    await waitFor(() => expect(ramp.payTransfer).toHaveBeenCalledOnce());
  }, 12000);

  it("explains a declined request and lets the user start again", async () => {
    has("0");
    vi.mocked(ramp.signIn).mockRejectedValueOnce(new Error("The request was declined in Freighter."));
    const user = userEvent.setup();
    sheet("deposit");
    await user.click(await screen.findByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/declined/i);
    await user.click(screen.getByRole("button", { name: /start again/i }));
    expect(await screen.findByRole("button", { name: "Continue" })).toBeEnabled();
  });
});

describe("BuyModal with a low balance", () => {
  const props = {
    resourceId: "r", resourceTitle: "Report", price: "3", recipient: "GCREATOR", accessUrl: "https://x.test/r",
    walletAddress: "GWALLET", onClose: vi.fn(), onCopyUrl: vi.fn(),
  };

  it("offers Add funds in place of Pay", async () => {
    has("1.25");
    const onAddFunds = vi.fn();
    render(<BuyModal {...props} onAddFunds={onAddFunds} />);
    await userEvent.click(await screen.findByRole("button", { name: "Add funds" }));
    expect(onAddFunds).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: /^pay/i })).toBeNull();
  });

  it("keeps Pay when there is enough, when the balance is unknown, and when the feature is off", async () => {
    has("3");
    const { unmount } = render(<BuyModal {...props} onAddFunds={vi.fn()} />);
    await waitFor(() => expect(ramp.getWalletFunds).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Pay 3 USDC" })).toBeEnabled();
    unmount();

    vi.mocked(ramp.getWalletFunds).mockRejectedValue(new Error("offline"));
    const second = render(<BuyModal {...props} onAddFunds={vi.fn()} />);
    await waitFor(() => expect(ramp.getWalletFunds).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("button", { name: "Pay 3 USDC" })).toBeEnabled();
    second.unmount();

    render(<BuyModal {...props} />);
    expect(ramp.getWalletFunds).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Pay 3 USDC" })).toBeEnabled();
  });
});
