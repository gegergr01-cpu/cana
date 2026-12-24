'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { buttonClasses } from '@/components/button';
import { Badge, Card, Container } from '@/components/card';
import { PropertyCard } from '@/components/property-card';
import { cn } from '@/lib/utils';
import type { PropertyCard as PropertyCardData } from '@/types';

const MIN_ITEMS_FOR_TAB = 4;

export function PropertyShowcaseTabs({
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
    postHref,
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
    postHref: string;
    className?: string;
}) {
    const [activeType, setActiveType] = useState<string>('all');
    const scrollerRef = useRef<HTMLDivElement>(null);

    const eligibleTabs = useMemo(() => {
        const counts = new Map<string, number>();
        for (const item of items) {
            const label = item.type?.trim();
            if (!label) continue;
            counts.set(label, (counts.get(label) ?? 0) + 1);
        }
        return Array.from(counts.entries())
            .filter(([, count]) => count >= MIN_ITEMS_FOR_TAB)
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .map(([label, count]) => ({ label, count }));
    }, [items]);

    const filteredItems = useMemo(() => {
        if (activeType === 'all') {
            return items;
        }
        return items.filter((item) => item.type === activeType);
    }, [items, activeType]);

    function scrollByCards(direction: 'prev' | 'next') {
        const el = scrollerRef.current;
        if (!el) return;
        const amount = Math.max(320, el.clientWidth * 0.8);
        el.scrollBy({
            left: direction === 'next' ? amount : -amount,
            behavior: 'smooth',
        });
    }

    return (
        <section id={id} className={className} aria-labelledby={`${id}-heading`}>
            <Container className="py-12">
                {/* En-tête de section */}
                <div className="max-w-3xl">
                    <Badge tone={badgeTone}>{badge}</Badge>
                    <h2
                        id={`${id}-heading`}
                        className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100"
                    >
                        {title}
                    </h2>
                    <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                        {description}
                    </p>
                </div>

                {/* Barre d'onglets (uniquement les catégories >= 4 biens) + Tout voir + Flèches */}
                {items.length > 0 && (
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                        <div
                            className="flex flex-wrap items-center gap-2"
                            role="tablist"
                            aria-label={`Filtrer ${title} par type de bien`}
                        >
                            {eligibleTabs.length > 0 && (
                                <>
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={activeType === 'all'}
                                        onClick={() => setActiveType('all')}
                                        className={cn(
                                            'rounded-full px-4 py-2 text-xs font-semibold transition',
                                            activeType === 'all'
                                                ? 'bg-secondary-900 text-white shadow-xs dark:bg-primary-600'
                                                : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800',
                                        )}
                                    >
                                        Tous ({items.length})
                                    </button>
                                    {eligibleTabs.map((tab) => {
                                        const isActive = activeType === tab.label;
                                        return (
                                            <button
                                                key={tab.label}
                                                type="button"
                                                role="tab"
                                                aria-selected={isActive}
                                                onClick={() =>
                                                    setActiveType(tab.label)
                                                }
                                                className={cn(
                                                    'rounded-full px-4 py-2 text-xs font-semibold transition',
                                                    isActive
                                                        ? 'bg-secondary-900 text-white shadow-xs dark:bg-primary-600'
                                                        : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800',
                                                )}
                                            >
                                                {tab.label} ({tab.count})
                                            </button>
                                        );
                                    })}
                                </>
                            )}
                        </div>

                        <div className="ml-auto flex items-center gap-3">
                            <Link
                                href={viewAllHref}
                                className="text-sm font-semibold text-primary-600 transition hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
                            >
                                {viewAllLabel} →
                            </Link>
                            {filteredItems.length > 4 && (
                                <div className="hidden items-center gap-1.5 sm:flex">
                                    <button
                                        type="button"
                                        onClick={() => scrollByCards('prev')}
                                        aria-label="Défiler vers la gauche"
                                        className="flex size-8 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-2xs transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                                    >
                                        ‹
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => scrollByCards('next')}
                                        aria-label="Défiler vers la droite"
                                        className="flex size-8 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-2xs transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                                    >
                                        ›
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Carrousel horizontal des cartes */}
                {filteredItems.length > 0 ? (
                    <div className="relative mt-6">
                        <div
                            ref={scrollerRef}
                            className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                            {filteredItems.map((property) => (
                                <div
                                    key={property.id}
                                    className="w-[85%] shrink-0 snap-start sm:w-[46%] lg:w-[23.5%]"
                                >
                                    <PropertyCard property={property} />
                                </div>
                            ))}
                        </div>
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
                                href={postHref}
                                className={buttonClasses({ size: 'sm' })}
                            >
                                Déposer une annonce
                            </Link>
                        </div>
                    </Card>
                )}
            </Container>
        </section>
    );
}
