import type { FC } from 'react';
import { Mars, Venus, Mercury, Moon, Saturn, PlanetIconProps } from '@/components/icons/PlanetIcons';

export type PlanetDetail = {
    icon: FC<PlanetIconProps>;
    color: string;
    style: string;
    explanation: string;
};

export const PLANET_DETAILS: {
    [key: string]: PlanetDetail;
} = {
    Mars: {
        icon: Mars,
        color: 'red-500',
        style: 'shadow-lg shadow-red-500/20',
        explanation: 'Energetic and assertive, Mars brings themes of action, conflict, and ambition.',
    },
    Venus: {
        icon: Venus,
        color: 'pink-400',
        style: 'shadow-lg shadow-pink-400/20',
        explanation: 'The planet of love and beauty, Venus governs harmony, relationships, and aesthetics.',
    },
    Mercury: {
        icon: Mercury,
        color: 'yellow-500',
        style: 'shadow-lg shadow-yellow-500/20',
        explanation: 'Communication is Mercury’s domain, ruling over intellect, expression, and travel.',
    },
    Moon: {
        icon: Moon,
        color: 'sky-300',
        style: 'shadow-lg shadow-sky-300/20',
        explanation: 'Representing our inner world, the Moon influences emotions, instincts, and memory.',
    },
    Saturn: {
        icon: Saturn,
        color: 'stone-500',
        style: 'shadow-lg shadow-stone-500/20',
        explanation: 'Saturn is the planet of structure and discipline, teaching lessons of responsibility and commitment.',
    },
};

export const getPlanetDetails = (label: string): PlanetDetail => {
    // Default to Moon if not found or if label is undefined
    if (!label || !PLANET_DETAILS[label]) {
        return PLANET_DETAILS['Moon'];
    }
    return PLANET_DETAILS[label];
};
