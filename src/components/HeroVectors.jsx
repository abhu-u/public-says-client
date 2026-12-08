/**
 * Editorial background vector shapes for Public Says hero sections.
 *
 * Homepage uses fluid "Voice Wave & Silk Ribbon" geometry.
 * Category pages use structured "Architectural Facet & Prism" geometry
 * so each surface has a distinct visual signature within the same palette.
 */

export function HomeHeroOuterVectors() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden sm:block absolute -inset-x-5 -inset-y-4 overflow-visible z-0"
    >
      {/* Top-left: layered capsule & smooth voice-pulse arcs */}
      <svg
        className="absolute -top-4 -left-3 w-48 h-48"
        viewBox="0 0 200 200"
        fill="none"
      >
        <defs>
          <linearGradient id="hh-outer-tl-fill" x1="0" y1="0" x2="180" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.18" />
            <stop offset="55%" stopColor="#FD4040" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hh-outer-tl-stroke" x1="12" y1="12" x2="156" y2="156" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <path
          d="M18 118 C18 56, 62 18, 126 18 C142 18, 152 28, 148 44 C142 68, 92 78, 66 112 C48 134, 18 136, 18 118 Z"
          fill="url(#hh-outer-tl-fill)"
        />
        <path
          d="M28 140 C28 72, 74 26, 142 26"
          stroke="url(#hh-outer-tl-stroke)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <rect
          x="10"
          y="22"
          width="38"
          height="14"
          rx="7"
          transform="rotate(-24 10 22)"
          fill="#001A4D"
          fillOpacity="0.08"
        />
        <circle cx="52" cy="14" r="3.5" fill="#FF5A00" fillOpacity="0.36" />
      </svg>

      {/* Bottom-right: fluid ribbon sweep & voice equalizer micro-pills */}
      <svg
        className="absolute -bottom-5 -right-3 w-52 h-52"
        viewBox="0 0 210 210"
        fill="none"
      >
        <defs>
          <linearGradient id="hh-outer-br-fill" x1="40" y1="190" x2="195" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FF5A00" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id="hh-outer-br-stroke" x1="50" y1="190" x2="196" y2="55" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#001A4D" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path
          d="M52 192 C116 192, 186 140, 192 64 C194 46, 174 42, 166 58 C144 102, 110 144, 52 162 C36 168, 36 192, 52 192 Z"
          fill="url(#hh-outer-br-fill)"
        />
        <path
          d="M44 184 C118 182, 182 128, 186 52"
          stroke="url(#hh-outer-br-stroke)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <g transform="translate(152, 148)" fill="#001A4D" fillOpacity="0.14">
          <rect x="0" y="10" width="4" height="14" rx="2" />
          <rect x="8" y="4" width="4" height="26" rx="2" fill="#FF5A00" fillOpacity="0.32" />
          <rect x="16" y="12" width="4" height="12" rx="2" />
        </g>
      </svg>
    </div>
  );
}

