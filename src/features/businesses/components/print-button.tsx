"use client";

import { PrinterIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Abre el diálogo de impresión del navegador, que también sabe guardar en
 * PDF. Es de cliente solo por el `onClick`.
 */
export function PrintButton() {
  return (
    <Button size="lg" onClick={() => window.print()}>
      <PrinterIcon aria-hidden />
      Imprimir o guardar en PDF
    </Button>
  );
}
