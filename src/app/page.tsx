'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { AnimatePresence, motion } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { calculateVibeVector } from '@/lib/vibe';
import type { CalibrationForm, VibeVector } from '@/types';
import AuraBackground from '@/components/dashboard/AuraBackground';

const formSchema = z.object({
  birthDate: z.date().optional(),
  birthTime: z.string().optional(),
  birthLocation: z.string().optional(),
  instinct: z.enum(['Withdraw', 'Fight', 'Meme']).optional(),
  socialBattery: z.array(z.number()).optional(),
  toxicTrait: z.enum(['Obsessive', 'Distant', 'Loud', 'Delusional']).optional(),
  desire: z.enum(['Love', 'Money', 'Chaos', 'Truth']).optional(),
  blocker: z.enum(['Fear', 'Exes', 'Burnout', 'Bad Timing']).optional(),
  request: z.enum(['A Sign', 'A Check', 'A Miracle', 'A Nap']).optional(),
});

type FormData = z.infer<typeof formSchema>;

const steps = [
  // Intro
  {
    title: 'Aurascopes',
    subtitle: 'The Internet is chaotic. The Stars are ordered. We use the stars to filter the chaos.',
  },
  // Ring 1
  { ring: 1, title: 'Astral Body', question: 'When were you born?', field: 'birthDate', color: 'indigo-400' },
  { ring: 1, title: 'Astral Body', question: 'What time were you born?', field: 'birthTime', color: 'indigo-400' },
  { ring: 1, title: 'Astral Body', question: 'Where were you born?', field: 'birthLocation', color: 'indigo-400' },
  { ring: 1, isCheckpoint: true, title: 'Hardware Identified', subtitle: 'System Status: Volatile.' },
  // Ring 2
  { ring: 2, title: 'Emotional Body', question: 'When stressed, I...', field: 'instinct', options: ['Withdraw', 'Fight', 'Meme'], color: 'fuchsia-400' },
  { ring: 2, title: 'Emotional Body', question: 'My social battery is...', field: 'socialBattery', color: 'fuchsia-400' },
  { ring: 2, title: 'Emotional Body', question: 'My red flag is...', field: 'toxicTrait', options: ['Obsessive', 'Distant', 'Loud', 'Delusional'], color: 'fuchsia-400' },
  { ring: 2, isCheckpoint: true, title: 'Software Calibrated', subtitle: 'Emotional Voltage: High.' },
  // Ring 3
  { ring: 3, title: 'Mental Body', question: 'I am looking for...', field: 'desire', options: ['Love', 'Money', 'Chaos', 'Truth'], color: 'cyan-400' },
  { ring: 3, title: 'Mental Body', question: 'But I am blocked by...', field: 'blocker', options: ['Fear', 'Exes', 'Burnout', 'Bad Timing'], color: 'cyan-400' },
  { ring: 3, title: 'Mental Body', question: 'Universe, send me...', field: 'request', options: ['A Sign', 'A Check', 'A Miracle', 'A Nap'], color: 'cyan-400' },
  // Final
  { isFinal: true, title: 'Calibration Complete' },
];

const Ring = ({ progress, color, rotation }: { progress: number; color: string; rotation: number }) => (
  <div
    className="celestial-body rounded-full border transition-all duration-1000"
    style={{
      width: `${400 + progress * 80}px`,
      height: `${400 + progress * 80}px`,
      borderColor: `hsl(var(--border) / ${0.2 + progress * 0.2})`,
      transform: `rotateX(60deg) rotateZ(${rotation}deg)`,
      boxShadow: progress > 0 ? `0 0 20px 2px ${color}, inset 0 0 20px 2px ${color}` : 'none',
      opacity: progress > 0 ? 1 : 0.5,
    }}
  />
);

