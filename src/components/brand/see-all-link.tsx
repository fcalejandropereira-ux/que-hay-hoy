import Link from "next/link";

import { ChevronRightIcon } from "lucide-react";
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
        "pulsable group -mr-2 inline-flex h-9 items-center gap-0.5 rounded-full pr-2 pl-3 text-sm font-extrabold transition-colors hover:bg-muted",
        className,
      )}
    >
      {children}
      <ChevronRightIcon
        className="size-4 transition-transform group-hover:translate-x-0.5"
        strokeWidth={2.6}
        aria-hidden
      />
    </Link>
  );
}
