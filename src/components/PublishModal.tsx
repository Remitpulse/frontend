import React, { useState } from "react";
import { publishLinkResource, publishFileResource } from "../api/resources.js";
import { Icon, Notice, Segmented, Sheet } from "./ui.js";

interface Props {
  apiKey: string;
  onClose: () => void;
  onPublished: () => void;
}

type PublishType = "link" | "file";
type Step = "form" | "submitting" | "success" | "error";

export function PublishModal({ apiKey, onClose, onPublished }: Props) {
  const [publishType, setPublishType] = useState<PublishType>("link");
  const [step, setStep] = useState<Step>("form");
  const [errorMsg, setErrorMsg] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStep("submitting");
    setErrorMsg("");

    try {
      if (publishType === "link") {
        await publishLinkResource(
          { title, description: description || undefined, price, externalUrl },
          apiKey,
        );
      } else {
        if (!file) throw new Error("Please select a file");
        const formData = new FormData();
        formData.append("title", title);
        if (description) formData.append("description", description);
        formData.append("price", price);
        formData.append("file", file);
        await publishFileResource(formData, apiKey);
      }
      setStep("success");
      onPublished();
    } catch (err: any) {
      setErrorMsg(err?.message ?? "Publish failed");
      setStep("error");
    }
  }

  if (step === "success") {
    return (
      <Sheet title="Publish a resource" onClose={onClose}>
        <div className="rp-done">
          <Icon name="check" />
          Published!
        </div>
        <p className="rp-secondary text-center">
          Open My Vault and choose Verify, then Register. It appears in the catalog once both are
          done. Verification costs a small USDC fee.
        </p>
        <button type="button" onClick={onClose} className="rp-btn rp-btn--primary rp-btn--block">
          Done
        </button>
      </Sheet>
    );
  }

  const submitting = step === "submitting";

  return (
    <Sheet title="Publish a resource" onClose={onClose} locked={submitting}>
      <form onSubmit={handleSubmit}>
        <Segmented
          label="What are you publishing?"
          value={publishType}
          onChange={setPublishType}
          options={[
            { value: "link", label: "Link" },
            { value: "file", label: "File upload" },
          ]}
        />

        <label className="rp-field">
          <span>Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="rp-input"
            placeholder="My dataset"
          />
        </label>

        <label className="rp-field">
          <span>Description (optional)</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="rp-input"
            placeholder="What buyers get"
          />
        </label>

        <label className="rp-field">
          <span>Price (USDC)</span>
          <input
            type="text"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            pattern="^\d+(\.\d+)?$"
            title="A number such as 0.50"
            className="rp-input"
            placeholder="0.50"
          />
        </label>

        {publishType === "link" ? (
          <label className="rp-field">
            <span>External URL</span>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              required
              className="rp-input"
              placeholder="https://example.com/data.csv"
            />
          </label>
        ) : (
          <label className="rp-field">
            <span>File</span>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              required
              className="rp-input"
            />
          </label>
        )}

        {step === "error" && (
          <Notice tone="red" role="alert">
            {errorMsg}
          </Notice>
        )}

        <button type="submit" disabled={submitting} className="rp-btn rp-btn--primary rp-btn--block">
          {submitting ? "Publishing…" : "Publish"}
        </button>
      </form>
    </Sheet>
  );
}
