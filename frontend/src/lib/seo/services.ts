import type { Locale } from '@/i18n-config';

/**
 * Programmatic SEO — Service catalog.
 *
 * Each service drives a family of [service]/[city] landing pages. Copy is
 * bilingual and keyword-mapped to the research in `marketing/seo-research/`.
 * Slugs differ per locale so URLs read natively in each language:
 *   EN  /en/mobile-car-detailing/brickell
 *   ES  /es/detallado-de-autos-a-domicilio/brickell
 *
 * Prices are "starting from" anchors — edit to match Supabase `services`.
 */

export interface LocalizedText {
    en: string;
    es: string;
}

export interface DetailService {
    /** stable internal id (never in a URL) */
    id: string;
    /** locale-specific URL slug */
    slug: LocalizedText;
    /** schema.org Service type refinement */
    schemaType: string;
    name: LocalizedText;
    /** one-line value prop, used in hero subhead + meta */
    tagline: LocalizedText;
    /** starting price in USD */
    priceFrom: number;
    /** typical duration in minutes */
    durationMin: number;
    /** what's included — rendered as a checklist */
    includes: LocalizedText[];
    /** primary head keyword this service targets (per research) */
    headKeyword: LocalizedText;
    /** sitemap priority weight */
    priority: number;
    /** icon glyph used in cards (matches home-page style) */
    icon: string;
    /** path to local image asset */
    imageUrl: string;
    imageUrls?: string[];
    /** Real before/after photos shown next to the hero. Services without one keep the plain hero. */
    heroPair?: {
        before: string;
        after: string;
        beforeAlt: LocalizedText;
        afterAlt: LocalizedText;
    };
}

