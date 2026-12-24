import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClasses } from '@/components/button';
import { Badge, Card, Container } from '@/components/card';
import { HeroSlider } from '@/components/hero-slider';
import { PropertyCard } from '@/components/property-card';
import { getCachedHomepageData } from '@/lib/cache';
import { plural } from '@/lib/format';
import type { PropertyCard as PropertyCardData } from '@/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Location classique & Vente immobilière | CanaLoc',
    description:
        'CanaLoc : annonces immobilières en location classique et à la vente — Maisons, Appartements, Condos et Chalets.',
};

const travelerSteps = [
    {
        title: 'Trouvez le bien idéal',
        description:
            'Filtrez par ville, transaction (Location classique ou Vente), type de bien (Maison, Appartement, Condo, Chalet) et budget.',
    },
    {
        title: 'Transparence financière totale',
        description:
            'Loyer mensuel, charges et caution pour la location, ou prix de vente net pour l’achat, sans frais cachés.',
    },
    {
        title: 'Visites & échanges directs',
        description:
            'Planifiez vos visites en ligne et échangez directement avec les propriétaires vérifiés.',
    },
];

const hostSteps = [
    {
        title: 'Déposez votre annonce facilement',
        description:
            'Choisissez Location classique ou Vente, renseignez les caractéristiques du bien et ajoutez vos photos.',
    },
    {
        title: 'Maîtrisez vos conditions',
        description:
            'Fixez librement votre loyer, vos charges, votre caution ou votre prix de vente selon votre projet.',
    },
    {
        title: 'Suivi centralisé',
        description:
            'Gérez vos annonces, demandes de visites et messages depuis un seul espace propriétaire.',
    },
];

const trustPillars = [
    {
        badge: 'Location & Vente',
        tone: 'primary' as const,
        title: 'Location classique et vente réunies',
        description:
            'Consultez des annonces qualifiées de maisons, appartements, condos et chalets à louer au mois ou à acheter.',
    },
    {
        badge: 'Annonces vérifiées',
        tone: 'secondary' as const,
        title: 'Qualité et clarté des informations',
        description:
            'Superficie, pièces, diagnostics énergétiques (DPE/GES) et conditions financières clairement affichés.',
    },
    {
        badge: 'Propriétaires',
        tone: 'primary' as const,
        title: 'Pensé pour louer ou vendre vite',
        description:
            'Publication guidée étape par étape, gestion des visites et messagerie intégrée.',
    },
];

