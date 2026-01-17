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
  identifier: z
    .string()
    .min(1, { message: 'Bluesky handle is required' })
    // Sentinel: Enhanced validation to prevent malformed inputs/XSS vectors
    .regex(/^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/, {
      message: 'Invalid handle format (e.g., handle.bsky.social)',
    }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function Login() {
  const router = useRouter();
  const { oauthSignIn, session } = useSession();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: (process.env.NODE_ENV === 'development' ? process.env.NEXT_PUBLIC_BSKY_HANDLE : '') || '',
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
      // Sanitize handle: remove leading '@' and trim whitespace
      const handle = data.identifier.trim().replace(/^@/, '').toLowerCase();
      await oauthSignIn(handle);
      // The application will redirect to Bluesky for authorization.
    } catch (error) {
      console.error('Login initiation failed:', error);
      toast({
        variant: 'destructive',
        title: 'Connection Failed',
        description: error instanceof Error ? error.message : 'Please check your handle and try again.',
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
              Enter your BlueSky handle to connect securely via OAuth.
            </p>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bluesky Handle</FormLabel>
                      <div className="relative">
                        <span
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground select-none pointer-events-none z-10"
                          aria-hidden="true"
                        >
                          @
                        </span>
                        <FormControl>
                          <Input
                            placeholder="your-handle.bsky.social"
                            {...field}
                            className="pl-7"
                          />
                        </FormControl>
                      </div>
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
