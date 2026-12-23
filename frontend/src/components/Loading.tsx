type LoadingProps = {
  label?: string;
  inline?: boolean;
};

export default function Loading({
  label = "Loading...",
  inline = false,
}: LoadingProps) {
  return (
    <span
      className={inline ? "loading-state loading-state-inline" : "loading-state"}
      role="status"
      aria-live="polite"
    >
      <span className="loading-spinner" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
