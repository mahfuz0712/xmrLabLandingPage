import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import StatusModal, { type StatusModalVariant } from "@/components/StatusModal";

interface StatusModalState {
  variant: StatusModalVariant;
  message: string;
}

interface StatusModalContextValue {
  /** Shows the "ACCESS GRANTED" popup with the backend's own success message. */
  showSuccess: (message: string) => void;
  /** Shows the "ACCESS DENIED" popup with the real error message -- a
   * NexusError's `.message`, or whatever the catch block actually caught. */
  showError: (message: string) => void;
}

const StatusModalContext = createContext<StatusModalContextValue | null>(null);

export function StatusModalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StatusModalState | null>(null);

  const showSuccess = useCallback((message: string) => {
    setState({ variant: "granted", message });
  }, []);

  const showError = useCallback((message: string) => {
    setState({ variant: "denied", message });
  }, []);

  const close = useCallback(() => setState(null), []);

  const value = useMemo(() => ({ showSuccess, showError }), [showSuccess, showError]);

  return (
    <StatusModalContext.Provider value={value}>
      {children}
      {state && <StatusModal variant={state.variant} message={state.message} onClose={close} />}
    </StatusModalContext.Provider>
  );
}

export function useStatusModal() {
  const ctx = useContext(StatusModalContext);
  if (!ctx) throw new Error("useStatusModal must be used inside <StatusModalProvider>");
  return ctx;
}

/**
 * Pulls a real message out of anything a catch block might see -- a
 * NexusError (thrown by nexus-frontend's client on a failed response, with
 * the backend's own `errorResponse().message` as `.message`), a plain
 * Error, or something unexpected -- without ever falling back to a
 * hardcoded guess.
 */
export function errorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err) return err;
  return fallback;
}
