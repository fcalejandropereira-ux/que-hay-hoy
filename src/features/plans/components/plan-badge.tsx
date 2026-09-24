import { Badge } from "@/components/ui/badge";

import type { BusinessPlan } from "../types";
import { PLAN_LABEL } from "../utils";

/** Pro va en ámbar de marca; Gratis, discreto. Ninguno usa el rojo de «hoy». */
export function PlanBadge({ plan }: { plan: BusinessPlan }) {
  return (
    <Badge variant={plan === "pro" ? "marca" : "outline"}>
      Plan {PLAN_LABEL[plan]}
    </Badge>
  );
}
