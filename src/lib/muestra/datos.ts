import "server-only";

import type {
  BusinessHourRange,
  BusinessWithCategory,
} from "@/features/businesses/types";
import type { FeedPost } from "@/features/posts/types";
import type {
  ProductWithBusiness,
  ProductWithCategories,
} from "@/features/products/types";
import type { Promotion } from "@/features/promotions/types";
import { addDays, cityDate, isoToLocalInput, weekdayOf } from "@/lib/datetime";

/**
 * Los negocios inventados del modo muestra (ver `./index.ts`).
 *
 * Son los mismos del mundo de los vídeos de lanzamiento —Pupusería La Ceiba,
 * Café El Mirador, Bar La Esquina…— y todo se calcula **respecto a ahora**:
 * a cualquier hora que se abra la web hay algo que empieza pronto, algo que
 * está pasando y algo para más tarde, y hay negocios abiertos, a punto de
 * cerrar y cerrados. Las fotos son de Openverse con licencia que permite uso
 * comercial (`public/muestra/CREDITOS.json`) y no se versionan.
 */

const MIN = 60_000;

/** Las categorías de la base de datos, por slug (no cambian). */
const CATEGORIAS = {
  restaurantes: {
    id: "9b3206ad-a17f-420a-82bc-30bf86d4d432",
    name: "Restaurantes",
    icon: "UtensilsCrossed",
  },
  "comida-rapida": {
    id: "7b849dc6-9730-487f-afc3-a1e32a1612e8",
    name: "Comida rápida",
    icon: "Sandwich",
  },
  cafeterias: {
    id: "a36c5e2f-2da7-4633-be79-b9b31d0235cd",
    name: "Cafeterías",
    icon: "Coffee",
  },
  panaderias: {
    id: "08e41cf5-9e43-467f-99e4-d7f803a80e86",
    name: "Panaderías y reposterías",
    icon: "CakeSlice",
  },
  bares: {
    id: "e43ddfe8-a09b-4504-a9dd-d1874e75f7ea",
    name: "Bares y vida nocturna",
    icon: "Beer",
  },
  supermercados: {
    id: "364de60c-cd73-4b81-9933-4d3b468b9c18",
    name: "Supermercados y abarrotes",
    icon: "ShoppingCart",
  },
  ropa: {
    id: "5d18ce28-bedd-4b92-b059-bced1c0bbff9",
    name: "Ropa y calzado",
    icon: "Shirt",
  },
  belleza: {
    id: "4f47661d-04d1-4472-9325-6ad152c90e84",
    name: "Belleza y cuidado personal",
    icon: "Scissors",
  },
  ferreteria: {
    id: "9af88003-3792-47a6-931b-36028b7c38e8",
    name: "Ferretería y construcción",
    icon: "Hammer",
  },
  educacion: {
    id: "65ec9037-615e-4310-ab60-d5a41854fecd",
    name: "Educación",
    icon: "GraduationCap",
  },
} as const;

type SlugCategoria = keyof typeof CATEGORIAS;

type NegocioMuestra = {
  n: number;
  slug: string;
  name: string;
  categoria: SlugCategoria;
  description: string;
  address: string;
  portada: string | null;
  logo: string | null;
  /** Abrió hace tantos minutos y cierra dentro de tantos. Null: sin horario. */
  horario: [number, number] | null;
  verificado?: boolean;
  instagram?: string;
};

