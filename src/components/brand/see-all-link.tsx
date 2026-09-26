import Link from "next/link";

import { ArrowRightIcon } from "lucide-react";
import { cn } from "cn";

/** «Ver todo», el enlace que acompaña a un título de sección. */
export function SeeAllLink({
  href,
  children = "Ver todo",
  className,
}: {
  href: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors hover:bg-muted",
        className,
      )}
    >
      {children}
      <ArrowRightIcon
        className="size-4 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