export function HomeHeroCardVectors() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
      {/* Ambient soft warmth */}
      <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-[#FF5A00]/10 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 w-60 h-60 rounded-full bg-[#FF2F75]/10 blur-3xl" />

      {/* Top-right: Layered flowing silk voice-waves + soft rounded pill cluster */}
      <svg
        className="absolute -top-2 -right-2 w-[360px] h-[250px] sm:w-[440px] sm:h-[290px]"
        viewBox="0 0 440 290"
        fill="none"
      >
        <defs>
          <linearGradient id="hh-silk-back" x1="120" y1="0" x2="440" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.11" />
            <stop offset="55%" stopColor="#FD4040" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id="hh-silk-front" x1="190" y1="0" x2="430" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FF5A00" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="hh-silk-line" x1="110" y1="10" x2="440" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.28" />
            <stop offset="50%" stopColor="#FD4040" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Sculpted primary wave */}
        <path
          d="M168 -12 C210 54, 272 56, 326 112 C366 154, 404 166, 452 152 L452 -12 Z"
          fill="url(#hh-silk-back)"
        />
        {/* Nested secondary wave */}
        <path
          d="M248 -12 C276 42, 328 50, 368 92 C398 124, 424 128, 452 118 L452 -12 Z"
          fill="url(#hh-silk-front)"
        />
        {/* Crisp highlight strokes */}
        <path
          d="M142 -6 C194 68, 266 66, 322 126 C362 168, 402 180, 448 168"
          stroke="url(#hh-silk-line)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M188 -8 C232 54, 292 58, 344 110 C376 142, 412 152, 448 144"
          stroke="#001A4D"
          strokeOpacity="0.07"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Delicate floating acoustic bars & node */}
        <g transform="translate(362, 24)">
          <rect x="0" y="8" width="5" height="14" rx="2.5" fill="#001A4D" fillOpacity="0.1" />
          <rect x="9" y="2" width="5" height="24" rx="2.5" fill="#FF5A00" fillOpacity="0.24" />
          <rect x="18" y="6" width="5" height="18" rx="2.5" fill="#FF2F75" fillOpacity="0.2" />
          <rect x="27" y="10" width="5" height="10" rx="2.5" fill="#001A4D" fillOpacity="0.1" />
        </g>
        <circle cx="294" cy="48" r="3.5" fill="#FF5A00" fillOpacity="0.28" />
        <circle cx="294" cy="48" r="8" stroke="#FF5A00" strokeOpacity="0.15" strokeWidth="1" />
      </svg>

      {/* Bottom-left: Sculpted speech-arc crescent + clean gradient dot matrix */}
      <svg
        className="absolute -bottom-2 -left-2 w-[260px] h-[180px]"
        viewBox="0 0 260 180"
        fill="none"
      >
        <defs>
          <pattern id="hh-dot-grid" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.4" fill="#001A4D" fillOpacity="0.13" />
          </pattern>
          <radialGradient id="hh-dot-mask-grad" cx="0.25" cy="0.82" r="0.68">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="hh-dot-fade">
            <rect x="0" y="40" width="180" height="140" fill="url(#hh-dot-mask-grad)" />
          </mask>
          <linearGradient id="hh-bl-curve" x1="0" y1="180" x2="210" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.12" />
            <stop offset="65%" stopColor="#FF2F75" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect x="0" y="54" width="160" height="126" fill="url(#hh-dot-grid)" mask="url(#hh-dot-fade)" />
        <path
          d="M-10 86 C42 82, 74 114, 128 122 C172 128, 202 152, 214 186 L-10 186 Z"
          fill="url(#hh-bl-curve)"
        />
        <path
          d="M-6 72 C52 68, 86 104, 140 112 C186 118, 218 144, 232 182"
          stroke="#001A4D"
          strokeOpacity="0.08"
          strokeWidth="1.25"
        />
        <rect
          x="148"
          y="138"
          width="24"
          height="24"
          rx="8"
          transform="rotate(18 148 138)"
          stroke="#FF2F75"
          strokeOpacity="0.22"
          strokeWidth="1.4"
        />
      </svg>
    </div>
  );
}

