'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { buttonClasses } from '@/components/button';
import { cn } from '@/lib/utils';

export function PostListingButton({ isAuthenticated }: { isAuthenticated: boolean }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const locationHref = isAuthenticated
        ? '/hote/logements/nouveau?type=long_term'
        : '/register?role=host&type=long_term';
    const saleHref = isAuthenticated
        ? '/hote/logements/nouveau?type=sale'
        : '/register?role=host&type=sale';

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="menu"
                className={buttonClasses({
                    size: 'sm',
                    className: 'gap-1.5 whitespace-nowrap',
                })}
            >
                <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="size-4 shrink-0"
                    aria-hidden="true"
                >
                    <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
                </svg>
                <span>Déposer une annonce</span>
            </button>

            {open && (
                <div
                    role="menu"
                    className={cn(
                        'absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 z-50',
                    )}
                >
                    <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Choisir le type d’annonce
                    </p>
                    <Link
                        href={locationHref}
                        role="menuitem"
                        onClick={() => setOpen(false)}
                        className="flex flex-col rounded-xl px-3 py-2.5 text-left transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            Location classique
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                            Maison, Appartement, Condo, Chalet
                        </span>
                    </Link>
                    <Link
                        href={saleHref}
                        role="menuitem"
                        onClick={() => setOpen(false)}
                        className="flex flex-col rounded-xl px-3 py-2.5 text-left transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            Vente
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                            Mettre un bien immobilier en vente
                        </span>
                    </Link>
                </div>
            )}
        </div>
    );
}