const NEGOCIOS: NegocioMuestra[] = [
  {
    n: 1,
    slug: "pupuseria-la-ceiba",
    name: "Pupusería La Ceiba",
    categoria: "restaurantes",
    description:
      "Pupusas de maíz y de arroz hechas al momento, con curtido de la casa y salsa de tomate de la abuela. Desde 1994 en la misma esquina.",
    address: "4.ª calle poniente y 7.ª avenida sur, Barrio San Felipe",
    portada: "pupusas",
    logo: "la-ceiba",
    horario: [150, 190],
    verificado: true,
    instagram: "pupuserialaceiba",
  },
  {
    n: 2,
    slug: "cafe-el-mirador",
    name: "Café El Mirador",
    categoria: "cafeterias",
    description:
      "Café de altura del Chaparrastique, pan dulce y una terraza que mira al volcán. Los jueves y viernes, música en vivo.",
    address: "Colonia Ciudad Jardín, frente al parque",
    portada: "cafe-noche",
    logo: "el-mirador",
    horario: [600, 45],
    verificado: true,
  },
  {
    n: 3,
    slug: "bar-la-esquina",
    name: "Bar La Esquina",
    categoria: "bares",
    description:
      "Cervezas frías, bocas y la mejor rockola de San Miguel. Karaoke los jueves.",
    address: "Avenida Roosevelt sur, local 3",
    portada: "musica",
    logo: "la-esquina",
    horario: [90, 300],
  },
  {
    n: 4,
    slug: "zapateria-central",
    name: "Zapatería Central",
    categoria: "ropa",
    description:
      "Calzado para toda la familia, uniformes escolares y reparaciones al momento.",
    address: "2.ª avenida norte, frente al Mercado Central",
    portada: "zapatos",
    logo: "central",
    horario: [-120, 540],
    verificado: true,
  },
  {
    n: 5,
    slug: "barberia-don-chepe",
    name: "Barbería Don Chepe",
    categoria: "belleza",
    description:
      "Cortes clásicos y modernos, barba con toalla caliente. Sin cita, por orden de llegada.",
    address: "Calle Chaparrastique, Barrio El Calvario",
    portada: "barberia",
    logo: "don-chepe",
    horario: [480, 30],
  },
  {
    n: 6,
    slug: "tostaduria-chaparrastique",
    name: "Tostaduría Chaparrastique",
    categoria: "cafeterias",
    description:
      "Tostamos cada semana café de fincas de las faldas del volcán. Grano o molido, por libra.",
    address: "Carretera a Chinameca, km 4",
    portada: "cafe-cereza",
    logo: "chaparrastique",
    horario: [-60, 480],
  },
  {
    n: 7,
    slug: "neveria-el-pino",
    name: "Nevería El Pino",
    categoria: "comida-rapida",
    description:
      "Sorbetes artesanales de frutas de temporada: mango, nance, arrayán y el clásico de leche.",
    address: "Parque Guzmán, costado norte",
    portada: "helado",
    logo: "el-pino",
    horario: [240, 120],
  },
  {
    n: 8,
    slug: "ferreteria-el-volcan",
    name: "Ferretería El Volcán",
    categoria: "ferreteria",
    description:
      "Herramientas, pintura, electricidad y fontanería. Si no lo tenemos, se lo conseguimos.",
    address: "Avenida Gerardo Barrios, n.º 512",
    portada: "ferreteria",
    logo: "el-volcan",
    horario: [600, -40],
    verificado: true,
  },
  {
    n: 9,
    slug: "mariscos-el-cuco",
    name: "Mariscos El Cuco",
    categoria: "restaurantes",
    description:
      "Cocteles, ceviches y sopa de mariscos como en la playa, sin salir de la ciudad.",
    address: "Ruta Militar, frente a la gasolinera",
    portada: "ceviche",
    logo: "el-cuco",
    horario: [300, 75],
  },
  {
    n: 10,
    slug: "panaderia-la-espiga",
    name: "Panadería La Espiga",
    categoria: "panaderias",
    description:
      "Quesadilla, semita, marquesote y pan francés. Horneamos dos veces al día.",
    address: "Barrio La Merced, 6.ª calle oriente",
    portada: "panaderia",
    logo: "la-espiga",
    horario: [700, 20],
  },
  {
    n: 11,
    slug: "horno-de-lena",
    name: "Horno de Leña",
    categoria: "comida-rapida",
    description: "Pizza al horno de leña, masa madre y queso de Chinameca.",
    address: "Centro comercial Plaza Roosevelt, local 12",
    portada: "pizza",
    logo: "horno",
    horario: [120, 150],
  },
  {
    n: 12,
    slug: "fruteria-la-cosecha",
    name: "Frutería La Cosecha",
    categoria: "supermercados",
    description:
      "Frutas y verduras del día, traídas del campo cada mañana. Mango verde con alguashte, todo el año.",
    address: "Mercado Municipal, pasillo 4",
    portada: "mercado",
    logo: "la-cosecha",
    horario: null,
  },
  {
    n: 13,
    slug: "academia-sabor",
    name: "Academia de Baile Sabor",
    categoria: "educacion",
    description:
      "Salsa, bachata y cumbia para todas las edades. La primera clase es gratis.",
    address: "Colonia Gavidia, pasaje 3",
    portada: null,
    logo: "sabor",
    horario: [-180, 300],
  },
];

