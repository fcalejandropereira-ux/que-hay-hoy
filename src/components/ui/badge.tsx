import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
        /**
         * Los dos distintivos de marca.
         *
         * `marca` es el ámbar del logo con tinta encima: para lo que la
         * plataforma quiere destacar sin gritar (un descuento, un sello).
         *
         * `hoy` es la chispa roja, y está reservada a una sola cosa en toda
         * la web: que algo termina hoy. Si se usara para más, dejaría de
         * significar eso. El rojo es el del logo ya oscurecido, porque el
         * original con texto blanco encima da 3,9:1 y no se lee.
         */
        marca: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        hoy: "bg-destructive font-semibold text-white dark:text-marca-tinta [a]:hover:bg-destructive/90",
        /**
         * Los dos momentos de la agenda de «Solo hoy» (ADR 0030), con los
         * colores que ya tenían ese significado en los horarios:
         *
         * `pronto` es brasa, el naranja de «cierra pronto»: algo empieza en
         * menos de una hora. Avisa sin alarmar, y lleva tinta encima porque
         * el blanco sobre brasa no se lee (3,4:1).
         *
         * `ahora` es el verde de «abierto»: está pasando, se puede ir ya.
         */
        pronto: "bg-marca-brasa font-semibold text-marca-tinta",
        ahora: "bg-abierto font-semibold text-white dark:text-marca-tinta",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
