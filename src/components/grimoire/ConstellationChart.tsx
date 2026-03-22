'use client';

import { useMemo } from 'react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from 'recharts';
import type { Post } from '@/types';
import { Card } from '@/components/ui/card';

const PLANET_COLORS = {
    Mars: '#ef4444',    // red-500
    Venus: '#f472b6',   // pink-400
    Mercury: '#eab308', // yellow-500
    Moon: '#7dd3fc',    // sky-300
    Saturn: '#c4a44a',  // saturn gold
};

export default function ConstellationChart({ posts }: { posts: Post[] }) {
    // Memoize the chart data calculation to prevent unnecessary processing on re-renders
    // Optimization: Use a single reduce pass O(N) instead of multiple filters O(5N)
    const data = useMemo(() => {
        if (posts.length === 0) return [];

        const counts = posts.reduce((acc, post) => {
            const label = post.planet_label;
            if (label) {
                acc[label] = (acc[label] || 0) + 1;
            }
            return acc;
        }, {} as Record<string, number>);

        const fullMark = Math.max(posts.length, 1);

        return ['Mars', 'Venus', 'Mercury', 'Moon', 'Saturn'].map(planet => ({
            subject: planet,
            A: counts[planet] || 0,
            fullMark,
        }));
    }, [posts]);

    if (posts.length === 0) return null;

    return (
        <Card className="w-full max-w-2xl mx-auto mb-12 p-6 bg-card/80 backdrop-blur-xl border border-border card-glow">
            <h2 className="text-2xl font-serif italic text-center mb-6 text-foreground">Your Constellation</h2>
            <div className="h-[300px] w-full" role="img" aria-label="Radar chart showing the distribution of planetary energies in your Grimoire">
                <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
                        <PolarGrid stroke="hsl(224 10% 25%)" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(260 20% 70%)', fontSize: 12 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                        <Radar
                            name="Energy"
                            dataKey="A"
                            stroke="#d97706"
                            fill="#f59e0b"
                            fillOpacity={0.4}
                        />
                        <Tooltip
                            contentStyle={{ backgroundColor: 'hsl(224 10% 12%)', borderRadius: '8px', border: '1px solid hsl(224 10% 25%)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)' }}
                            itemStyle={{ color: 'hsl(260 20% 70%)' }}
                        />
                    </RadarChart>
                </ResponsiveContainer>
            </div>
             <ul className="flex justify-center gap-4 mt-4 flex-wrap" aria-label="Energy distribution details">
                {data.map((d) => {
                    const percentage = posts.length > 0 ? Math.round((d.A / posts.length) * 100) : 0;
                    return (
                        <li key={d.subject} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span
                                className="w-2 h-2 rounded-full block"
                                style={{ backgroundColor: PLANET_COLORS[d.subject as keyof typeof PLANET_COLORS] }}
                                aria-hidden="true"
                            />
                            <span>{d.subject}: {percentage}%</span>
                        </li>
                    );
                })}
            </ul>
        </Card>
    );
}
