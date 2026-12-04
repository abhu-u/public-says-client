export default function BrandLogo({ compact = false, showSub = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Raised hand / 4 ascending poll bars + thumb + base bar matching brand mark */}
      <svg
        width={compact ? 26 : 32}
        height={compact ? 26 : 32}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="12" y="34" width="13" height="44" rx="5" fill="#6C63F5" />
        <rect x="29" y="25" width="13" height="53" rx="5" fill="#6C63F5" />
        <rect x="46" y="16" width="13" height="62" rx="5" fill="#6C63F5" />
        <rect x="63" y="6" width="13" height="72" rx="5" fill="#6C63F5" />
        <rect x="80" y="34" width="12" height="40" rx="5" fill="#6C63F5" />
        <rect x="12" y="83" width="64" height="10" rx="5" fill="#6C63F5" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight text-brand ${
            compact ? 'text-lg' : 'text-xl'
          }`}
        >
          Public says
        </span>
        {showSub && (
          <span className="text-[11px] font-medium text-caption tracking-wide mt-0.5">
            Admin Studio
          </span>
        )}
      </div>
    </div>
  );
}
