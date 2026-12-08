export default function BrandLogo({
  variant = 'horizontal',
  withTagline = false,
  darkBg = false,
  compact = false,
  showSub = false,
  iconOnly = false,
  className = '',
}) {
  const resolvedVariant = iconOnly ? 'icon' : variant;

  const getSrc = () => {
    if (resolvedVariant === 'app-icon') {
      return darkBg ? '/app-icon-dark.svg' : '/app-icon-gradient.svg';
    }
    if (resolvedVariant === 'icon') {
      return darkBg ? '/icon-white.svg' : '/icon.svg';
    }
    if (resolvedVariant === 'wordmark') {
      return withTagline ? '/wordmark-with-tagline.svg' : '/wordmark.svg';
    }
    if (darkBg) return '/logo-horizontal-dark-bg.svg';
    return withTagline ? '/logo-horizontal.svg' : '/logo-horizontal-no-tagline.svg';
  };

  const getSizeClass = () => {
    if (resolvedVariant === 'icon' || resolvedVariant === 'app-icon') {
      return compact ? 'w-7 h-7 min-w-[24px]' : 'w-8 h-8 min-w-[24px]';
    }
    if (resolvedVariant === 'wordmark') {
      return compact ? 'h-6 w-auto' : 'h-7 w-auto';
    }
    // Horizontal lockup maintains >= 120px minimum width per brand guidelines (ratio ~3.42)
    return compact
      ? 'h-9 min-w-[123px] w-auto object-contain object-left'
      : 'h-9 sm:h-10 min-w-[123px] w-auto object-contain object-left';
  };

  return (
    <div className={`flex flex-col leading-none select-none ${className}`}>
      <img
        src={getSrc()}
        alt="Public Says"
        className={`${getSizeClass()} object-contain`}
      />
      {showSub && (
        <span
          className={`inline-flex items-center self-start mt-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${
            darkBg
              ? 'bg-white/10 text-white/80 border border-white/15'
              : 'bg-navy-wash text-ink border border-navy-border'
          }`}
        >
          Admin Studio
        </span>
      )}
    </div>
  );
}
