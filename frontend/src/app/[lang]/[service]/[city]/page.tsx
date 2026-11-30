import FloatingWhatsApp from '@/components/landing/FloatingWhatsApp';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { i18n, type Locale } from '@/i18n-config';
import { getDictionary } from '@/lib/dictionaries';
import ZipChecker from '@/components/ZipChecker/ZipChecker';
import JsonLd from '@/components/seo/JsonLd';
import HeroPhoto from '@/components/seo/HeroPhoto';
import { Check, MapPin, Phone, X } from 'lucide-react';
import { CITY_PACKAGES, PACKAGE_SERVICE_IDS } from '@/lib/seo/cityHero';
import { getAllLandingParams, resolveLanding } from '@/lib/seo/landing';
import { SERVICES, t } from '@/lib/seo/services';
import { NEIGHBORHOODS, getNearbyNeighborhoods } from '@/lib/seo/locations';
import { SERVICE_GUIDES, type L } from '@/lib/seo/serviceGuides';
import { galleryPath } from '@/lib/gallery';
import { createServiceClient } from '@/lib/supabase/server';
import { serviceSlug as dbServiceSlug } from '@/lib/seo/serviceNames';
import {
    getCityServiceBusinessSchema,
    getFaqSchema,
    getBreadcrumbSchema,
} from '@/lib/seo/schema';

export const dynamicParams = false;

// Booking links read the service names from Supabase; refresh them every 5 minutes.
export const revalidate = 300;

/**
 * Which service (English URL slug under /services/) each landing page should preselect
 * in the booking flow. null = general page, the customer picks from the full list.
 * The ceramic coating is done in the shop and is not a bookable service, so it has none.
 */
const BOOKING_SERVICE_SLUG: Record<string, string | null> = {
    'interior-detailing': 'interior-detail',
    'exterior-detailing': 'exterior-detail',
    'express-detail': 'express-detail',
    'headlight-restoration': 'headlight-restoration',
    'ceramic-coating': null,
    'mobile-car-detailing': null,
};

/** English name (as stored in Supabase) of the service behind a landing page, or null. */
async function getBookingServiceName(landingServiceId: string): Promise<string | null> {
    const targetSlug = BOOKING_SERVICE_SLUG[landingServiceId] ?? null;
    if (!targetSlug) return null;
    try {
        const supabase = createServiceClient();
        const { data, error } = await supabase
            .from('services')
            .select('name, name_es')
            .eq('is_active', true)
            .limit(12);
        if (error || !data) return null;
        const match = (data as { name: string; name_es: string | null }[]).find(
            (svc) => dbServiceSlug(svc, 'en') === targetSlug
        );
        return match?.name ?? null;
    } catch {
        // Never break the page: without the service the link works as before.
        return null;
    }
}

export function generateStaticParams() {
    return getAllLandingParams();
}

function formatDuration(minutes: number, locale: Locale): string {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const hourLabel = locale === 'es' ? 'h' : 'hr';
    if (hours === 0) return `${rest} min`;
    return rest === 0 ? `${hours} ${hourLabel}` : `${hours} ${hourLabel} ${rest} min`;
}

function durationPhrase(minutes: number, locale: Locale): string {
    return locale === 'es' ? `aproximadamente ${formatDuration(minutes, locale)}` : `about ${formatDuration(minutes, locale)}`;
}

function fill(text: string, vars: { price: string; duration: string }): string {
    return text.split('{price}').join(vars.price).split('{duration}').join(vars.duration);
}

function normalize(lang: string): Locale {
    return i18n.locales.includes(lang as Locale) ? (lang as Locale) : 'en';
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ lang: string; service: string; city: string }>;
}): Promise<Metadata> {
    const { lang, service, city } = await params;
    const locale = normalize(lang);
    const content = resolveLanding(locale, service, city);
    if (!content) return {};
    return {
        title: { absolute: content.title },
        description: content.metaDescription,
        alternates: {
            canonical: content.path,
            languages: {
                en: `/en/${content.service.slug.en}/${content.neighborhood.slug}`,
                es: `/es/${content.service.slug.es}/${content.neighborhood.slug}`,
            },
        },
        openGraph: {
            type: 'website',
            title: content.title,
            description: content.metaDescription,
            url: content.path,
            locale: locale === 'es' ? 'es_ES' : 'en_US',
        },
        twitter: {
            card: 'summary_large_image',
            title: content.title,
            description: content.metaDescription,
        },
    };
}

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER; // digits only, e.g. 13055551234
const PHONE = (process.env.NEXT_PUBLIC_BUSINESS_PHONE || '+13059884449').trim();