/** Category Page: Smooth luminous crescent halos & organic fluid pebble curves. */
export function CategoryHeroOuterVectors() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden sm:block absolute -inset-x-5 -inset-y-4 overflow-visible z-0"
    >
      {/* Top-right smooth crescent halo */}
      <svg
        className="absolute -top-4 -right-3 w-48 h-48"
        viewBox="0 0 200 200"
        fill="none"
      >
        <defs>
          <radialGradient id="ch-halo-tr" cx="0.65" cy="0.35" r="0.65">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.18" />
            <stop offset="60%" stopColor="#FF2F75" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="132" cy="64" r="64" fill="url(#ch-halo-tr)" />
        <path
          d="M66 22 C112 10, 168 38, 182 96"
          stroke="#FF5A00"
          strokeOpacity="0.24"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M84 40 C120 32, 154 54, 164 92"
          stroke="#001A4D"
          strokeOpacity="0.08"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <circle cx="170" cy="40" r="3" fill="#FF2F75" fillOpacity="0.32" />
      </svg>

      {/* Bottom-left soft flowing arc */}
      <svg
        className="absolute -bottom-5 -left-3 w-48 h-44"
        viewBox="0 0 190 175"
        fill="none"
      >
        <defs>
          <linearGradient id="ch-arc-bl" x1="18" y1="155" x2="148" y2="85" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FF5A00" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <path
          d="M16 66 C18 118, 56 154, 124 156"
          stroke="url(#ch-arc-bl)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="34" cy="144" r="2.5" fill="#001A4D" fillOpacity="0.16" />
        <circle cx="136" cy="154" r="3" fill="#FF5A00" fillOpacity="0.3" />
      </svg>
    </div>
  );
}

export function CategoryHeroCardVectors() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
      {/* Ambient soft illumination */}
      <div className="absolute -top-24 -right-20 w-64 h-64 rounded-full bg-[#FF5A00]/10 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 w-60 h-60 rounded-full bg-[#FF2F75]/10 blur-3xl" />

      {/* Top-right: Overlapping smooth crescent halos & luminous rings */}
      <svg
        className="absolute -top-4 -right-4 w-[360px] h-[250px] sm:w-[420px] sm:h-[280px]"
        viewBox="0 0 420 280"
        fill="none"
      >
        <defs>
          <radialGradient id="ch-orb-main" cx="0.72" cy="0.22" r="0.68">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.12" />
            <stop offset="52%" stopColor="#FD4040" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ch-orb-inner" cx="0.62" cy="0.3" r="0.58">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#FF5A00" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ch-crescent-stroke" x1="160" y1="12" x2="405" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.26" />
            <stop offset="55%" stopColor="#FD4040" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <circle cx="332" cy="54" r="142" fill="url(#ch-orb-main)" />
        <circle cx="272" cy="86" r="102" fill="url(#ch-orb-inner)" />

        <circle
          cx="332"
          cy="54"
          r="98"
          stroke="url(#ch-crescent-stroke)"
          strokeWidth="1.4"
        />
        <circle
          cx="332"
          cy="54"
          r="138"
          stroke="#001A4D"
          strokeOpacity="0.065"
          strokeWidth="1"
        />
        <path
          d="M174 -8 C192 52, 232 96, 294 114 C344 128, 392 126, 430 106"
          stroke="url(#ch-crescent-stroke)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        <circle cx="238" cy="48" r="3" fill="#FF5A00" fillOpacity="0.28" />
        <circle cx="256" cy="94" r="2.2" fill="#FF2F75" fillOpacity="0.26" />
      </svg>

      {/* Bottom-left: Smooth organic petal contour + gentle gradient curve */}
      <svg
        className="absolute -bottom-3 -left-3 w-[280px] h-[175px]"
        viewBox="0 0 280 175"
        fill="none"
      >
        <defs>
          <linearGradient id="ch-petal-fill" x1="0" y1="175" x2="210" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.1" />
            <stop offset="55%" stopColor="#FF5A00" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FF5A00" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ch-petal-stroke" x1="0" y1="90" x2="225" y2="175" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#001A4D" stopOpacity="0.09" />
            <stop offset="65%" stopColor="#FF5A00" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <path
          d="M-14 68 C40 62, 68 96, 114 116 C158 135, 194 148, 224 182 L-14 182 Z"
          fill="url(#ch-petal-fill)"
        />
        <path
          d="M-10 54 C48 48, 82 86, 128 106 C172 126, 208 142, 240 180"
          stroke="url(#ch-petal-stroke)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="48" cy="136" r="24" stroke="#001A4D" strokeOpacity="0.065" strokeWidth="1" />
        <circle cx="152" cy="144" r="3" fill="#FF5A00" fillOpacity="0.26" />
      </svg>
    </div>
  );
}

