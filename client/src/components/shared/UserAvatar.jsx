"use client";

import { useState } from "react";
import Image from "next/image";

export function getUserInitials(user) {
  const source = (user?.name || user?.email || "ER").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function UserAvatar({
  user,
  sizeClass = "h-7 w-7",
  textClass = "text-xs",
  alt,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const src = typeof user?.image === "string" ? user.image.trim() : "";
  const showImage = Boolean(src) && failedSrc !== src;
  const label = alt || user?.name || user?.email || "User avatar";

  if (showImage) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full bg-slate-200 ring-1 ring-slate-200/80 ${sizeClass}`}
      >
        <Image
          src={src}
          alt={label}
          fill
          unoptimized
          sizes="96px"
          className="object-cover"
          onError={() => setFailedSrc(src)}
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-brand-forest font-bold text-white ${sizeClass} ${textClass}`}
    >
      {getUserInitials(user)}
    </span>
  );
}
