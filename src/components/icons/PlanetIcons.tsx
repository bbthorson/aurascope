import { cn } from "@/lib/utils";

export interface PlanetIconProps extends React.SVGProps<SVGSVGElement> {}

export const Mars = ({ className, ...props }: PlanetIconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("text-mars", className)} {...props}>
    <circle cx="12" cy="12" r="9" />
    <line x1="17" y1="7" x2="22" y2="2" />
    <polyline points="17 2 22 2 22 7" />
  </svg>
);

export const Venus = ({ className, ...props }: PlanetIconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("text-venus", className)} {...props}>
    <circle cx="12" cy="7" r="5" />
    <line x1="12" y1="12" x2="12" y2="22" />
    <line x1="7" y1="18" x2="17" y2="18" />
  </svg>
);

export const Mercury = ({ className, ...props }: PlanetIconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("text-mercury", className)} {...props}>
    <circle cx="12" cy="12" r="4" />
    <line x1="12" y1="16" x2="12" y2="22" />
    <line x1="9" y1="19" x2="15" y2="19" />
    <path d="M10 2a2 2 0 0 1 4 0" />
    <path d="M8 5a4 4 0 0 1 8 0" />
  </svg>
);

export const Moon = ({ className, ...props }: PlanetIconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("text-moon", className)} {...props}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

export const Saturn = ({ className, ...props }: PlanetIconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("text-saturn", className)} {...props}>
    <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" />
    <path d="M19.65 15.35A8.91 8.91 0 0 0 22 12c0-4.97-4.03-9-9-9s-9 4.03-9 9a8.91 8.91 0 0 0 2.35 6.35" />
    <line x1="12" y1="12" x2="12" y2="22" />
    <line x1="9" y1="19" x2="15" y2="19" />
  </svg>
);

export const Bookmark = ({ className, ...props }: PlanetIconProps) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn(className)} {...props}>
        <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
    </svg>
);