export const SERVICES: DetailService[] = [
    {
        id: 'mobile-car-detailing',
        slug: { en: 'mobile-car-detailing', es: 'detallado-de-autos-a-domicilio' },
        schemaType: 'AutoWash',
        name: { en: 'Mobile Car Detailing', es: 'Lavado de Autos a Domicilio' },
        tagline: {
            en: 'Our team comes straight to your door — home or office — no driving, no waiting rooms. Every vehicle gets the same careful attention, whether it is a daily commuter or a weekend favorite. ZERO RISK — inspect first, then authorize the payment.',
            es: 'Nuestro equipo llega directo hasta tu puerta — casa u oficina — sin manejar, sin salas de espera. Cada vehículo recibe la misma atención cuidadosa, ya sea tu auto de todos los días o el de fin de semana. CERO RIESGO — primero revisa, después autorizas el pago.',
        },
        priceFrom: 70,
        durationMin: 80,
        includes: [
            { en: 'Hand wash to prevent paint damage', es: 'Lavado a mano para no arañar la pintura' },
            { en: 'Wheel & tire deep clean', es: 'Limpieza profunda de rines y llantas' },
            { en: 'Interior vacuum & wipe-down', es: 'Aspirado y limpieza interior' },
            { en: 'Windows cleaning in & out', es: 'Limpieza de vidrios por dentro y fuera' },
            { en: 'Spray wax protection', es: 'Protección con cera en spray' },
            { en: 'Tire shine & trim dressing', es: 'Abrillantado de llantas y molduras' },
        ],
        headKeyword: { en: 'Mobile Car Detailing', es: 'Lavado de Autos a Domicilio' },
        priority: 1.0,
        icon: '🚐',
        imageUrl: '/images/services/mobile-car-detailing-01.jpg',
        imageUrls: [
            '/images/services/mobile-car-detailing-01.jpg',
            '/images/services/mobile-car-detailing-02.jpg',
            '/images/services/mobile-car-detailing-03.jpg',
            '/images/services/mobile-car-detailing-04.jpg',
            '/images/services/mobile-car-detailing-05.jpg',
            '/images/services/mobile-car-detailing-06.jpg',
        ],
    },
    {
        id: 'interior-detailing',
        slug: { en: 'interior-car-detailing', es: 'detallado-interior-de-autos' },
        schemaType: 'AutoWash',
        name: { en: 'Interior Car Detailing', es: 'Limpieza Interior de Autos' },
        tagline: {
            en: 'Our team deep-cleans every surface inside your car — seats, carpets, vents, and dash restored. We pay attention to the details most car washes skip, from cup holders to door jambs. ZERO RISK — inspect first, then authorize the payment.',
            es: 'Nuestro equipo limpia a fondo cada superficie interior — asientos, alfombras, rejillas y tablero restaurados. Cuidamos los detalles que la mayoría de los lavados se saltan, desde portavasos hasta marcos de puertas. CERO RIESGO — primero revisa, después autorizas el pago.',
        },
        priceFrom: 200,
        durationMin: 180,
        includes: [
            { en: 'Full interior vacuum', es: 'Aspirado interior completo' },
            { en: 'Steam-clean seats & carpets', es: 'Limpieza a vapor de asientos y alfombras' },
            { en: 'Seat cleaning & conditioning', es: 'Limpieza y acondicionado de asientos' },
            { en: 'Dashboard & console detail', es: 'Detallado de tablero y consola' },
            { en: 'Air vent & crevice cleaning', es: 'Limpieza de rejillas y hendiduras' },
            { en: 'Odor & pet-hair removal', es: 'Eliminación de olores y pelo de mascota' },
        ],
        headKeyword: { en: 'Interior Car Detailing', es: 'Limpieza de Carros por Dentro' },
        priority: 0.9,
        icon: '🪑',
        imageUrl: '/images/services/interior-car-detailing.png',
        heroPair: {
            before: '/images/services/interior-1.jpg',
            after: '/images/services/interior-2.jpg',
            beforeAlt: {
                en: 'Dirty front car seat before interior cleaning',
                es: 'Asiento delantero sucio antes de la limpieza interior',
            },
            afterAlt: {
                en: 'Clean rear car seat after mobile interior cleaning',
                es: 'Asiento trasero limpio después de la limpieza interior a domicilio',
            },
        },
    },
    {
        id: 'exterior-detailing',
        slug: { en: 'exterior-car-detailing', es: 'detallado-exterior-de-autos' },
        schemaType: 'AutoWash',
        name: { en: 'Exterior Hand Wash & Wax', es: 'Lavado de Carros a Mano y Encerado' },
        tagline: {
            en: 'A thorough exterior restoration that goes beyond a standard car wash — foam pre-wash, a safe two-bucket hand wash, clay bar decontamination, and a wax sealant for a deep, glossy shine that lasts. This is the kind of finish that turns heads in the driveway. ZERO RISK — inspect first, then authorize the payment.',
            es: 'Una restauración exterior completa que va más allá de un lavado estándar — espuma antes del lavado, lavado a mano con el método de dos cubetas, descontaminación con clay bar, y cera selladora para un brillo profundo y duradero. Es el tipo de acabado que se nota desde la entrada de tu casa. CERO RIESGO — primero revisa, después autorizas el pago.',
        },
        priceFrom: 200,
        durationMin: 180,
        includes: [
            { en: 'Water spot removal', es: 'Eliminación de manchas de agua' },
            { en: 'Clay-bar decontamination', es: 'Descontaminación con clay bar' },
            { en: 'Rust removal if needed', es: 'Eliminación de óxido si es necesario' },
            { en: 'Wax sealant applied', es: 'Aplicación de sellador líquido' },
            { en: 'Trim & plastic restoration', es: 'Restauración de molduras y plásticos' },
            { en: 'Interior & exterior wheel cleaning', es: 'Lavado de rines exterior e interior' },
        ],
        headKeyword: { en: 'Hand Car Wash & Wax', es: 'Lavado y Encerado de Carros' },
        priority: 0.9,
        icon: '✨',
        imageUrl: '/images/services/exterior-detailing-01.jpg',
        imageUrls: [
            '/images/services/exterior-detailing-01.jpg',
            '/images/services/exterior-detailing-02.jpg',
            '/images/services/exterior-detailing-03.jpg',
            '/images/services/exterior-detailing-04.jpg',
            '/images/services/exterior-detailing-05.jpg',
        ],
    },
    {
        id: 'ceramic-coating',
        slug: { en: 'ceramic-coating', es: 'recubrimiento-ceramico' },
        schemaType: 'AutoWash',
        name: { en: 'Ceramic Coating & Paint Correction', es: 'Recubrimiento Cerámico para Carros' },
        tagline: {
            en: 'Years of protection and a mirror finish — hydrophobic, UV-resistant, gloss-locked. Rain beads off, dirt slides away, and your paint stays protected against the Miami sun and salt air.',
            es: 'Años de protección y acabado espejo — hidrofóbico, resistente a UV, brillo sellado. La lluvia resbala, la suciedad no se pega, y tu pintura queda protegida contra el sol y el aire salado de Miami.',
        },
        priceFrom: 999,
        durationMin: 1440,
        includes: [
            { en: 'Full wash & paint decontamination', es: 'Lavado y descontaminación de pintura completos' },
            { en: 'Full paint correction', es: 'Corrección de pintura completa' },
            { en: 'Professional ceramic application', es: 'Aplicación cerámica profesional' },
            { en: 'Hydrophobic, self-cleaning finish', es: 'Acabado hidrofóbico autolimpiante' },
            { en: 'Final quality inspection', es: 'Revisión final de calidad' },
            { en: 'Aftercare & maintenance guidance', es: 'Guía de cuidado y mantenimiento posterior' },
        ],
        headKeyword: { en: 'Ceramic Coating', es: 'Recubrimiento Cerámico para Carros' },
        priority: 0.8,
        icon: '🛡️',
        imageUrl: '/images/services/ceramic-coating-01.jpg',
        imageUrls: [
            '/images/services/ceramic-coating-01.jpg',
            '/images/services/ceramic-coating-02.jpg',
            '/images/services/ceramic-coating-03.jpg',
            '/images/services/ceramic-coating-04.jpg',
            '/images/services/ceramic-coating-05.jpg',
            '/images/services/ceramic-coating-06.jpg',
            '/images/services/ceramic-coating-07.jpg',
            '/images/services/ceramic-coating-08.jpg',
            '/images/services/ceramic-coating-09.jpg',
            '/images/services/ceramic-coating-10.jpg',
            '/images/services/ceramic-coating-11.jpg',
            '/images/services/ceramic-coating-12.jpg',
        ],
    },
    {
        id: 'express-detail',
        slug: { en: 'express-detailing', es: 'detallado-express' },
        schemaType: 'AutoWash',
        name: { en: 'Express Car Wash & Detail', es: 'Lavado Express de Carros' },
        tagline: {
            en: 'A quick refresh for your daily driver — vacuum, wipe-down, and a hand wash in under 90 minutes. Perfect for a busy week when your car needs a boost but you do not have hours to spare. ZERO RISK — inspect first, then authorize the payment.',
            es: 'Una renovación rápida para tu auto del día a día — aspirado, limpieza y lavado a mano en menos de 90 minutos. Perfecto para una semana ocupada cuando tu auto necesita un empujón, pero no tienes horas de sobra. CERO RIESGO — primero revisa, después autorizas el pago.',
        },
        priceFrom: 70,
        durationMin: 90,
        includes: [
            { en: 'Interior vacuum & wipe-down', es: 'Aspirado y limpieza interior' },
            { en: 'Dashboard, console, doors & panels cleaned', es: 'Limpieza de tablero, consola, puertas y paneles' },
            { en: 'Cup holders, glass & interior surfaces cleaned', es: 'Limpieza de portavasos, vidrios y superficies interiores' },
            { en: 'Hand wash & door jambs cleaned', es: 'Lavado a mano y limpieza de marcos de puertas' },
            { en: 'Wheels, tires, gas cap & bug removal', es: 'Limpieza de rines, llantas, tapa de gasolina y eliminación de insectos' },
        ],
        headKeyword: { en: 'Express Car Wash & Detail', es: 'Lavado Express de Carros' },
        priority: 0.9,
        icon: '⚡',
        imageUrl: '/images/services/express-detail-01.jpg',
        imageUrls: [
            '/images/services/express-detail-01.jpg',
            '/images/services/express-detail-02.jpg',
            '/images/services/express-detail-03.jpg',
            '/images/services/express-detail-04.jpg',
            '/images/services/express-detail-05.jpg',
            '/images/services/express-detail-06.jpg',
        ],
    },
    {
        id: 'headlight-restoration',
        slug: { en: 'headlight-restoration', es: 'restauracion-de-luces' },
        schemaType: 'AutoWash',
        name: { en: 'Headlight Restoration', es: 'Pulido de Faros' },
        tagline: {
            en: 'Restore cloudy, yellowed headlights to like-new clarity — better visibility, better looks, in under 2 hours. This is a small fix that makes a big difference every time you drive at night. ZERO RISK — inspect first, then authorize the payment.',
            es: 'Restaura tus faros opacos y amarillentos a una claridad como nueva — mejor visibilidad, mejor apariencia, en menos de 2 horas. Es un arreglo pequeño que hace una gran diferencia cada vez que manejas de noche. CERO RIESGO — primero revisa, después autorizas el pago.',
        },
        priceFrom: 100,
        durationMin: 120,
        includes: [
            { en: 'Deep cleaning to remove dirt, debris & contaminants', es: 'Limpieza profunda para eliminar suciedad, residuos y contaminantes' },
            { en: 'Multi-stage sanding to remove oxidation & yellowing', es: 'Lijado en múltiples etapas para eliminar oxidación y amarillamiento' },
            { en: 'Protective polymer coating for lasting clarity', es: 'Recubrimiento de polímero protector para claridad duradera' },
            { en: 'UV protection against future oxidation & sun damage', es: 'Protección UV contra oxidación futura y daño solar' },
        ],
        headKeyword: { en: 'Headlight Restoration', es: 'Pulido de Faros' },
        priority: 0.8,
        icon: '💡',
        imageUrl: '/images/services/headlight-restoration-01.jpg',
        imageUrls: [
            '/images/services/headlight-restoration-01.jpg',
            '/images/services/headlight-restoration-02.jpg',
            '/images/services/headlight-restoration-03.jpg',
            '/images/services/headlight-restoration-04.jpg',
            '/images/services/headlight-restoration-05.jpg',
            '/images/services/headlight-restoration-06.jpg',
        ],
        heroPair: {
            before: '/images/services/headlight-before.jpg',
            after: '/images/services/headlight-after.jpg',
            beforeAlt: {
                en: 'Cloudy, oxidized headlight before restoration',
                es: 'Faro opaco y oxidado antes del pulido',
            },
            afterAlt: {
                en: 'Clear headlight after mobile headlight restoration',
                es: 'Faro claro después del pulido de faros a domicilio',
            },
        },
    },
];
export function getServiceBySlug(slug: string, locale: Locale): DetailService | undefined {
    return SERVICES.find((s) => s.slug[locale] === slug);
}

export function t(text: LocalizedText, locale: Locale): string {
    return text[locale];
}