export default async function ServiceCityPage({
    params,
}: {
    params: Promise<{ lang: string; service: string; city: string }>;
}) {
    const { lang, service: serviceSlug, city } = await params;
    const locale = normalize(lang);
    const content = resolveLanding(locale, serviceSlug, city);
    if (!content) notFound();

    const { service, neighborhood } = content;
    const pair = service.heroPair;
    /** Extra classes only when this service has a before/after pair (mobile order + desktop side photos). */
    const hp = (cls: string) => (pair ? ` ${cls}` : '');
    const dict = await getDictionary(locale);
    const es = locale === 'es';

    // Same link the service pages use: the booking opens with this service already chosen.
    const bookingServiceName = await getBookingServiceName(service.id);
    const bookHref = bookingServiceName
        ? `/${locale}/booking/select?service=${encodeURIComponent(bookingServiceName)}`
        : `/${locale}/booking/select`;
    const waText = encodeURIComponent(
        es
            ? `Hola, quiero ${service.name.es} en ${neighborhood.name}.`
            : `Hi, I'd like ${service.name.en} in ${neighborhood.name}.`
    );
    const waHref = WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${waText}` : null;
    const isShop = service.id === 'ceramic-coating';
    const showPackages = PACKAGE_SERVICE_IDS.includes(service.id);

    const otherServices = SERVICES.filter((s) => s.id !== service.id);
    // The city catalog and the educational guides were named independently, so a
    // couple of ids differ even though they're the same service — map those here
    // rather than renaming either catalog (renaming would change live URLs).
    const GUIDE_KEY_BY_SERVICE_ID: Record<string, string> = {
        'interior-detailing': 'interior-detail',
        'exterior-detailing': 'exterior-detail',
    };
    const guideKeyFor = (id: string) => GUIDE_KEY_BY_SERVICE_ID[id] ?? id;
    const showBestFor = SERVICES.every((s) => SERVICE_GUIDES[guideKeyFor(s.id)]);
    const guide = SERVICE_GUIDES[guideKeyFor(service.id)];
    const guideVars = { price: `$${service.priceFrom}`, duration: durationPhrase(service.durationMin, locale) };
    const tg = (text: L): string => fill(text[locale], guideVars);
    const gallery = content.imageUrls && content.imageUrls.length > 1 ? content.imageUrls : [content.imageUrl];
    const steps = es
        ? [
            { title: 'Reserva en línea', text: `Elige tu servicio y confirma tu dirección en ${neighborhood.name}.` },
            service.id === 'ceramic-coating'
                ? { title: 'Trae tu auto a Doral', text: 'Lo trabajamos en nuestro taller, en un ambiente controlado y sin polvo.' }
                : { title: 'Llegamos a tu puerta', text: 'Nuestro equipo llega con todo el equipo necesario — tú no mueves nada.' },
            { title: 'Revisa y aprueba', text: 'Solo pagas cuando apruebas el trabajo terminado.' },
        ]
        : [
            { title: 'Book online', text: `Pick your service and confirm your address in ${neighborhood.name}.` },
            service.id === 'ceramic-coating'
                ? { title: 'Bring your car to Doral', text: 'We work on it at our shop, in a controlled, dust-free space.' }
                : { title: 'We come to your door', text: "Our team arrives fully equipped — you don't lift a finger." },
            { title: 'Review and approve', text: 'You only pay once you approve the finished job.' },
        ];
    const nearby = getNearbyNeighborhoods(neighborhood.slug, 5);

    const breadcrumbs = getBreadcrumbSchema(
        [
            { name: es ? 'Inicio' : 'Home', path: '' },
            { name: t(service.name, locale), path: `/${service.slug[locale]}/${neighborhood.slug}` },
        ],
        locale
    );

    return (
        <main className="min-h-screen bg-[#131835] text-white">
            <JsonLd
                data={[
                    getCityServiceBusinessSchema(
                        dict.common.siteName,
                        t(service.name, locale),
                        content.metaDescription,
                        neighborhood.name,
                        content.alternates[locale],
                        service.priceFrom
                    ),
                    getFaqSchema(content.faqs),
                    breadcrumbs,
                ]}
            />

            <style>{`
                @keyframes dtwRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
                .dtw-rise { animation: dtwRise .7s cubic-bezier(.2,.7,.2,1) both; }
            `}</style>

            {/* ── Header ─────────────────────────────────────────────── */}
            <header className="sticky top-0 z-30 border-b border-white/5 bg-[#131835]/80 backdrop-blur-md">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                    <Link href={`/${locale}`} className="flex items-center gap-2">
                        <Image src="/dtailwash_logo_final.png" alt="Lux Auto Detail Services"  width={1942} height={809} className="h-8 w-auto" style={{ width: 'auto' }} priority />
                    </Link>
                    <div className="flex items-center gap-3">
                        <Link href={`/${es ? 'en' : 'es'}/${service.slug[es ? 'en' : 'es']}/${neighborhood.slug}`}
                            className="text-xs uppercase tracking-widest text-white/50 transition-colors hover:text-white">
                            {es ? 'EN' : 'ES'}
                        </Link>
                        <Link href={bookHref}
                            className="rounded-full bg-[#D0B078] px-5 py-2 text-sm font-semibold text-[#131835] shadow-[0_0_24px_rgba(208,176,120,0.25)] transition-transform hover:scale-[1.03]">
                            {es ? 'Reservar' : 'Book now'}
                        </Link>
                    </div>
                </div>
            </header>

            {/* ── Hero: centered local-landing style ──────────────────── */}
            <section className="relative overflow-hidden px-6 pt-14 pb-10 sm:pt-20">
                <div className="pointer-events-none absolute inset-0 [background:radial-gradient(120%_90%_at_50%_-10%,rgba(208,176,120,0.14),transparent_60%)]" />
                <div className={`relative mx-auto text-center ${pair ? 'max-w-6xl flex flex-col lg:grid lg:grid-cols-[14rem_minmax(0,1fr)_14rem] xl:grid-cols-[18rem_minmax(0,1fr)_18rem] lg:gap-x-8' : 'max-w-5xl'}`}>
                    <div className={`dtw-rise mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-[#D0B078]/30 bg-[#D0B078]/5 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-[#D0B078]${hp('order-1 lg:col-span-3')}`} style={{ animationDelay: '0ms' }}>
                        <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                        {es ? `Ahora sirviendo ${neighborhood.name}` : `Now serving ${neighborhood.name}`}
                    </div>
                    <h1 className={`dtw-rise text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl${hp('order-2 lg:col-span-3')}`} style={{ fontFamily: 'var(--font-display)', animationDelay: '80ms' }}>
                        {content.h1}
                    </h1>
                    <p className={`dtw-rise mx-auto mt-4 max-w-xl text-lg font-light leading-relaxed text-white/75${hp('order-7 w-full lg:order-none lg:col-start-2 lg:row-start-3')}`} style={{ animationDelay: '140ms' }}>
                        {content.heroSub}
                    </p>

                    <div className={`dtw-rise mx-auto mt-6 grid max-w-md grid-cols-2 gap-2${hp('order-3 w-full lg:col-start-2 lg:row-start-4')}`} style={{ animationDelay: '200ms' }}>
                        <a
                            href={`tel:${PHONE}`}
                            className={`flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-base font-semibold text-[#131835] transition-transform hover:scale-[1.02] ${waHref ? '' : 'col-span-2'}`}
                        >
                            <Phone aria-hidden="true" className="h-4 w-4" />
                            {es ? 'Llamar' : 'Call'}
                        </a>
                        {waHref && (
                            <a href={waHref} className="flex items-center justify-center rounded-xl bg-[#25D366] px-4 py-3 text-base font-semibold text-white transition-transform hover:scale-[1.02]">
                                WhatsApp
                            </a>
                        )}
                        <Link
                            href={bookHref}
                            className="col-span-2 rounded-xl bg-[#D0B078] px-4 py-3.5 text-base font-semibold text-[#131835] shadow-[0_0_24px_rgba(208,176,120,0.25)] transition-transform hover:scale-[1.02]"
                        >
                            {es ? 'Reserva en línea →' : 'Book online →'}
                        </Link>
                    </div>

                    {pair && (
                        <>
                            {/* Before / after: side by side under the buttons on phones, on both sides of the text on wide screens */}
                            <div className="order-5 mx-auto mt-6 grid w-full max-w-md grid-cols-2 gap-3 lg:contents">
                                {[
                                    { src: pair.before, alt: pair.beforeAlt[locale], label: es ? 'Antes' : 'Before', chip: 'bg-[#7a2d2d]/90', place: 'lg:col-start-1' },
                                    { src: pair.after, alt: pair.afterAlt[locale], label: es ? 'Después' : 'After', chip: 'bg-[#1e8250]/90', place: 'lg:col-start-3' },
                                ].map((ph) => (
                                    <HeroPhoto
                                        key={ph.src}
                                        src={ph.src}
                                        alt={ph.alt}
                                        label={ph.label}
                                        chip={ph.chip}
                                        className={`aspect-[3/4] rounded-2xl border border-white/10 lg:row-span-5 lg:row-start-3 lg:mt-6 lg:self-start ${ph.place}`}
                                        sizes="(min-width: 1280px) 288px, (min-width: 1024px) 224px, 45vw"
                                        closeLabel={es ? 'Cerrar' : 'Close'}
                                        zoomLabel={es ? 'Ampliar foto' : 'Enlarge photo'}
                                    />
                                ))}
                            </div>
                            <p className="order-6 mt-5 lg:col-start-2 lg:row-start-6">
                                <Link
                                    href={galleryPath(locale)}
                                    className="inline-flex items-center rounded-full border-2 border-[#D0B078] bg-[#D0B078]/10 px-6 py-3 text-base font-semibold text-[#D0B078] transition-colors hover:bg-[#D0B078] hover:text-black"
                                >
                                    {es ? 'Ver más trabajos realizados →' : 'See more of our work →'}
                                </Link>
                            </p>
                        </>
                    )}

                    <div className={`mx-auto mt-8 max-w-md text-left${hp('order-8 w-full lg:col-start-2 lg:row-start-7')}`}>
                        <p className="text-xs uppercase tracking-widest text-[#D0B078]">
                            {es ? `Precios en ${neighborhood.name}` : `${neighborhood.name} prices`}
                        </p>
                        {showPackages ? (
                            <ul className="mt-3 space-y-3">
                                {CITY_PACKAGES.map((p) => (
                                    <li key={p.key}>
                                        <Link
                                            href={bookHref}
                                            className={`relative flex items-center justify-between gap-4 rounded-2xl border bg-white/[0.03] px-4 py-3.5 transition-colors hover:border-[#D0B078]/60 ${p.recommended ? 'border-[#D0B078]' : 'border-white/10'}`}
                                        >
                                            {p.recommended && (
                                                <span className="absolute -top-2.5 right-3 rounded-md bg-[#D0B078] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#131835]">
                                                    {es ? 'RECOMENDADO' : 'RECOMMENDED'}
                                                </span>
                                            )}
                                            <span>
                                                <span className="block font-semibold">{p.name[locale]}</span>
                                                <span className="mt-0.5 block text-sm text-white/55">{p.desc[locale]}</span>
                                            </span>
                                            <span className="shrink-0 text-right">
                                                <span className="block text-[11px] text-white/50">{es ? 'desde' : 'from'}</span>
                                                <span className="text-xl font-bold">${p.price}</span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-[#D0B078] bg-white/[0.03] px-4 py-3.5">
                                <span>
                                    <span className="block font-semibold">{t(service.name, locale)}</span>
                                    <span className="mt-0.5 block text-sm text-white/55">
                                        {isShop
                                            ? (es ? 'En nuestro taller · Doral, FL' : 'In-shop · Doral, FL')
                                            : (es ? `A domicilio · ${content.durationLabel}` : `At your location · ${content.durationLabel}`)}
                                    </span>
                                </span>
                                <span className="shrink-0 text-right">
                                    <span className="block text-[11px] text-white/50">{es ? 'desde' : 'from'}</span>
                                    <span className="text-xl font-bold">${service.priceFrom}</span>
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* ── Photo gallery: local proof, dedicated strip ─────────── */}
            {!pair && (
            <section className="px-6 pb-4">
                <div className="mx-auto max-w-5xl">
                    <p className="mb-4 text-center text-xs uppercase tracking-widest text-[#D0B078]">
                        {es ? 'Nuestro trabajo' : 'Our work'}
                    </p>
                    <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-3 gold-scrollbar">
                        {gallery.map((src, i) => (
                            <HeroPhoto
                                key={src}
                                src={src}
                                alt={es ? `${service.name.es} en ${neighborhood.name} ${i + 1}` : `${service.name.en} in ${neighborhood.name} ${i + 1}`}
                                sizes="(min-width: 640px) 320px, 256px"
                                priority={i === 0}
                                className="aspect-[4/3] w-64 shrink-0 snap-start rounded-2xl sm:w-80"
                                closeLabel={es ? 'Cerrar' : 'Close'}
                                zoomLabel={es ? 'Ampliar foto' : 'Enlarge photo'}
                            />
                        ))}
                    </div>
                    <p className="mt-3 text-center">
                        <Link
                            href={galleryPath(locale)}
                            className="inline-flex items-center rounded-full border-2 border-[#D0B078] bg-[#D0B078]/10 px-6 py-3 text-base font-semibold text-[#D0B078] transition-colors hover:bg-[#D0B078] hover:text-black"
                        >
                            {es ? 'Ver más de nuestro trabajo →' : 'See more of our work →'}
                        </Link>
                    </p>
                </div>
            </section>
            )}

            {/* ── How it works ─────────────────────────────────────────── */}
            <section className="border-y border-white/5 bg-white/[0.015] px-6 py-14 sm:py-20">
                <div className="mx-auto max-w-4xl">
                    <h2 className="mb-10 text-center text-3xl font-bold sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                        {es ? 'Cómo funciona' : 'How it works'}
                    </h2>
                    <div className="grid gap-8 sm:grid-cols-3">
                        {steps.map((s, i) => (
                            <div key={s.title} className="text-center">
                                <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#D0B078] text-sm font-bold text-[#131835]">
                                    {i + 1}
                                </div>
                                <h3 className="mb-1.5 text-base font-semibold">{s.title}</h3>
                                <p className="text-sm leading-relaxed text-white/60">{s.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Also in this city: quick links to the other 5 services, as a moving strip ── */}
            <section
                className="overflow-hidden border-b border-white/5 bg-white/[0.01] py-10 sm:py-12"
                aria-labelledby="also-in-city-heading"
            >
                <div className="mb-7 space-y-2 px-6 text-center">
                    <p id="also-in-city-heading" className="text-xs font-medium uppercase tracking-widest text-[#D0B078]">
                        {es ? `Más servicios en ${neighborhood.name}` : `More services in ${neighborhood.name}`}
                    </p>
                </div>
                <div className="[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
                    <div className="flex w-max animate-brand-marquee hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center">
                        {[0, 1].map((groupIndex) => (
                            <ul
                                key={groupIndex}
                                className={`flex shrink-0 items-center gap-10 pr-10 sm:gap-14 sm:pr-14 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-6 motion-reduce:pr-0 ${groupIndex === 1 ? 'motion-reduce:hidden' : ''}`}
                                aria-hidden={groupIndex === 1 ? true : undefined}
                            >
                                {otherServices.map((s) => (
                                    <li key={`${groupIndex}-${s.id}`} className="shrink-0">
                                        <Link
                                            href={`/${locale}/${s.slug[locale]}/${neighborhood.slug}`}
                                            className="whitespace-nowrap text-sm font-medium text-white/60 transition-colors hover:text-[#D0B078]"
                                            tabIndex={groupIndex === 1 ? -1 : undefined}
                                        >
                                            {t(s.name, locale)}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Quick answer (featured-snippet / AI answer) ─────────── */}
            <section className="px-6">
                <div className="mx-auto max-w-3xl rounded-2xl border border-[#D0B078]/20 bg-white/[0.02] p-6 sm:p-8">
                    <p className="mb-2 text-xs uppercase tracking-widest text-[#D0B078]">{es ? 'En resumen' : 'Quick answer'}</p>
                    <p className="text-lg leading-relaxed text-white/85">{content.quickAnswer}</p>
                </div>
            </section>

            {/* ── What it is + what it can and can't fix (only for services with a full guide) ── */}
            {guide && (
                <section className="mx-auto grid max-w-5xl gap-10 px-6 py-12 lg:grid-cols-[1.2fr_1fr]">
                    <div>
                        <h2 className="text-2xl font-semibold sm:text-3xl" style={{ fontFamily: 'var(--font-display)' }}>
                            {tg(guide.scienceTitle)}
                        </h2>
                        <div className="mt-5 max-w-prose space-y-4 text-white/80">
                            {guide.science.map((p, i) => <p key={i}>{tg(p)}</p>)}
                        </div>
                    </div>
                    <div className="space-y-6 self-start rounded-2xl border border-[#2C355E] bg-[#151B3A] p-6">
                        <div>
                            <h3 className="font-semibold text-[#D0B078]">{tg(guide.limits.canTitle)}</h3>
                            <ul className="mt-3 space-y-2.5 text-white/80">
                                {guide.limits.can.map((item, i) => (
                                    <li key={i} className="flex gap-3"><Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[#D0B078]" /><span>{tg(item)}</span></li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <h3 className="font-semibold">{tg(guide.limits.cannotTitle)}</h3>
                            <ul className="mt-3 space-y-2.5 text-white/70">
                                {guide.limits.cannot.map((item, i) => (
                                    <li key={i} className="flex gap-3"><X aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-white/50" /><span>{tg(item)}</span></li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>
            )}

            {/* ── Local intro copy ────────────────────────────────────── */}
            <section className="px-6 py-14 sm:py-20">
                <div className="mx-auto max-w-3xl space-y-5">
                    {content.intro.map((p, i) => (
                        <p key={i} className="text-base leading-relaxed text-white/70">{p}</p>
                    ))}
                </div>
            </section>

            {/* ── What's included ─────────────────────────────────────── */}
            <section className="border-y border-white/5 bg-white/[0.015] px-6 py-14 sm:py-24">
                <div className="mx-auto max-w-5xl">
                    <div className="mb-10 space-y-3 text-center">
                        <p className="text-xs uppercase tracking-widest text-[#D0B078]">{es ? 'Qué incluye' : 'What’s included'}</p>
                        <h2 className="text-3xl font-bold sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                            {es ? `Tu ${service.name.es}` : `Your ${service.name.en}`}
                        </h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {service.includes.map((item) => (
                            <div key={item.en} className="glass-card flex items-center gap-3 rounded-xl px-5 py-4">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D0B078]/15 text-xs text-[#D0B078]">✓</span>
                                <span className="text-sm text-white/85">{t(item, locale)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Why Lux ───────────────────────────────────────── */}
            <section className="px-6 py-14 sm:py-24">
                <div className="mx-auto max-w-5xl">
                    <div className="mb-10 space-y-3 text-center">
                        <p className="text-xs uppercase tracking-widest text-[#D0B078]">{es ? 'Por qué Lux' : 'Why Lux'}</p>
                        <h2 className="text-3xl font-bold sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                            {es ? 'Lavado de autos sin complicaciones' : 'Detailing without the hassle'}
                        </h2>
                    </div>
                    <div className="grid gap-6 md:grid-cols-3">
                        {[
                            { icon: service.id === 'ceramic-coating' ? '🏭' : '🚐', t: es ? (service.id === 'ceramic-coating' ? 'Trae tu auto' : 'Vamos a ti') : (service.id === 'ceramic-coating' ? 'Bring your car in' : 'We come to you'), d: es ? (service.id === 'ceramic-coating' ? 'Visítanos en nuestro taller en Doral.' : `A tu casa u oficina en ${neighborhood.name}.`) : (service.id === 'ceramic-coating' ? 'Visit our facility in Doral.' : `To your home or office in ${neighborhood.name}.`) },
                            { icon: '🛡️', t: es ? 'Detalladores con experiencia' : 'Experienced detailers', d: es ? 'Cada detallador tiene experiencia y trae su propio equipo, generador y agua. Lo revisamos antes de aprobarlo.' : 'Every detailer is experienced and brings their own equipment, generator and water. We review it before approving them.' },
                            { icon: '💳', t: es ? 'Precio transparente' : 'Transparent pricing', d: es ? 'Ves el precio antes de confirmar. Sin sorpresas.' : 'See your price before you confirm. No surprises.' },
                            { icon: '🗣️', t: es ? 'Bilingüe' : 'Bilingual', d: es ? 'Reserva y atención en español o inglés.' : 'Book and get service in English or Spanish.' },
                            { icon: '⭐', t: es ? '800+ detalles completados' : '800+ details completed', d: es ? 'En casas, oficinas y condominios de todo Miami-Dade.' : 'At homes, offices and condos all over Miami-Dade.' },
                            { icon: '📱', t: es ? 'Reserva en 60s' : 'Book in 60s', d: es ? 'En línea o por WhatsApp, cuando quieras.' : 'Online or by text, whenever you want.' },
                        ].map((v) => (
                            <div key={v.t} className="glass-card rounded-2xl p-6">
                                <div className="mb-3 text-2xl">{v.icon}</div>
                                <h3 className="mb-1.5 text-lg font-semibold" style={{ fontFamily: 'var(--font-display)' }}>{v.t}</h3>
                                <p className="text-sm leading-relaxed text-white/60">{v.d}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── ZIP check CTA ───────────────────────────────────────── */}
            <section className="border-y border-white/5 bg-white/[0.02] px-6 py-14 sm:py-20">
                <div className="mx-auto max-w-2xl space-y-6 text-center">
                    <h2 className="text-2xl font-bold sm:text-3xl" style={{ fontFamily: 'var(--font-display)' }}>
                        {es ? `¿Estás en ${neighborhood.name}?` : `Are you in ${neighborhood.name}?`}
                    </h2>
                    <p className="text-white/60">{es ? 'Verifica tu código postal y reserva en segundos.' : 'Check your ZIP and book in seconds.'}</p>
                    <div className="mx-auto max-w-lg"><ZipChecker dict={dict.zipChecker} lang={locale} /></div>
                </div>
            </section>

            {/* ── FAQ (GEO / answer-engine) ───────────────────────────── */}
            <section className="px-6 py-14 sm:py-24">
                <div className="mx-auto max-w-3xl">
                    <div className="mb-10 space-y-3 text-center">
                        <p className="text-xs uppercase tracking-widest text-[#D0B078]">{es ? 'Preguntas frecuentes' : 'FAQ'}</p>
                        <h2 className="text-3xl font-bold sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                            {es ? `${service.name.es} en ${neighborhood.name}` : `${service.name.en} in ${neighborhood.name}`}
                        </h2>
                    </div>
                    <div className="space-y-3">
                        {content.faqs.map((f) => (
                            <details key={f.q} className="group glass-card rounded-xl px-5 py-4">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-white/90">
                                    {f.q}
                                    <span className="text-[#D0B078] transition-transform group-open:rotate-45">+</span>
                                </summary>
                                <p className="mt-3 text-sm leading-relaxed text-white/65">{f.a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Internal-link mesh (topic cluster) ──────────────────── */}
            <section className="border-t border-white/5 px-6 py-14">
                <div className="mx-auto max-w-5xl grid gap-10 sm:grid-cols-2">
                    <div>
                        <p className="mb-4 text-xs uppercase tracking-widest text-[#D0B078]">{es ? 'Otros servicios en ' : 'Other services in '}{neighborhood.name}</p>
                        <ul className="space-y-2">
                            {otherServices.map((s) => (
                                <li key={s.id}>
                                    <Link href={`/${locale}/${s.slug[locale]}/${neighborhood.slug}`} className="text-sm text-white/70 underline-offset-4 hover:text-[#D0B078] hover:underline">
                                        {t(s.name, locale)} — {neighborhood.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <p className="mb-4 text-xs uppercase tracking-widest text-[#D0B078]">{es ? `${service.name.es} en otras zonas` : `${service.name.en} in nearby areas`}</p>
                        <ul className="space-y-2">
                            {nearby.map((n) => (
                                <li key={n.slug}>
                                    <Link href={`/${locale}/${service.slug[locale]}/${n.slug}`} className="text-sm text-white/70 underline-offset-4 hover:text-[#D0B078] hover:underline">
                                        {t(service.name, locale)} — {n.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* ── Areas we serve: every neighborhood, for this same service ── */}
            <section className="mx-auto max-w-5xl px-6 py-12">
                <h2 className="text-3xl font-bold sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                    {es ? 'Zonas donde trabajamos' : 'Areas we serve'}
                </h2>
                <p className="mt-3 max-w-xl text-white/70">
                    {es
                        ? 'Reserva este servicio en cualquier zona de Miami-Dade. Elige la tuya para ver los detalles de tu vecindario.'
                        : 'Book this service anywhere in Miami-Dade. Pick your area to see details for your neighborhood.'}
                </p>
                <ul className="mt-6 flex flex-wrap gap-2">
                    {NEIGHBORHOODS.map((n) => (
                        <li key={n.slug}>
                            <Link
                                href={`/${locale}/${service.slug[locale]}/${n.slug}`}
                                className={`inline-block rounded-full border px-4 py-2 text-sm transition-colors hover:border-[#D0B078]/60 hover:text-white ${n.slug === neighborhood.slug ? 'border-[#D0B078] text-[#D0B078]' : 'border-[#2C355E] text-white/85'}`}
                            >
                                {n.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>

            {/* ── Compare services ─────────────────────────────────────── */}
            <section className="mx-auto max-w-5xl px-6 py-12">
                <h2 className="text-3xl font-bold sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                    {es ? '¿Qué servicio es para ti?' : 'Which service fits you?'}
                </h2>
                <p className="mt-3 max-w-xl text-white/70">
                    {es ? 'Compara el tiempo y el precio de cada servicio.' : 'Compare the time and starting price of each service.'}
                </p>
                <div className="mt-6 overflow-x-auto rounded-2xl border border-[#2C355E]">
                    <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                        <caption className="sr-only">{es ? 'Comparación de servicios' : 'Service comparison'}</caption>
                        <thead className="bg-[#0f1430] text-white/70">
                            <tr>
                                <th scope="col" className="px-4 py-3 font-medium">{es ? 'Servicio' : 'Service'}</th>
                                <th scope="col" className="px-4 py-3 font-medium">{es ? 'Tiempo' : 'Time'}</th>
                                <th scope="col" className="px-4 py-3 font-medium">{es ? 'Desde' : 'From'}</th>
                                {showBestFor && <th scope="col" className="px-4 py-3 font-medium">{es ? 'Ideal para' : 'Best for'}</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {SERVICES.map((s) => {
                                const isCurrent = s.id === service.id;
                                const rowGuide = SERVICE_GUIDES[guideKeyFor(s.id)];
                                return (
                                    <tr key={s.id} className={`border-t border-[#2C355E] ${isCurrent ? 'bg-[#D0B078]/10' : ''}`}>
                                        <th scope="row" className="px-4 py-3 font-medium">
                                            {isCurrent ? (
                                                <span className="text-[#D0B078]">{t(s.name, locale)}<span className="sr-only">{es ? ' (página actual)' : ' (current page)'}</span></span>
                                            ) : (
                                                <Link href={`/${locale}/${s.slug[locale]}/${neighborhood.slug}`} className="rounded underline-offset-4 hover:underline">
                                                    {t(s.name, locale)}
                                                </Link>
                                            )}
                                        </th>
                                        <td className="px-4 py-3 text-white/80">{formatDuration(s.durationMin, locale)}</td>
                                        <td className="px-4 py-3 text-white/80">${s.priceFrom}</td>
                                        {showBestFor && <td className="px-4 py-3 text-white/70">{rowGuide ? rowGuide.bestFor[locale] : ''}</td>}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ── Final CTA ───────────────────────────────────────────── */}
            <section className="px-6 pb-20 pt-6">
                <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-[#D0B078]/20 bg-gradient-to-br from-[#1A2142] to-[#131835] px-8 py-14 text-center">
                    <h2 className="text-3xl font-bold sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                        {es ? `${service.name.es} en ${neighborhood.name}, hoy` : `${service.name.en} in ${neighborhood.name}, today`}
                    </h2>
                    <p className="mx-auto mt-3 max-w-md text-white/60">
                        {service.id === 'ceramic-coating'
                            ? (es ? `Desde ${content.priceLabel.replace('Desde ', '')} · en nuestro taller en Doral.` : `${content.priceLabel} · at our Doral facility.`)
                            : (es ? `Desde ${content.priceLabel.replace('Desde ', '')} · vamos a tu ubicación.` : `${content.priceLabel} · we come to your location.`)}
                    </p>
                    <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                        <Link href={bookHref} className="rounded-full bg-[#D0B078] px-8 py-3 text-sm font-semibold text-[#131835] shadow-[0_0_24px_rgba(208,176,120,0.25)] transition-transform hover:scale-[1.03]">
                            {es ? 'Reservar ahora' : 'Book now'}
                        </Link>
                        {waHref && (
                            <a href={waHref} className="rounded-full border border-white/15 px-8 py-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/5">
                                WhatsApp
                            </a>
                        )}
                    </div>
                </div>
            </section>

            {/* ── Footer ──────────────────────────────────────────────── */}
            <footer className="border-t border-white/5 px-6 py-10">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-white/40 sm:flex-row">
                    <span>© {new Date().getFullYear()} Lux Auto Detail Services · {es ? 'Lavado de autos a domicilio en Miami-Dade' : 'Mobile detailing in Miami-Dade'}</span>
                    <div className="flex gap-4">
                        <Link href={`/${locale}`} className="hover:text-white">{es ? 'Inicio' : 'Home'}</Link>
                        <Link href={`/${locale}/contractors`} className="hover:text-white">{es ? 'Detalladores' : 'For detailers'}</Link>
                        <Link href={`/${locale}/privacy`} className="hover:text-white">{es ? 'Privacidad' : 'Privacy'}</Link>
                    </div>
                </div>
            </footer>
            <FloatingWhatsApp href={waHref} label={es ? 'Escríbenos por WhatsApp' : 'Message us on WhatsApp'} />
        </main>
    );
}