export default function OnboardingPage() {
  const [stepIndex, setStepIndex] = useState(0);
  const [showAura, setShowAura] = useState(false);
  const router = useRouter();
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { socialBattery: [50] },
  });

  const currentStep = steps[stepIndex];
  const ring1Progress = stepIndex > 0 && stepIndex <= 4 ? 1 : (stepIndex > 4 ? 1 : 0);
  const ring2Progress = stepIndex > 4 && stepIndex <= 8 ? 1 : (stepIndex > 8 ? 1 : 0);
  const ring3Progress = stepIndex > 8 && stepIndex < 12 ? 1 : (stepIndex >= 12 ? 1 : 0);

  const ringRotations = useMemo(() => {
    return [
      -45 + (stepIndex > 0 ? (stepIndex - 1) * 30 : 0),
      -15 + (stepIndex > 4 ? (stepIndex - 5) * 30 : 0),
      15 + (stepIndex > 8 ? (stepIndex - 9) * 30 : 0),
    ];
  }, [stepIndex]);

  const handleNext = async () => {
    if (currentStep.field) {
      const isValid = await form.trigger(currentStep.field as keyof FormData);
      if (!isValid) return;
    }

    if (stepIndex < steps.length - 1) {
      setStepIndex(stepIndex + 1);
    }

    if (currentStep.isFinal) {
      const formData = form.getValues() as CalibrationForm;
      const vibeVector = calculateVibeVector(formData);
      const vectorString = encodeURIComponent(JSON.stringify(vibeVector));
      setShowAura(true);
      setTimeout(() => router.push(`/dashboard?vector=${vectorString}`), 2500);
    }
  };

  const renderField = () => {
    if (!currentStep.field) return null;

    switch (currentStep.field) {
      case 'birthDate':
        return <FormField control={form.control} name="birthDate" render={({ field }) => (
            <FormItem className="flex flex-col items-center">
              <Calendar mode="single" selected={field.value} onSelect={field.onChange} className="rounded-md border bg-card text-card-foreground" />
              <FormMessage />
            </FormItem>
          )} />;
      case 'birthTime':
         return <FormField control={form.control} name="birthTime" render={({ field }) => (
            <FormItem>
              <Input type="time" {...field} className="w-48 text-center text-lg" />
              <FormMessage />
            </FormItem>
          )} />;
      case 'birthLocation':
        return <FormField control={form.control} name="birthLocation" render={({ field }) => (
            <FormItem>
              <Input placeholder="e.g. New York, USA" {...field} className="w-72 text-center" />
              <FormMessage />
            </FormItem>
          )} />;
      case 'socialBattery':
        return <FormField control={form.control} name="socialBattery" render={({ field }) => (
          <FormItem className="w-full max-w-xs">
              <Slider defaultValue={[50]} max={100} step={1} onValueChange={field.onChange} />
               <div className="flex justify-between text-xs text-muted-foreground">
                <span>Dead</span>
                <span>Infinite</span>
              </div>
              <FormMessage />
            </FormItem>
        )} />;
      case 'instinct':
      case 'toxicTrait':
      case 'desire':
      case 'blocker':
      case 'request':
        return (
          <FormField control={form.control} name={currentStep.field} render={({ field }) => (
            <FormItem>
              <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap justify-center gap-4">
                {currentStep.options?.map(option => (
                  <FormItem key={option}>
                    <FormControl>
                      <RadioGroupItem value={option} className="sr-only" />
                    </FormControl>
                    <Label className="cursor-pointer rounded-full border px-6 py-2 text-lg transition-colors hover:bg-primary/10 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary">
                      {option}
                    </Label>
                  </FormItem>
                ))}
              </RadioGroup>
              <FormMessage />
            </FormItem>
          )} />
        );
      default:
        return null;
    }
  };

  return (
    <FormProvider {...form}>
      <main className="relative flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-background font-headline">
        <div className="absolute inset-0" style={{ perspective: '1000px' }}>
            <motion.div initial={{ opacity: 0}} animate={{ opacity: 1}} transition={{ duration: 1.5}}>
                <Ring progress={ring1Progress} color="var(--indigo-400)" rotation={ringRotations[0]} />
            </motion.div>
            <motion.div initial={{ opacity: 0}} animate={{ opacity: 1}} transition={{ duration: 1.5, delay: 0.2}}>
                <Ring progress={ring2Progress} color="var(--fuchsia-400)" rotation={ringRotations[1]} />
            </motion.div>
            <motion.div initial={{ opacity: 0}} animate={{ opacity: 1}} transition={{ duration: 1.5, delay: 0.4}}>
                <Ring progress={ring3Progress} color="var(--cyan-400)" rotation={ringRotations[2]} />
            </motion.div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={stepIndex}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="z-10 flex flex-col items-center justify-center gap-8 text-center"
          >
            {currentStep.ring && <p className={`text-sm uppercase tracking-widest text-${currentStep.color}`}>Ring {currentStep.ring} - {currentStep.title}</p>}
            
            <h1 className="text-4xl md:text-6xl font-bold text-glow max-w-2xl">
              {currentStep.question || currentStep.title}
            </h1>
            
            {currentStep.subtitle && <p className="text-lg text-muted-foreground max-w-lg">{currentStep.subtitle}</p>}
            
            <div className="min-h-[120px] flex items-center justify-center">
              {renderField()}
            </div>

            <Button size="lg" onClick={handleNext} className="rounded-full px-8 text-lg">
              {stepIndex === 0 && 'Begin Calibration'}
              {stepIndex > 0 && !currentStep.isFinal && !currentStep.isCheckpoint && 'Next'}
              {currentStep.isCheckpoint && 'Continue'}
              {currentStep.isFinal && 'Enter the Cosmos'}
            </Button>
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {showAura && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1 }}
              className="absolute inset-0 z-20"
            >
              <AuraBackground vibe={calculateVibeVector(form.getValues() as CalibrationForm)} isFullScreen={true} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </FormProvider>
  );
}