function StepList({
    heading,
    accent,
    steps,
}: {
    heading: string;
    accent: 'primary' | 'secondary';
    steps: { title: string; description: string }[];
}) {
    const circleClass =
        accent === 'secondary'
            ? 'bg-secondary-50 text-secondary-800 dark:bg-secondary-950 dark:text-secondary-200'
            : 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300';

    return (
        <Card className="p-6 sm:p-8">
            <h2 className="text-xl font-semibold">{heading}</h2>
            <ol className="mt-6 flex flex-col gap-5">
                {steps.map((step, index) => (
                    <li key={step.title} className="flex gap-4">
                        <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${circleClass}`}
                        >
                            {index + 1}
                        </span>
                        <div>
                            <h3 className="font-medium">{step.title}</h3>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                {step.description}
                            </p>
                        </div>
                    </li>
                ))}
            </ol>
        </Card>
    );
}

function ShowcaseSection({
    id,
    badge,
    badgeTone,
    title,
    description,
    viewAllHref,
    viewAllLabel,
    items,
    emptyTitle,
    emptyDescription,
    className = '',
}: {
    id: string;
    badge: string;
    badgeTone: 'primary' | 'secondary';
    title: string;
    description: string;
    viewAllHref: string;
    viewAllLabel: string;
    items: PropertyCardData[];
    emptyTitle: string;
    emptyDescription: string;
    className?: string;
}) {
    return (
        <section id={id} className={className} aria-labelledby={`${id}-heading`}>
            <Container className="py-12">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="max-w-2xl">
                        <Badge tone={badgeTone}>{badge}</Badge>
                        <h2
                            id={`${id}-heading`}
                            className="mt-2 text-2xl font-semibold sm:text-3xl"
                        >
                            {title}
                        </h2>
                        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                            {description}
                        </p>
                    </div>
                    <Link
                        href={viewAllHref}
                        className={buttonClasses({
                            variant: 'outline',
                            size: 'sm',
                        })}
                    >
                        {viewAllLabel}
                    </Link>
                </div>

                {items.length > 0 ? (
                    <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                        {items.map((property) => (
                            <PropertyCard
                                key={property.id}
                                property={property}
                            />
                        ))}
                    </div>
                ) : (
                    <Card className="mt-8 flex flex-col items-start justify-between gap-6 border-dashed p-6 sm:flex-row sm:items-center sm:p-8">
                        <div className="max-w-xl">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                                {emptyTitle}
                            </p>
                            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                {emptyDescription}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <Link
                                href={viewAllHref}
                                className={buttonClasses({
                                    variant: 'outline',
                                    size: 'sm',
                                })}
                            >
                                Explorer le catalogue
                            </Link>
                            <Link
                                href="/hote/logements/nouveau"
                                className={buttonClasses({ size: 'sm' })}
                            >
                                Proposer un bien
                            </Link>
                        </div>
                    </Card>
                )}
            </Container>
        </section>
    );
}

export default async function HomePage() {
    const {
        destinations,
        featuredCities,
        saleProperties,
        longTermProperties,
        chalets,
        latestProperties,
    } = await getCachedHomepageData();

    return (
        <>
            <HeroSlider destinations={destinations} />

            {featuredCities.length > 0 && (
                <section
                    className="border-b border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-900/40"
                    aria-labelledby="destinations-heading"
                >
                    <Container className="py-12">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <Badge tone="primary">Destinations</Badge>
                                <h2
                                    id="destinations-heading"
                                    className="mt-2 text-2xl font-semibold sm:text-3xl"
                                >
                                    Destinations incontournables
                                </h2>
                                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                    Explorez nos villes actives en location
                                    classique comme à la vente.
                                </p>
                            </div>
                            <Link
                                href="/logements"
                                className={buttonClasses({
                                    variant: 'outline',
                                    size: 'sm',
                                })}
                            >
                                Voir tout le catalogue
                            </Link>
                        </div>
                        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {featuredCities.map((city) => (
                                <li key={city.name}>
                                    <Link
                                        href={`/logements?destination=${encodeURIComponent(city.name)}`}
                                        className="group flex flex-col justify-between gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-4 shadow-xs transition hover:border-primary-400 hover:bg-primary-50/40 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-primary-700 dark:hover:bg-primary-950/40"
                                    >
                                        <div>
                                            <span className="font-semibold text-zinc-900 group-hover:text-primary-600 dark:text-zinc-100 dark:group-hover:text-primary-400">
                                                {city.name}
                                            </span>
                                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                {city.country}
                                            </p>
                                        </div>
                                        <span className="text-xs font-medium text-secondary-700 dark:text-secondary-300">
                                            {city.listings > 0
                                                ? plural(
                                                      city.listings,
                                                      'logement',
                                                  )
                                                : 'Découvrir les annonces'}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Container>
                </section>
            )}

            <ShowcaseSection
                id="longue-duree"
                badge="Location classique"
                badgeTone="secondary"
                title="Biens en location classique"
                description="Maisons, appartements, condos et chalets à louer au mois. Loyer mensuel net, charges détaillées, caution transparente et prise de rendez-vous pour visite."
                viewAllHref="/logements?rental_duration=long_term"
                viewAllLabel="Toutes les locations classiques"
                items={longTermProperties}
                emptyTitle="Louez à l’année avec bail d’habitation et visites simplifiées"
                emptyDescription="Propriétaires : proposez vos biens en location classique au mois avec gestion des créneaux de visite."
            />

            <ShowcaseSection
                id="ventes"
                badge="Vente immobilière"
                badgeTone="primary"
                title="Biens immobiliers à vendre"
                description="Maisons familiales, appartements, condos et chalets disponibles à l’achat. Consultez les caractéristiques complètes et organisez votre visite."
                viewAllHref="/logements?rental_duration=sale"
                viewAllLabel="Tous les biens à vendre"
                items={saleProperties}
                emptyTitle="Biens à vendre bientôt disponibles"
                emptyDescription="Vous vendez une maison, un appartement, un condo ou un chalet ? Déposez votre annonce de vente sur CanaLoc."
                className="border-y border-zinc-200 bg-secondary-50/35 dark:border-zinc-800 dark:bg-secondary-950/25"
            />

            <ShowcaseSection
                id="chalets"
                badge="Chalets"
                badgeTone="secondary"
                title="Chalets à louer ou à vendre"
                description="Des chalets de caractère à la montagne ou au vert, disponibles en location classique ou à l’achat."
                viewAllHref="/logements?types[]=chalet"
                viewAllLabel="Tous les chalets"
                items={chalets}
                emptyTitle="Des chalets recherchés toute l’année"
                emptyDescription="Vous possédez un chalet ? Publiez-le sur CanaLoc en location classique ou à la vente."
            />

            {latestProperties.length > 0 && (
                <Container className="border-t border-zinc-200 py-12 dark:border-zinc-800">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <Badge tone="primary">À découvrir</Badge>
                            <h2 className="mt-2 text-2xl font-semibold">
                                Nouveaux logements
                            </h2>
                        </div>
                        <Link
                            href="/logements"
                            className={buttonClasses({
                                variant: 'ghost',
                                size: 'sm',
                            })}
                        >
                            Tout voir
                        </Link>
                    </div>
                    <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                        {latestProperties.map((property) => (
                            <PropertyCard
                                key={property.id}
                                property={property}
                            />
                        ))}
                    </div>
                </Container>
            )}

            <section className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
                <Container className="py-16">
                    <div className="max-w-2xl">
                        <Badge tone="primary">Plateforme tout-en-un</Badge>
                        <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
                            Une expérience maîtrisée du premier clic à la remise
                            des clés
                        </h2>
                    </div>
                    <div className="mt-8 grid gap-6 md:grid-cols-3">
                        {trustPillars.map((pillar) => (
                            <Card key={pillar.title} className="p-6">
                                <Badge tone={pillar.tone}>{pillar.badge}</Badge>
                                <h3 className="mt-3 text-lg font-semibold">
                                    {pillar.title}
                                </h3>
                                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                    {pillar.description}
                                </p>
                            </Card>
                        ))}
                    </div>

                    <div className="mt-10 grid gap-6 md:grid-cols-2">
                        <StepList
                            heading="Pour les locataires & acheteurs"
                            accent="primary"
                            steps={travelerSteps}
                        />
                        <StepList
                            heading="Pour les propriétaires & vendeurs"
                            accent="secondary"
                            steps={hostSteps}
                        />
                    </div>
                </Container>
            </section>

            <Container className="py-14">
                <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-linear-to-r from-secondary-800 via-secondary-900 to-secondary-950 p-8 text-white sm:flex-row sm:items-center sm:p-10">
                    <div className="max-w-xl">
                        <p className="text-xs font-semibold tracking-wider text-primary-300 uppercase">
                            Propriétaires & Vendeurs
                        </p>
                        <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
                            Prêt à publier votre maison, appartement, condo ou
                            chalet ?
                        </h2>
                        <p className="mt-2 text-sm text-secondary-100">
                            Déposez votre annonce en quelques minutes selon
                            votre projet : location classique ou vente
                            immobilière.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href="/hote/logements/nouveau"
                            className={buttonClasses({ size: 'lg' })}
                        >
                            Déposer une annonce
                        </Link>
                        <Link
                            href="/logements"
                            className={buttonClasses({
                                variant: 'outline',
                                size: 'lg',
                                className:
                                    'border-white/30 bg-white/10 text-white hover:bg-white/20',
                            })}
                        >
                            Voir les biens
                        </Link>
                    </div>
                </div>
            </Container>
        </>
    );
}

