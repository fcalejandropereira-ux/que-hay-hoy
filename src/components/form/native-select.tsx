import { cn } from "@/lib/utils";

/**
 * Select nativo con los estilos del sistema de diseño.
 *
 * Se usa en lugar del Select de Radix porque los formularios de la aplicación
 * se envían a Server Actions y deben funcionar sin JavaScript: un select
 * nativo envía su valor solo; el de Radix necesita un input oculto y cliente.
 */
export function NativeSelect({
  className,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        "h-12 w-full rounded-2xl border border-input bg-card px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    />
  );
}