/** Event Detail Hero & Events Directory Header: Spotlight pulse arcs & flowing ribbon shapes. */
export function EventHeroOuterVectors() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden sm:block absolute -inset-x-5 -inset-y-4 overflow-visible z-0"
    >
      <svg
        className="absolute -top-4 -left-3 w-48 h-44"
        viewBox="0 0 200 180"
        fill="none"
      >
        <defs>
          <radialGradient id="ev-outer-glow-tl" cx="0.3" cy="0.3" r="0.7">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="56" cy="52" r="56" fill="url(#ev-outer-glow-tl)" />
        <path
          d="M16 112 C22 54, 62 22, 128 20"
          stroke="#FF5A00"
          strokeOpacity="0.26"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="140" cy="22" r="3" fill="#FF2F75" fillOpacity="0.34" />
      </svg>

      <svg
        className="absolute -bottom-4 -right-3 w-48 h-44"
        viewBox="0 0 200 180"
        fill="none"
      >
        <defs>
          <linearGradient id="ev-outer-stroke-br" x1="36" y1="164" x2="184" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#001A4D" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path
          d="M44 164 C112 162, 174 114, 182 48"
          stroke="url(#ev-outer-stroke-br)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="160" cy="144" r="14" stroke="#001A4D" strokeOpacity="0.08" strokeWidth="1.15" />
        <circle cx="160" cy="144" r="3" fill="#FF5A00" fillOpacity="0.3" />
      </svg>
    </div>
  );
}

export function EventHeroCardVectors() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
      <div className="absolute -top-24 -right-20 w-64 h-64 rounded-full bg-brand/8 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 w-60 h-60 rounded-full bg-accent/8 blur-3xl" />

      {/* Top-right sweeping timeline spotlight arcs */}
      <svg
        className="absolute -top-3 -right-3 w-[360px] h-[230px] sm:w-[440px] sm:h-[260px]"
        viewBox="0 0 440 260"
        fill="none"
      >
        <defs>
          <linearGradient id="ev-card-wave" x1="120" y1="0" x2="440" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.1" />
            <stop offset="60%" stopColor="#FD4040" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="ev-card-arc" x1="130" y1="10" x2="430" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.26" />
            <stop offset="55%" stopColor="#FF5A00" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#001A4D" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        <path
          d="M174 -10 C210 62, 278 66, 338 118 C378 152, 412 162, 452 150 L452 -10 Z"
          fill="url(#ev-card-wave)"
        />
        <path
          d="M150 -8 C196 74, 272 78, 336 132 C378 166, 414 176, 448 164"
          stroke="url(#ev-card-arc)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="348" cy="48" r="64" stroke="#001A4D" strokeOpacity="0.055" strokeWidth="1" />
        <circle cx="348" cy="48" r="38" stroke="#FF5A00" strokeOpacity="0.14" strokeWidth="1.15" />
        <circle cx="294" cy="76" r="3" fill="#FF2F75" fillOpacity="0.28" />
        <circle cx="236" cy="44" r="2.5" fill="#FF5A00" fillOpacity="0.3" />
      </svg>

      {/* Bottom-left fluid contour */}
      <svg
        className="absolute -bottom-3 -left-3 w-[250px] h-[160px]"
        viewBox="0 0 250 160"
        fill="none"
      >
        <defs>
          <linearGradient id="ev-card-bl" x1="0" y1="160" x2="210" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path
          d="M-12 68 C38 62, 74 96, 126 110 C172 122, 198 142, 212 168 L-12 168 Z"
          fill="url(#ev-card-bl)"
        />
        <path
          d="M-8 54 C46 48, 86 84, 140 100 C186 112, 214 134, 228 166"
          stroke="#001A4D"
          strokeOpacity="0.075"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/** Global Page Beginning & Ending subtle vector waves in PublicLayout. */
