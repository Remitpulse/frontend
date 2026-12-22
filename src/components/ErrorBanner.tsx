import { Icon } from "./ui.js";

interface Props {
  message: string;
  onRetry?: () => void;
}

/** Shown wherever a fetch fails, with an optional retry button. */
export function ErrorBanner({ message, onRetry }: Props) {
  return (
    <div role="alert" className="rp-empty">
      <span style={{ color: "var(--red)" }}>
        <Icon name="warning" size={44} />
      </span>
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rp-btn">
          Try again
        </button>
      )}
    </div>
  );
}
