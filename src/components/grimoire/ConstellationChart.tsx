'use client';

import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from 'recharts';
import type { Post } from '@/types';
import { Card } from '@/components/ui/card';

const PLANET_COLORS = {
    Mars: '#ef4444',    // red-500
    Venus: '#f472b6',   // pink-400
    Mercury: '#eab308', // yellow-500
    Moon: '#7dd3fc',    // sky-300
    Saturn: '#78716c',  // stone-500
};

export default function ConstellationChart({ posts }: { posts: Post[] }) {
    if (posts.length === 0) return null;

    const data = ['Mars', 'Venus', 'Mercury', 'Moon', 'Saturn'].map(planet => {
        const count = posts.filter(p => p.planet_label === planet).length;
        return {
            subject: planet,
            A: count,
            fullMark: Math.max(posts.length, 1),
        };
    });

    return (
        <Card className="w-full max-w-2xl mx-auto mb-12 p-6 bg-white/50 backdrop-blur-xl border border-stone-200/50 shadow-sm">
            <h2 className="text-2xl font-serif italic text-center mb-6 text-stone-800">Your Constellation</h2>
            <div className="h-[300px] w-full" role="img" aria-label="Radar chart showing the distribution of planetary energies in your Grimoire">
                <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
                        <PolarGrid stroke="#e7e5e4" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: '#78716c', fontSize: 12 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                        <Radar
                            name="Energy"
                            dataKey="A"
                            stroke="#d97706"
                            fill="#f59e0b"
                            fillOpacity={0.4}
                        />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e7e5e4', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            itemStyle={{ color: '#78716c' }}
                        />
                    </RadarChart>
                </ResponsiveContainer>
            </div>
             <ul className="flex justify-center gap-4 mt-4 flex-wrap" aria-label="Energy distribution details">
                {data.map((d) => {
                    const percentage = posts.length > 0 ? Math.round((d.A / posts.length) * 100) : 0;
                    return (
                        <li key={d.subject} className="flex items-center gap-2 text-sm text-stone-600">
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
