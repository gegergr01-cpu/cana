'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

type RatingLetter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

const RATINGS: RatingLetter[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

const DPE_COLORS: Record<RatingLetter, { bg: string; widthPct: number; posPct: number }> = {
    A: { bg: '#319834', widthPct: 36, posPct: 7 },
    B: { bg: '#33a357', widthPct: 44, posPct: 21 },
    C: { bg: '#6ec06b', widthPct: 52, posPct: 35 },
    D: { bg: '#f2e635', widthPct: 60, posPct: 50 },
    E: { bg: '#f0b637', widthPct: 68, posPct: 64 },
    F: { bg: '#eb8235', widthPct: 76, posPct: 79 },
    G: { bg: '#d7221f', widthPct: 84, posPct: 93 },
};

const GES_COLORS: Record<RatingLetter, { bg: string; widthPct: number }> = {
    A: { bg: '#a4d5f5', widthPct: 36 },
    B: { bg: '#8bb8db', widthPct: 44 },
    C: { bg: '#7397bc', widthPct: 52 },
    D: { bg: '#5a7396', widthPct: 60 },
    E: { bg: '#485478', widthPct: 68 },
    F: { bg: '#313456', widthPct: 76 },
    G: { bg: '#1e1b33', widthPct: 84 },
};

function normalizeRating(raw: string | null | undefined): RatingLetter | null {
    if (!raw) return null;
    const upper = raw.trim().toUpperCase();
    return RATINGS.includes(upper as RatingLetter) ? (upper as RatingLetter) : null;
}

export function PropertyDpeSection({
    dpeRating,
    dpeEnergyValue,
    gesRating,
    gesValue,
    dpeAnnualCost,
}: {
    dpeRating?: string | null;
    dpeEnergyValue?: number | null;
    gesRating?: string | null;
    gesValue?: number | null;
    dpeAnnualCost?: number | null;
}) {
    const dpe = normalizeRating(dpeRating);
    const ges = normalizeRating(gesRating);
    const hasAnyData = Boolean(
        dpe || ges || dpeEnergyValue != null || gesValue != null || dpeAnnualCost != null,
    );
    const [showDetail, setShowDetail] = useState(hasAnyData);

    const markerPos = dpe ? DPE_COLORS[dpe].posPct : null;
    const markerColor = dpe ? DPE_COLORS[dpe].bg : null;

    return (
        <section className="space-y-4">
            <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                    Diagnostic de performance énergétique (DPE)
                </h2>
                {dpeAnnualCost != null && dpeAnnualCost > 0 ? (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Montant estimé des dépenses annuelles d&apos;énergie pour un usage standard :{' '}
                        <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {new Intl.NumberFormat('fr-FR').format(dpeAnnualCost)} € par an
                        </strong>{' '}
                        (abonnements compris). Prix moyen des énergies indexé sur les années 2021, 2022, 2023.
                    </p>
                ) : !hasAnyData ? (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        Diagnostic de performance énergétique en cours de réalisation ou non communiqué par le propriétaire.
                    </p>
                ) : null}
            </div>

            {/* Barre dégradée avec pastille DPE */}
            <div className="relative py-5">
                <div
                    className={cn(
                        'h-3 w-full rounded-full',
                        !dpe && 'opacity-45',
                    )}
                    style={{
                        background:
                            'linear-gradient(90deg, #009c4a 0%, #52b848 25%, #f5d800 50%, #f38b00 75%, #e31e24 100%)',
                    }}
                />
                {dpe && markerPos !== null && markerColor ? (
                    <div
                        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-full border-4 border-white text-lg font-extrabold text-white shadow-md dark:border-zinc-900"
                        style={{
                            left: `${markerPos}%`,
                            backgroundColor: markerColor,
                        }}
                        aria-label={`Classe énergie ${dpe}`}
                    >
                        {dpe}
                    </div>
                ) : (
                    <div
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-600 shadow-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                        DPE non renseigné
                    </div>
                )}
            </div>

            {/* Bouton déplier / replier le détail */}
            <button
                type="button"
                onClick={() => setShowDetail((prev) => !prev)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-900 underline decoration-zinc-400 underline-offset-4 transition hover:text-primary-600 dark:text-zinc-100 dark:hover:text-primary-400"
            >
                <span>Voir le détail de performance énergétique</span>
                <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className={cn(
                        'size-4 transition-transform duration-200',
                        showDetail ? 'rotate-180' : '',
                    )}
                    aria-hidden="true"
                >
                    <path
                        fillRule="evenodd"
                        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                        clipRule="evenodd"
                    />
                </svg>
            </button>

            {/* Détail CEP + EGES */}
            {showDetail && (
                <div className="grid gap-8 pt-2 sm:grid-cols-2">
                    {/* Consommation d'énergie primaire (CEP) */}
                    <div>
                        <h3 className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                            Consommation d&apos;énergie primaire (CEP)
                        </h3>
                        <div className="space-y-1.5">
                            {RATINGS.map((letter) => {
                                const isActive = dpe === letter;
                                const cfg = DPE_COLORS[letter];
                                return (
                                    <div key={letter} className="flex items-center gap-2">
                                        <div
                                            className={cn(
                                                'relative flex h-7 items-center rounded-l-md px-2.5 text-xs font-extrabold text-white transition',
                                                isActive && 'ring-2 ring-zinc-900/20 dark:ring-white/30',
                                            )}
                                            style={{
                                                width: `${cfg.widthPct}%`,
                                                backgroundColor: cfg.bg,
                                                clipPath:
                                                    'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)',
                                            }}
                                        >
                                            <span>{letter}</span>
                                        </div>

                                        {isActive && dpeEnergyValue != null && (
                                            <div className="flex flex-1 items-center gap-1.5 min-w-0">
                                                <span className="h-px flex-1 bg-zinc-400 dark:bg-zinc-600" />
                                                <span
                                                    className="inline-flex shrink-0 items-center bg-slate-800 py-1 pr-2.5 pl-4 text-[11px] font-bold text-white shadow-xs dark:bg-slate-700"
                                                    style={{
                                                        clipPath:
                                                            'polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 50%)',
                                                    }}
                                                >
                                                    {dpeEnergyValue} kWhEP/m².an
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Indice d'émission de gaz à effet de serre (EGES) */}
                    <div>
                        <h3 className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                            Indice d&apos;émission de gaz à effet de serre (EGES)
                        </h3>
                        <div className="space-y-1.5">
                            {RATINGS.map((letter) => {
                                const isActive = ges === letter;
                                const cfg = GES_COLORS[letter];
                                return (
                                    <div key={letter} className="flex items-center gap-2">
                                        <div
                                            className={cn(
                                                'relative flex h-7 items-center rounded-l-md px-2.5 text-xs font-extrabold text-white transition',
                                                isActive && 'ring-2 ring-zinc-900/20 dark:ring-white/30',
                                            )}
                                            style={{
                                                width: `${cfg.widthPct}%`,
                                                backgroundColor: cfg.bg,
                                                clipPath:
                                                    'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)',
                                            }}
                                        >
                                            <span>{letter}</span>
                                        </div>

                                        {isActive && gesValue != null && (
                                            <div className="flex flex-1 items-center gap-1.5 min-w-0">
                                                <span className="h-px flex-1 bg-zinc-400 dark:bg-zinc-600" />
                                                <span
                                                    className="inline-flex shrink-0 items-center bg-slate-800 py-1 pr-2.5 pl-4 text-[11px] font-bold text-white shadow-xs dark:bg-slate-700"
                                                    style={{
                                                        clipPath:
                                                            'polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 50%)',
                                                    }}
                                                >
                                                    {gesValue} kg eqCO2/m².an
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
