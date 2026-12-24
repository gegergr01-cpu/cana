'use client';

import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useId, useState } from 'react';
import { Button } from '@/components/button';
import { Input, Label } from '@/components/form';
import { cn } from '@/lib/utils';
import type { RentalDuration, SearchFilters } from '@/types';

type SearchValues = Partial<
    Pick<
        SearchFilters,
        'destination' | 'rental_duration' | 'price_max' | 'types'
    >
>;

export function buildQueryString(query: Record<string, unknown>): string {
    const sp = new URLSearchParams();
    for (const [key, value] of Object.entries(cleanQuery(query))) {
        if (Array.isArray(value)) {
            const arrayKey = key.endsWith('[]') ? key : `${key}[]`;
            for (const item of value) {
                sp.append(arrayKey, item);
            }
        } else {
            sp.set(key, String(value));
        }
    }
    return sp.toString();
}

export function cleanQuery(
    query: Record<string, unknown>,
): Record<string, string | number | string[]> {
    const cleaned: Record<string, string | number | string[]> = {};

    for (const [key, value] of Object.entries(query)) {
        if (
            value === undefined ||
            value === null ||
            value === '' ||
            value === false ||
            (Array.isArray(value) && value.length === 0) ||
            (key === 'sort' && value === 'newest')
        ) {
            continue;
        }

        cleaned[key] =
            value === true ? '1' : (value as string | number | string[]);
    }

    return cleaned;
}

const PROPERTY_TYPE_OPTIONS = [
    { value: '', label: 'Tous les biens' },
    { value: 'maison', label: 'Maison' },
    { value: 'appartement', label: 'Appartement' },
    { value: 'condo', label: 'Condo' },
    { value: 'chalet', label: 'Chalet' },
];

export function SearchBar({
    initial,
    keep,
    destinations = [],
    variant = 'default',
    className,
    onSearch,
}: {
    initial?: SearchValues;
    keep?: Record<string, unknown>;
    destinations?: string[];
    variant?: 'default' | 'pill';
    className?: string;
    onSearch?: () => void;
}) {
    const router = useRouter();
    const id = useId();

    const [rentalDuration, setRentalDuration] = useState<RentalDuration | ''>(
        initial?.rental_duration ?? '',
    );
    const [destination, setDestination] = useState(initial?.destination ?? '');
    const [propertyType, setPropertyType] = useState(
        initial?.types?.[0] ?? '',
    );
    const [priceMax, setPriceMax] = useState(
        initial?.price_max ? String(initial.price_max) : '',
    );
    const [showSuggestions, setShowSuggestions] = useState(false);

    const filteredDestinations = destinations
        .filter((city) =>
            destination.trim() === ''
                ? true
                : city.toLowerCase().includes(destination.trim().toLowerCase()),
        )
        .slice(0, 6);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setShowSuggestions(false);

        const qs = buildQueryString({
            ...keep,
            rental_duration: rentalDuration || undefined,
            destination: destination.trim() || undefined,
            types: propertyType ? [propertyType] : undefined,
            price_max: priceMax ? Number(priceMax) : undefined,
        });

        onSearch?.();
        router.push(qs ? `/logements?${qs}` : '/logements');
    }

    const isPill = variant === 'pill';

    return (
        <form
            onSubmit={handleSubmit}
            className={cn(
                isPill
                    ? 'rounded-3xl border border-zinc-200 bg-white p-2 shadow-xl dark:border-zinc-800 dark:bg-zinc-900'
                    : 'rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900',
                className,
            )}
            role="search"
            aria-label="Rechercher un bien immobilier"
        >
            {/* Onglets Transaction (Location classique / Vente) */}
            <div className="mb-3 flex flex-wrap items-center gap-1.5 px-1">
                {[
                    { value: '' as const, label: 'Tout' },
                    { value: 'long_term' as const, label: 'Location classique' },
                    { value: 'sale' as const, label: 'Vente' },
                ].map((tab) => {
                    const active = rentalDuration === tab.value;
                    return (
                        <button
                            key={tab.label}
                            type="button"
                            onClick={() => setRentalDuration(tab.value)}
                            className={cn(
                                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                                active
                                    ? 'bg-primary-600 text-white shadow-xs'
                                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700',
                            )}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
                {/* Ville / Destination */}
                <div className="relative">
                    <Label htmlFor={`${id}-destination`} className="sr-only">
                        Ville ou région
                    </Label>
                    <Input
                        id={`${id}-destination`}
                        type="search"
                        value={destination}
                        onChange={(e) => {
                            setDestination(e.target.value);
                            setShowSuggestions(true);
                        }}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() =>
                            setTimeout(() => setShowSuggestions(false), 150)
                        }
                        placeholder="Ville ou arrondissement (ex. Montréal, Rosemont...)"
                        autoComplete="off"
                    />
                    {showSuggestions && filteredDestinations.length > 0 && (
                        <ul
                            role="listbox"
                            className="absolute top-full right-0 left-0 z-30 mt-1 max-h-52 overflow-auto rounded-xl border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
                        >
                            {filteredDestinations.map((city) => (
                                <li key={city}>
                                    <button
                                        type="button"
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            setDestination(city);
                                            setShowSuggestions(false);
                                        }}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                                    >
                                        <span>{city}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Type de bien */}
                <div>
                    <Label htmlFor={`${id}-type`} className="sr-only">
                        Type de bien
                    </Label>
                    <select
                        id={`${id}-type`}
                        value={propertyType}
                        onChange={(e) => setPropertyType(e.target.value)}
                        className="h-10 w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-primary-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                        {PROPERTY_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value || 'all'} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Budget max */}
                <div>
                    <Label htmlFor={`${id}-price-max`} className="sr-only">
                        Budget maximum (€)
                    </Label>
                    <Input
                        id={`${id}-price-max`}
                        type="number"
                        min={0}
                        value={priceMax}
                        onChange={(e) => setPriceMax(e.target.value)}
                        placeholder={
                            rentalDuration === 'sale'
                                ? 'Budget max (€)'
                                : rentalDuration === 'long_term'
                                  ? 'Loyer max (€/mois)'
                                  : 'Budget max (€)'
                        }
                    />
                </div>

                {/* Bouton Rechercher */}
                <Button type="submit" className="h-10 w-full lg:w-auto">
                    Rechercher
                </Button>
            </div>
        </form>
    );
}
