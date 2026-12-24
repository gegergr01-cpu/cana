import { cn } from '@/lib/utils';

/**
 * Logo CanaLoc.
 */
export function AppLogo({ className }: { className?: string }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src="/images/logos/logo-canaloc.png"
            alt="CanaLoc"
            className={cn('h-9 w-auto object-contain', className)}
        />
    );
}
