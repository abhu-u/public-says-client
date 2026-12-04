export default function BrandLogo({ compact = false, showSub = false, iconOnly = false }) {
  return (
    <div className="flex flex-col leading-none select-none">
      {iconOnly ? (
        <img
          src="/app-icon.svg"
          alt="Public Says"
          className={`${compact ? 'w-7 h-7' : 'w-8 h-8'} object-contain`}
        />
      ) : (
        <img
          src="/public-says-logo.svg"
          alt="Public Says"
          className={`${compact ? 'h-7' : 'h-8'} w-auto object-contain object-left`}
        />
      )}
      {showSub && (
        <span className="text-[11px] font-medium text-caption tracking-wide mt-1">
          Admin Studio
        </span>
      )}
    </div>
  );
}
