import { useEffect } from "react";

export type StatusModalVariant = "granted" | "denied";

interface StatusModalProps {
  variant: StatusModalVariant;
  /**
   * The actual message to show -- the backend's `successResponse(data,
   * message)` message on success, or a thrown NexusError's `.message` on
   * failure. Never a hardcoded placeholder: whatever the backend (or the
   * catch block) actually said is what gets rendered here.
   */
  message: string;
  onClose: () => void;
}

/**
 * The "ACCESS GRANTED" / "ACCESS DENIED" HUD-style popup used across the
 * site to surface a backend response or error. Always driven by real data:
 * `message` is read straight from a successResponse()'s `message` or a
 * NexusError's `.message` by the caller (see useStatusModal()) -- this
 * component never invents its own copy beyond the "ACCESS GRANTED"/"ACCESS
 * DENIED" heading itself.
 */
export default function StatusModal({ variant, message, onClose }: StatusModalProps) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const isDenied = variant === "denied";

  return (
    <div
      className={`status-modal-overlay show ${isDenied ? "status-modal-denied" : "status-modal-granted"}`}
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      onClick={onClose}
    >
      <div className="status-modal-content" onClick={(e) => e.stopPropagation()}>
        {isDenied ? (
          <>
            <div className="status-modal-warning">
              <svg viewBox="0 0 200 180" fill="none" aria-hidden="true">
                <path d="M100 8 L190 165 H10 Z" stroke="#ff1010" strokeWidth={7} strokeLinejoin="round" />
                <path d="M100 48 V105" stroke="#ff1010" strokeWidth={13} strokeLinecap="round" />
                <circle cx={100} cy={133} r={7} fill="#ff1010" />
              </svg>
            </div>
            <h1>ACCESS DENIED</h1>
            <div className="status-modal-message">{message}</div>
          </>
        ) : (
          <div className="status-modal-hud-panel">
            <h1>ACCESS GRANTED</h1>
            <div className="status-modal-message">{message}</div>
          </div>
        )}

        <button type="button" className="btn-ghost status-modal-close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
