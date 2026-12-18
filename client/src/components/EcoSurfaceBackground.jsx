import Image from "next/image";

export default function EcoSurfaceBackground({
  children,
  variant = "light",
  bgImage = "/backgrounds/eco-surface.png",
  showImage = true,
  className = "",
  contentClassName = "",
}) {
  const isDark = variant === "dark";

  return (
    <div
      className={`relative w-full overflow-hidden ${isDark ? "bg-[#053f30]" : ""} ${className}`}
    >
      {/* Layer 1: Optional subtle blurred & faded ambient botanical image */}
      {showImage && bgImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none"
        >
          <Image
            src={bgImage}
            alt=""
            fill
            unoptimized
            sizes="100vw"
            className={`scale-105 object-cover blur-[2px] ${
              isDark ? "opacity-[0.22]" : "opacity-[0.34]"
            }`}
          />
        </div>
      )}

      {/* Layer 2: Surface-matched gradient wash & soft ambient glows */}
      {isDark ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#065f46]/84 via-[#064e3b]/80 to-[#053f30]/88"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-0 h-72 w-72 rounded-full bg-[#34d399]/14 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 -left-16 h-64 w-64 rounded-full bg-[#a7f3d0]/12 blur-3xl"
          />
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f4fbf7]/68 via-[#ebf6f0]/58 to-[#f7fbf9]/70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-emerald-200/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/5 h-80 w-80 rounded-full bg-teal-100/35 blur-3xl"
          />
        </>
      )}

      {/* Layer 3: Faint organic curved contour SVG lines */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 720"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M-80 140 C 260 240, 560 40, 940 160 C 1200 240, 1340 110, 1520 150"
          fill="none"
          stroke={isDark ? "#a7f3d0" : "#059669"}
          strokeOpacity={isDark ? "0.14" : "0.12"}
          strokeWidth="1.5"
        />
        <path
          d="M-60 360 C 300 250, 620 470, 980 340 C 1220 250, 1360 390, 1520 330"
          fill="none"
          stroke={isDark ? "#a7f3d0" : "#059669"}
          strokeOpacity={isDark ? "0.14" : "0.12"}
          strokeWidth="1.5"
        />
        <path
          d="M-80 580 C 240 480, 580 680, 960 550 C 1220 460, 1360 600, 1520 540"
          fill="none"
          stroke={isDark ? "#a7f3d0" : "#059669"}
          strokeOpacity={isDark ? "0.14" : "0.12"}
          strokeWidth="1.25"
        />
      </svg>

      {/* Foreground content */}
      <div className={`relative z-10 ${contentClassName}`}>{children}</div>
    </div>
  );
}
