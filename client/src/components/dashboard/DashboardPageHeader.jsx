import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import EcoSurfaceBackground from "@/components/EcoSurfaceBackground";

export default function DashboardPageHeader({
  eyebrow,
  title,
  description,
  backHref,
  backLabel = "Back",
  actions,
}) {
  return (
    <EcoSurfaceBackground
      variant="dark"
      className="rounded-2xl border border-emerald-200/15 shadow-md shadow-emerald-950/15"
      contentClassName="p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {backHref && (
            <Link
              href={backHref}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{backLabel}</span>
            </Link>
          )}
          {eyebrow && (
            <p className="inline-flex items-center rounded-full border border-emerald-300/25 bg-emerald-400/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-200 uppercase">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-[1.7rem]">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-emerald-50/75">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {actions}
          </div>
        )}
      </div>
    </EcoSurfaceBackground>
  );
}
