'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { useSession } from '@/lib/session-context';
import { useToast } from '@/hooks/use-toast';
import { ExternalLink, Eye, EyeOff } from 'lucide-react';

const loginSchema = z.object({
  identifier: z.string().min(1, { message: 'Bluesky handle is required' }),
  password: z.string().min(1, { message: 'App Password is required' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function Login() {
  const router = useRouter();
  const { login, session } = useSession();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      // CAUTION: process.env.NEXT_PUBLIC_* variables are exposed to the browser.
      // We explicitly check for development environment to ensure these secrets
      // are NEVER exposed in production builds, even if the env vars are present.
      identifier: (process.env.NODE_ENV === 'development' ? process.env.NEXT_PUBLIC_BSKY_HANDLE : '') || '',
      password: (process.env.NODE_ENV === 'development' ? process.env.NEXT_PUBLIC_BSKY_PASSWORD : '') || '',
    },
  });
  
  useEffect(() => {
    // If user is already logged in, send them to the dashboard.
    // The dashboard will handle logic for calibration if needed.
    if (session) {
        router.replace('/horoscope');
    }
  }, [session, router]);


  const onSubmit = async (data: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      await login(data);
      // On successful login, the effect hook will redirect to dashboard.
      router.push('/horoscope');
    } catch (error) {
      console.error('Login failed:', error);
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: 'Please check your handle and app password.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-secondary to-background flex items-center justify-center p-6 font-body">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      >
        <Card className="max-w-lg w-full bg-background/50 backdrop-blur-xl border-white/10 rounded-2xl shadow-2xl overflow-hidden">
          <CardHeader className="text-center p-8">
            <CardTitle className="text-3xl font-headline text-glow text-primary">Welcome to Aurascopes</CardTitle>
            <CardDescription className="text-foreground/70 mt-2">The Stars to Filter the Chaos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-8 pt-0">
            <p className="text-center text-foreground/80">
              Enter your BlueSky handle and an{' '}
              <a
                href="https://bsky.app/settings/passwords"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-primary inline-flex items-center gap-1 group"
                aria-label="App Password (opens in a new tab)"
              >
                App Password
                <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" aria-hidden="true" />
              </a>{' '}
              to connect.
            </p>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bluesky Handle</FormLabel>
                      <FormControl>
                        <Input placeholder="your-handle.bsky.social" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>App Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="xxxx-xxxx-xxxx-xxxx"
                            className="pr-10"
                            {...field}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0 h-full px-3 py-2 text-muted-foreground hover:bg-transparent hover:text-primary transition-colors"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? (
                              <EyeOff className="size-4" aria-hidden="true" />
                            ) : (
                              <Eye className="size-4" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  className="w-full py-6 bg-primary text-primary-foreground font-bold tracking-widest text-lg rounded-lg transition-all hover:bg-primary/90"
                >
                  Connect to the Ether
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
    return (
      <Suspense fallback={<div className="flex h-screen items-center justify-center bg-background text-primary">Conjuring the login portal...</div>}>
        <Login />
      </Suspense>
    );
}
