import {
  BeerIcon,
  BriefcaseIcon,
  CakeSliceIcon,
  CarIcon,
  CoffeeIcon,
  DumbbellIcon,
  GraduationCapIcon,
  HammerIcon,
  HeartPulseIcon,
  PawPrintIcon,
  SandwichIcon,
  ScissorsIcon,
  ShirtIcon,
  ShoppingCartIcon,
  SmartphoneIcon,
  SofaIcon,
  TagIcon,
  TicketIcon,
  UtensilsCrossedIcon,
} from "lucide-react";

/**
 * Registro de iconos disponibles para las categorías.
 *
 * `categories.icon` guarda el nombre de un icono de lucide-react, y esto lo
 * traduce a un componente. Hace falta el registro explícito porque
 * `import * as lucide` desactivaría el tree-shaking y arrastraría más de mil
 * iconos al bundle.
 *
 * No es un diccionario de categoría a icono, que sería lo que la base de datos
 * quiso evitar: la clave es el nombre del icono, no el de la categoría. Añadir
 * una categoría que reutilice un icono ya presente no exige tocar este
 * archivo; solo estrenar un icono nuevo.
 */
const ICONOS: Record<string, typeof TagIcon> = {
  Beer: BeerIcon,
  Briefcase: BriefcaseIcon,
  CakeSlice: CakeSliceIcon,
  Car: CarIcon,
  Coffee: CoffeeIcon,
  Dumbbell: DumbbellIcon,
  GraduationCap: GraduationCapIcon,
  Hammer: HammerIcon,
  HeartPulse: HeartPulseIcon,
  PawPrint: PawPrintIcon,
  Sandwich: SandwichIcon,
  Scissors: ScissorsIcon,
  Shirt: ShirtIcon,
  ShoppingCart: ShoppingCartIcon,
  Smartphone: SmartphoneIcon,
  Sofa: SofaIcon,
  Ticket: TicketIcon,
  UtensilsCrossed: UtensilsCrossedIcon,
};

/** Icono de una categoría. Si el nombre no está en el registro, una etiqueta. */
export function CategoryIcon({
  name,
  className,
}: {
  name: string | null;
  className?: string;
}) {
  const Icono = (name ? ICONOS[name] : undefined) ?? TagIcon;

  return <Icono className={className} aria-hidden />;
}
