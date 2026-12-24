import { cn } from '@/lib/utils';

/**
 * Logo CanaLoc (sans l'ancien logo).
 */
export function AppLogo({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-2 font-black tracking-tight text-xl text-primary-600 dark:text-primary-400',
                className,
            )}
        >
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary-600 text-sm font-black text-white shadow-xs">
                C
            </span>
            <span>CanaLoc</span>
        </span>
    );
}
