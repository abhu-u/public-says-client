export default function BusyLabel({ children }) {
  return (
    <span className="inline-flex items-center justify-center gap-2">
      <span
        className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
        aria-hidden="true"
      />
      <span>{children}</span>
    </span>
  );
}