export function PageBeginningVectors() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-16 h-[420px] overflow-hidden z-0"
    >
      {/* Left soft sweeping curve */}
      <svg
        className="hidden md:block absolute -top-6 -left-16 w-[440px] h-[340px]"
        viewBox="0 0 440 340"
        fill="none"
      >
        <defs>
          <linearGradient id="pg-top-left" x1="0" y1="0" x2="380" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.09" />
            <stop offset="55%" stopColor="#FD4040" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-20 -10 C42 78, 124 88, 188 156 C236 208, 286 226, 360 220"
          stroke="url(#pg-top-left)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M-20 42 C36 118, 108 128, 168 192 C212 238, 260 256, 326 254"
          stroke="#001A4D"
          strokeOpacity="0.045"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="96" cy="96" r="68" fill="url(#pg-top-left)" />
      </svg>

      {/* Right orbital halo */}
      <svg
        className="hidden md:block absolute -top-10 -right-14 w-[420px] h-[340px]"
        viewBox="0 0 420 340"
        fill="none"
      >
        <defs>
          <radialGradient id="pg-top-right-orb" cx="0.7" cy="0.3" r="0.65">
            <stop offset="0%" stopColor="#FF2F75" stopOpacity="0.08" />
            <stop offset="60%" stopColor="#FF5A00" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#FF5A00" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="310" cy="110" r="140" fill="url(#pg-top-right-orb)" />
        <path
          d="M150 -10 C196 86, 266 138, 390 154"
          stroke="#FF2F75"
          strokeOpacity="0.1"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="344" cy="94" r="96" stroke="#001A4D" strokeOpacity="0.045" strokeWidth="1" />
      </svg>
    </div>
  );
}

export function PageEndingVectors() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-full overflow-hidden -mb-12 h-24 sm:h-28 select-none z-0"
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="pg-end-wave-fill" x1="0" y1="0" x2="1440" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.075" />
            <stop offset="50%" stopColor="#FD4040" stopOpacity="0.045" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.075" />
          </linearGradient>
          <linearGradient id="pg-end-wave-stroke" x1="0" y1="60" x2="1440" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#001A4D" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <path
          d="M0 78 C240 28, 460 96, 720 62 C980 28, 1200 88, 1440 42 L1440 120 L0 120 Z"
          fill="url(#pg-end-wave-fill)"
        />
        <path
          d="M0 64 C260 18, 480 86, 740 50 C1000 14, 1220 76, 1440 32"
          stroke="url(#pg-end-wave-stroke)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M0 94 C310 52, 540 106, 820 76 C1060 50, 1260 96, 1440 66"
          stroke="#001A4D"
          strokeOpacity="0.06"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function FooterVectors() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        className="absolute -top-10 -right-12 w-[420px] h-[260px]"
        viewBox="0 0 420 260"
        fill="none"
      >
        <defs>
          <radialGradient id="ft-orb-tr" cx="0.7" cy="0.3" r="0.65">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0.16" />
            <stop offset="55%" stopColor="#FF2F75" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FF2F75" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="310" cy="70" r="145" fill="url(#ft-orb-tr)" />
        <path
          d="M110 -8 C164 68, 246 78, 308 134 C348 170, 388 182, 430 174"
          stroke="white"
          strokeOpacity="0.08"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="328" cy="64" r="88" stroke="white" strokeOpacity="0.06" strokeWidth="1" />
      </svg>

      <svg
        className="hidden sm:block absolute -bottom-10 -left-10 w-[340px] h-[200px]"
        viewBox="0 0 340 200"
        fill="none"
      >
        <path
          d="M-12 72 C48 64, 92 104, 152 122 C208 138, 250 168, 272 208"
          stroke="#FF5A00"
          strokeOpacity="0.16"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="56" cy="146" r="54" stroke="white" strokeOpacity="0.05" strokeWidth="1" />
      </svg>
    </div>
  );
}
