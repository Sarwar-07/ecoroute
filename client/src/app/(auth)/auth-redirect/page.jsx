"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signOut, useSession } from "@/lib/auth-client";
import { getDashboardPathByRole } from "@/lib/role-redirect";

function AuthRedirectContent() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;

    const user = session?.user;
    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.isActive === false) {
      signOut()
        .catch(() => {})
        .finally(() => {
          toast.error(
            "Your account is deactivated. Please contact an administrator."
          );
          router.replace("/login");
        });
      return;
    }

    router.replace(getDashboardPathByRole(user.role));
  }, [isPending, session, router]);

  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-center">
      <Loader2
        className="h-7 w-7 animate-spin text-brand-emerald"
        aria-hidden="true"
      />
      <p className="text-sm font-semibold text-slate-800">
        Redirecting to your EcoRoute dashboard...
      </p>
      <p className="text-xs text-slate-500">
        Verifying your account role and session status.
      </p>
    </div>
  );
}

export default function AuthRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[260px] items-center justify-center text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <AuthRedirectContent />
    </Suspense>
  );
}