/** Un día de la ciudad y una hora de pared, a partir de un instante. */
function pared(instante: number): { dia: string; hora: string } {
  const local = isoToLocalInput(new Date(instante).toISOString());
  return { dia: local.slice(0, 10), hora: `${local.slice(11, 16)}:00` };
}

/** El mismo tramo los siete días, desplazado respecto a ahora. */
function horarioRelativo(
  ahora: number,
  [abrioHace, cierraEn]: [number, number],
): BusinessHourRange[] {
  const abre = pared(ahora - abrioHace * MIN);
  const cierra = pared(ahora + cierraEn * MIN);
  const base = weekdayOf(abre.dia);
  return Array.from({ length: 7 }, (_, i) => ({
    weekday: (base + i) % 7,
    opens_at: abre.hora,
    closes_at: cierra.hora,
  }));
}

function uuid(prefijo: string, n: number): string {
  return `${prefijo}-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

const foto = (nombre: string | null) =>
  nombre ? `/muestra/${nombre}.webp` : null;

function negocio(datos: NegocioMuestra, ahora: number): BusinessWithCategory {
  const categoria = CATEGORIAS[datos.categoria];
  const creado = new Date(ahora - (40 + datos.n) * 24 * 60 * MIN).toISOString();
  return {
    id: uuid("5a1e0000", datos.n),
    slug: datos.slug,
    name: datos.name,
    description: datos.description,
    logo_url: datos.logo ? `/muestra/logos/${datos.logo}.png` : null,
    cover_url: foto(datos.portada),
    address: `${datos.address}, San Miguel`,
    latitude: 13.4833 + datos.n * 0.0011,
    longitude: -88.1833 - datos.n * 0.0009,
    location: null,
    phone: `2661-${String(1000 + datos.n * 137).slice(0, 4)}`,
    whatsapp: `5037${String(1000000 + datos.n * 98765).slice(0, 7)}`,
    website: null,
    instagram: datos.instagram ?? null,
    facebook: null,
    status: "approved",
    is_verified: Boolean(datos.verificado),
    status_note: null,
    created_by: null,
    created_at: creado,
    updated_at: creado,
    category_id: categoria.id,
    search_vector: null,
    category: {
      id: categoria.id,
      name: categoria.name,
      slug: datos.categoria,
      icon: categoria.icon,
    },
    hours: datos.horario ? horarioRelativo(ahora, datos.horario) : [],
  };
}

type Cuando =
  /** Hoy, a una hora: empieza dentro de tantos minutos (negativo: ya empezó). */
  | { forma: "hoy"; empiezaEn: number; dura: number }
  /** Hoy, todo el día. */
  | { forma: "hoy-todo" }
  /** Cada semana, hoy incluido, a una hora relativa. */
  | { forma: "semanal"; empiezaEn: number; dura: number }
  /** Mañana a una hora fija. */
  | { forma: "manana"; hora: string; dura: number }
  /** Una temporada de varios días, sin hora. */
  | { forma: "temporada"; quedanDias: number };

type PublicacionMuestra = {
  n: number;
  negocio: string;
  type: FeedPost["type"];
  title: string;
  body: string;
  foto: string | null;
  cuando: Cuando;
  promo?: Partial<Promotion> & Pick<Promotion, "discount_type">;
};

const PUBLICACIONES: PublicacionMuestra[] = [
  {
    n: 1,
    negocio: "cafe-el-mirador",
    type: "event",
    title: "Trova y café en la terraza",
    body: "Toca el dúo Raíces: boleros, trova y alguna cumbia para cerrar. Entrada libre, consumo mínimo de $3.",
    foto: "escenario",
    cuando: { forma: "hoy", empiezaEn: 35, dura: 150 },
  },
  {
    n: 2,
    negocio: "pupuseria-la-ceiba",
    type: "promotion",
    title: "Pupusas de queso con loroco al 2x1",
    body: "Todas las tardes de la semana, en el local y para llevar. La segunda va por cuenta de la casa.",
    foto: "pupusas",
    cuando: { forma: "semanal", empiezaEn: -70, dura: 240 },
    promo: {
      discount_type: "freebie",
      conditions: "Solo pupusas de queso con loroco. Máximo 6 por mesa.",
    },
  },
  {
    n: 3,
    negocio: "zapateria-central",
    type: "promotion",
    title: "30 % en toda la tienda",
    body: "Solo hoy: zapatos de vestir, tenis y sandalias. Uniformes escolares incluidos.",
    foto: "zapatos",
    cuando: { forma: "hoy-todo" },
    promo: { discount_type: "percentage", discount_value: 30, stock: 40 },
  },
  {
    n: 4,
    negocio: "bar-la-esquina",
    type: "event",
    title: "Noche de karaoke",
    body: "Trae a tu grupo, elige tu canción y gánate una cubeta. Inscripciones en barra.",
    foto: "karaoke",
    cuando: { forma: "hoy", empiezaEn: 190, dura: 180 },
  },
  {
    n: 5,
    negocio: "barberia-don-chepe",
    type: "promotion",
    title: "Corte + barba por $5",
    body: "Con toalla caliente y perfilado. Por orden de llegada.",
    foto: "barberia",
    cuando: { forma: "hoy-todo" },
    promo: { discount_type: "price", promo_price: 5, code: "CHEPE5" },
  },
  {
    n: 6,
    negocio: "neveria-el-pino",
    type: "promotion",
    title: "El segundo sorbete a mitad de precio",
    body: "De mango, nance, arrayán o leche. De martes a domingo.",
    foto: "helado",
    cuando: { forma: "semanal", empiezaEn: -200, dura: 300 },
    promo: { discount_type: "percentage", discount_value: 50 },
  },
  {
    n: 7,
    negocio: "tostaduria-chaparrastique",
    type: "announcement",
    title: "Ya llegó la cosecha nueva",
    body: "Café de las fincas de Chinameca, tostado esta semana. Pídelo en grano o molido.",
    foto: "cafe-cereza",
    cuando: { forma: "temporada", quedanDias: 12 },
  },
  {
    n: 8,
    negocio: "ferreteria-el-volcan",
    type: "promotion",
    title: "Feria de herramientas: $10 menos",
    body: "En compras de más de $50 en herramienta manual y eléctrica.",
    foto: "ferreteria",
    cuando: { forma: "temporada", quedanDias: 5 },
    promo: {
      discount_type: "fixed",
      discount_value: 10,
      conditions: "Compras desde $50. No acumulable.",
    },
  },
  {
    n: 9,
    negocio: "mariscos-el-cuco",
    type: "promotion",
    title: "Coctel de conchas a $3.50",
    body: "Mañana, todo el día, mientras duren. Con limón, cebolla morada y salsa negra.",
    foto: "ceviche",
    cuando: { forma: "manana", hora: "11:00", dura: 360 },
    promo: { discount_type: "price", promo_price: 3.5 },
  },
  {
    n: 10,
    negocio: "academia-sabor",
    type: "event",
    title: "Clase abierta de salsa",
    body: "Para principiantes, sin pareja. Ven con ropa cómoda.",
    foto: null,
    cuando: { forma: "manana", hora: "18:00", dura: 90 },
  },
  {
    n: 11,
    negocio: "panaderia-la-espiga",
    type: "announcement",
    title: "Quesadilla recién salida del horno",
    body: "Cada tarde a las cuatro. Llega temprano, que vuela.",
    foto: "pan-dulce",
    cuando: { forma: "temporada", quedanDias: 30 },
  },
  {
    n: 12,
    negocio: "horno-de-lena",
    type: "promotion",
    title: "Pizza familiar a $9.99",
    body: "De pepperoni, suprema o la de loroco con chorizo. Para comer aquí o llevar.",
    foto: "pizza",
    cuando: { forma: "semanal", empiezaEn: 80, dura: 180 },
    promo: { discount_type: "price", promo_price: 9.99 },
  },
  {
    n: 13,
    negocio: "fruteria-la-cosecha",
    type: "announcement",
    title: "Llegó el mango de temporada",
    body: "Mango tommy y mango indio. Por unidad o por docena.",
    foto: "mercado",
    cuando: { forma: "temporada", quedanDias: 9 },
  },
  {
    n: 14,
    negocio: "bar-la-esquina",
    type: "event",
    title: "Viernes de banda en vivo",
    body: "Los Tiburones del Golfo, desde las nueve. Reserva tu mesa.",
    foto: "musica",
    cuando: { forma: "manana", hora: "21:00", dura: 180 },
  },
  {
    n: 15,
    negocio: "cafe-el-mirador",
    type: "promotion",
    title: "Desayuno típico a $3.50",
    body: "Huevos picados, frijoles, plátano, crema, queso y café de olla.",
    foto: "latte",
    cuando: { forma: "temporada", quedanDias: 20 },
    promo: {
      discount_type: "price",
      promo_price: 3.5,
      conditions: "De 7:00 a 10:30 a. m.",
    },
  },
  {
    n: 16,
    negocio: "academia-sabor",
    type: "announcement",
    title: "Inscripciones abiertas para noviembre",
    body: "Grupos de mañana, tarde y fin de semana. Pregunta por el precio de pareja.",
    foto: null,
    cuando: { forma: "temporada", quedanDias: 15 },
  },
];

function publicacion(
  datos: PublicacionMuestra,
  negocios: Map<string, BusinessWithCategory>,
  ahora: number,
): FeedPost | null {
  const business = negocios.get(datos.negocio);
  if (!business) return null;

  const hoy = cityDate(new Date(ahora));
  const publicado = new Date(
    ahora - (datos.n * 5 + 30) * 60 * MIN,
  ).toISOString();
  const id = uuid("5a1f0000", datos.n);

  let horario: Pick<
    FeedPost,
    | "schedule"
    | "occurs_on"
    | "weekdays"
    | "time_start"
    | "duration_minutes"
    | "ends_at"
  >;
  const c = datos.cuando;
  switch (c.forma) {
    case "hoy": {
      const inicio = pared(ahora + c.empiezaEn * MIN);
      horario = {
        schedule: "day",
        occurs_on: inicio.dia,
        weekdays: null,
        time_start: inicio.hora,
        duration_minutes: c.dura,
        ends_at: null,
      };
      break;
    }
    case "hoy-todo":
      horario = {
        schedule: "day",
        occurs_on: hoy,
        weekdays: null,
        time_start: null,
        duration_minutes: null,
        ends_at: null,
      };
      break;
    case "semanal": {
      const inicio = pared(ahora + c.empiezaEn * MIN);
      horario = {
        schedule: "weekly",
        occurs_on: null,
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        time_start: inicio.hora,
        duration_minutes: c.dura,
        ends_at: null,
      };
      break;
    }
    case "manana":
      horario = {
        schedule: "day",
        occurs_on: addDays(hoy, 1),
        weekdays: null,
        time_start: `${c.hora}:00`,
        duration_minutes: c.dura,
        ends_at: null,
      };
      break;
    case "temporada":
      horario = {
        schedule: "range",
        occurs_on: null,
        weekdays: null,
        time_start: null,
        duration_minutes: null,
        ends_at: new Date(ahora + c.quedanDias * 24 * 60 * MIN).toISOString(),
      };
      break;
  }

  const promotion: Promotion | null = datos.promo
    ? {
        post_id: id,
        post_type: "promotion",
        discount_value: null,
        promo_price: null,
        conditions: null,
        code: null,
        stock: null,
        created_at: publicado,
        updated_at: publicado,
        ...datos.promo,
      }
    : null;

  return {
    id,
    business_id: business.id,
    type: datos.type,
    title: datos.title,
    body: datos.body,
    image_url: foto(datos.foto),
    product_id: null,
    starts_at: publicado,
    status: "published",
    is_hidden: false,
    hidden_note: null,
    created_at: publicado,
    updated_at: publicado,
    created_by: null,
    ...horario,
    product: null,
    promotion,
    business: {
      id: business.id,
      slug: business.slug,
      name: business.name,
      logo_url: business.logo_url,
      is_verified: business.is_verified,
      whatsapp: business.whatsapp,
    },
  };
}

type ProductoMuestra = {
  negocio: string;
  name: string;
  description?: string;
  price: number | null;
  previous_price?: number;
  foto?: string;
  destacado?: boolean;
  agotado?: boolean;
};

const PRODUCTOS: ProductoMuestra[] = [
  {
    negocio: "pupuseria-la-ceiba",
    name: "Pupusa revuelta",
    description: "Chicharrón, frijol y queso.",
    price: 0.75,
    foto: "pupusas-plato",
    destacado: true,
  },
  { negocio: "pupuseria-la-ceiba", name: "Queso con loroco", price: 0.8 },
  { negocio: "pupuseria-la-ceiba", name: "Frijol con queso", price: 0.7 },
  {
    negocio: "pupuseria-la-ceiba",
    name: "Pupusa de arroz",
    description: "Masa de arroz, más suave.",
    price: 0.85,
  },
  {
    negocio: "pupuseria-la-ceiba",
    name: "Orden para llevar (12)",
    description: "Con curtido y salsa aparte.",
    price: 8.5,
    previous_price: 9.5,
    foto: "pupusas-llevar",
  },
  { negocio: "pupuseria-la-ceiba", name: "Horchata grande", price: 1 },
  {
    negocio: "cafe-el-mirador",
    name: "Latte de la casa",
    price: 2.25,
    foto: "latte",
    destacado: true,
  },
  {
    negocio: "cafe-el-mirador",
    name: "Café de olla",
    description: "Con canela y dulce de panela.",
    price: 1.25,
    foto: "cafe-taza",
  },
  {
    negocio: "cafe-el-mirador",
    name: "Quesadilla salvadoreña",
    price: 1.5,
    foto: "pan-dulce",
  },
  {
    negocio: "cafe-el-mirador",
    name: "Chocolate caliente",
    price: 1.75,
    agotado: true,
  },
  {
    negocio: "tostaduria-chaparrastique",
    name: "Café molido, 1 libra",
    price: 6.5,
    foto: "cafe-grano",
    destacado: true,
  },
  {
    negocio: "tostaduria-chaparrastique",
    name: "Café en grano, 1 libra",
    price: 7,
    foto: "cafe-cereza",
  },
  {
    negocio: "zapateria-central",
    name: "Flats de cuero",
    price: 14.99,
    previous_price: 21.99,
    foto: "zapatos",
    destacado: true,
  },
  { negocio: "zapateria-central", name: "Zapato escolar negro", price: 18.5 },
  {
    negocio: "mariscos-el-cuco",
    name: "Coctel de conchas",
    price: 4.5,
    foto: "ceviche",
    destacado: true,
  },
  { negocio: "mariscos-el-cuco", name: "Sopa de mariscos", price: 8.75 },
  {
    negocio: "horno-de-lena",
    name: "Pizza familiar suprema",
    price: 12.99,
    foto: "pizza",
  },
];

function producto(
  datos: ProductoMuestra,
  i: number,
  negocios: Map<string, BusinessWithCategory>,
  ahora: number,
): ProductWithCategories & ProductWithBusiness {
  const business = negocios.get(datos.negocio)!;
  const creado = new Date(ahora - (i + 3) * 24 * 60 * MIN).toISOString();
  return {
    id: uuid("5a200000", i + 1),
    business_id: business.id,
    name: datos.name,
    description: datos.description ?? null,
    price: datos.price,
    previous_price: datos.previous_price ?? null,
    image_url: foto(datos.foto ?? null),
    is_available: !datos.agotado,
    is_featured: Boolean(datos.destacado),
    search_vector: null,
    created_at: creado,
    updated_at: creado,
    categories: business.category ? [business.category] : [],
    business: {
      id: business.id,
      slug: business.slug,
      name: business.name,
      logo_url: business.logo_url,
      is_verified: business.is_verified,
    },
  };
}

export type Muestra = {
  negocios: BusinessWithCategory[];
  publicaciones: FeedPost[];
  productos: (ProductWithCategories & ProductWithBusiness)[];
};

/** Todo el mundo de muestra, recalculado para este instante. */
export function datosDeMuestra(instante: Date = new Date()): Muestra {
  const ahora = instante.getTime();
  const negocios = NEGOCIOS.map((datos) => negocio(datos, ahora));
  const porSlug = new Map(negocios.map((b) => [b.slug, b]));
  const publicaciones = PUBLICACIONES.map((p) =>
    publicacion(p, porSlug, ahora),
  ).filter((p): p is FeedPost => p !== null);
  const productos = PRODUCTOS.map((p, i) => producto(p, i, porSlug, ahora));
  return { negocios, publicaciones, productos };
}

/** Lo que coincide con una búsqueda, sin acentos ni mayúsculas. */
export function coincide(texto: string | null | undefined, consulta: string) {
  const limpiar = (s: string) =>
    s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return Boolean(texto) && limpiar(texto!).includes(limpiar(consulta));
}
