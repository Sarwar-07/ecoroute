import Image from "next/image";

export default function EcoSurfaceBackground({
  children,
  variant = "light",
  bgImage = "/backgrounds/eco-surface.png",
  showImage = true,
  subtle = false,
  className = "",
  contentClassName = "",
}) {
  const isDark = variant === "dark";
  const imageClass = isDark
    ? subtle
      ? "opacity-[0.09] blur-[2px] mix-blend-soft-light"
      : "opacity-[0.13] blur-[2px] mix-blend-soft-light"
    : subtle
      ? "opacity-[0.16] blur-[3px]"
      : "opacity-[0.34] blur-[2px]";
  const lightWashClass = subtle
    ? "bg-gradient-to-b from-[#f6fcf9]/82 via-[#eff8f3]/78 to-[#f8fcfb]/86"
    : "bg-gradient-to-b from-[#f4fbf7]/68 via-[#ebf6f0]/58 to-[#f7fbf9]/70";
  const strokeOpacity = subtle ? "0.08" : "0.12";
  const darkContourOpacity = subtle ? "0.06" : "0.10";
  const darkRouteOpacity = subtle ? "0.08" : "0.14";
  const darkBotanicalOpacity = subtle ? "0.05" : "0.09";
  const darkOrbitOpacity = subtle ? "0.06" : "0.10";

  return (
    <div
      className={`relative w-full overflow-hidden ${isDark ? "bg-[#021712]" : ""} ${className}`}
    >
      {isDark ? (
        <>
          {/* Layer 1: Deep forest base gradient + dual radial emerald/mint glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#052e22] via-[#04231b] to-[#021712]"
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              subtle
                ? "bg-[radial-gradient(ellipse_55%_55%_at_16%_18%,rgba(16,185,129,0.10),transparent_68%),radial-gradient(ellipse_52%_58%_at_82%_48%,rgba(52,211,153,0.08),transparent_68%)]"
                : "bg-[radial-gradient(ellipse_55%_55%_at_16%_18%,rgba(16,185,129,0.16),transparent_68%),radial-gradient(ellipse_52%_58%_at_82%_48%,rgba(52,211,153,0.13),transparent_68%)]"
            }`}
          />

          {/* Layer 2: Soft-light surface grain texture */}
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
                className={`scale-105 object-cover ${imageClass}`}
              />
            </div>
          )}

          {/* Layer 3: Subtle dot-grid mesh */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              subtle ? "opacity-[0.045]" : "opacity-[0.075]"
            }`}
            style={{
              backgroundImage:
                "radial-gradient(rgba(167, 243, 208, 0.9) 1px, transparent 1px)",
              backgroundSize: "26px 26px",
            }}
          />

          {/* Layer 4: Topographic corner loops, dashed routes, waypoints & edge motifs */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 720"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* Top-left topographic contour loops */}
            <g
              fill="none"
              stroke="#a7f3d0"
              strokeOpacity={darkContourOpacity}
              strokeWidth="1.2"
            >
              <path d="M-90 120 C -20 40, 110 20, 210 90 C 300 155, 290 280, 190 325 C 85 370, -40 310, -90 220 Z" />
              <path d="M-75 150 C -15 80, 95 62, 175 118 C 245 168, 238 262, 158 295 C 75 330, -30 280, -75 205 Z" />
              <path d="M-55 178 C -5 125, 78 110, 138 152 C 190 190, 185 250, 125 270 C 65 292, -20 255, -55 205 Z" />
            </g>

            {/* Bottom-right topographic contour loops */}
            <g
              fill="none"
              stroke="#6ee7b7"
              strokeOpacity={darkContourOpacity}
              strokeWidth="1.2"
            >
              <path d="M1190 540 C 1270 430, 1410 410, 1520 490 C 1560 560, 1540 680, 1450 740 C 1340 790, 1210 730, 1170 640 C 1155 600, 1165 570, 1190 540 Z" />
              <path d="M1240 560 C 1300 478, 1405 462, 1485 522 C 1515 578, 1500 660, 1435 705 C 1352 745, 1255 700, 1225 632 C 1214 605, 1222 582, 1240 560 Z" />
              <path d="M1290 582 C 1330 526, 1398 515, 1450 554 C 1470 592, 1460 642, 1418 672 C 1362 698, 1300 668, 1282 626 C 1274 608, 1278 596, 1290 582 Z" />
            </g>

            {/* Top-right concentric circular recycling orbit arcs */}
            <g
              fill="none"
              stroke="#a7f3d0"
              strokeOpacity={darkOrbitOpacity}
              strokeWidth="1.25"
            >
              <circle cx="1270" cy="150" r="118" strokeDasharray="165 55" />
              <circle cx="1270" cy="150" r="82" strokeDasharray="110 40" />
              <circle cx="1270" cy="150" r="46" strokeDasharray="6 8" />
            </g>

            {/* Delicate dashed route paths */}
            <g
              fill="none"
              stroke="#6ee7b7"
              strokeOpacity={darkRouteOpacity}
              strokeWidth="1.35"
              strokeDasharray="5 7"
              strokeLinecap="round"
            >
              <path d="M62 210 C 160 150, 240 280, 352 218" />
              <path d="M1080 565 C 1175 495, 1270 540, 1378 468" />
              <path d="M1132 135 C 1210 95, 1295 190, 1396 128" />
            </g>

            {/* Circular waypoint nodes along the dashed routes */}
            <g>
              {[
                [62, 210],
                [214, 216],
                [352, 218],
                [1080, 565],
                [1234, 522],
                [1378, 468],
                [1132, 135],
                [1270, 150],
                [1396, 128],
              ].map(([cx, cy]) => (
                <g key={`${cx}-${cy}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="6"
                    fill="none"
                    stroke="#6ee7b7"
                    strokeOpacity={darkRouteOpacity}
                    strokeWidth="1"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r="2.5"
                    fill="#a7f3d0"
                    fillOpacity={darkRouteOpacity}
                  />
                </g>
              ))}
            </g>

            {/* Minimalist edge botanical leaf outlines (kept clear of center) */}
            <g
              fill="none"
              stroke="#a7f3d0"
              strokeOpacity={darkBotanicalOpacity}
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Lower-left botanical leaf */}
              <path d="M18 690 C 20 595, 82 520, 178 492 C 186 588, 124 666, 18 690 Z" />
              <path d="M18 690 C 68 625, 122 560, 178 492" />
              <path d="M84 612 L 58 584" />
              <path d="M114 574 L 138 594" />

              {/* Mid-right edge minimalist leaf */}
              <path d="M1426 376 C 1344 358, 1294 294, 1288 214 C 1368 228, 1418 292, 1426 376 Z" />
              <path d="M1426 376 C 1378 320, 1332 268, 1288 214" />
            </g>
          </svg>
        </>
      ) : (
        <>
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
                className={`scale-105 object-cover ${imageClass}`}
              />
            </div>
          )}

          {/* Layer 2: Surface-matched gradient wash & soft ambient glows */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${lightWashClass}`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full blur-3xl ${
              subtle ? "bg-emerald-200/18" : "bg-emerald-200/25"
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-1/5 h-80 w-80 rounded-full blur-3xl ${
              subtle ? "bg-teal-100/22" : "bg-teal-100/35"
            }`}
          />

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
              stroke="#059669"
              strokeOpacity={strokeOpacity}
              strokeWidth="1.5"
            />
            <path
              d="M-60 360 C 300 250, 620 470, 980 340 C 1220 250, 1360 390, 1520 330"
              fill="none"
              stroke="#059669"
              strokeOpacity={strokeOpacity}
              strokeWidth="1.5"
            />
            <path
              d="M-80 580 C 240 480, 580 680, 960 550 C 1220 460, 1360 600, 1520 540"
              fill="none"
              stroke="#059669"
              strokeOpacity={strokeOpacity}
              strokeWidth="1.25"
            />
          </svg>
        </>
      )}

      {/* Foreground content */}
      <div className={`relative z-10 ${contentClassName}`}>{children}</div>
    </div>
  );
}
