'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Bot, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/providers/auth-provider';

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-16">
      <section className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          AI Task Processing Platform
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Submit text for summarization, sentiment analysis, or keyword extraction. Jobs are
          processed asynchronously by a Python AI worker with live WebSocket updates.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/register">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <Bot className="mb-2 h-8 w-8 text-primary" />
            <CardTitle className="text-lg">HuggingFace AI</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Summarization and sentiment pipelines powered by transformers, plus KeyBERT/YAKE
            keyword extraction.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Zap className="mb-2 h-8 w-8 text-primary" />
            <CardTitle className="text-lg">Realtime Updates</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            BullMQ queue + Socket.io events so dashboards update instantly when tasks start,
            complete, or fail.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Shield className="mb-2 h-8 w-8 text-primary" />
            <CardTitle className="text-lg">Production Ready</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            JWT auth, rate limiting, Docker Compose, Kubernetes, Argo CD, and CI/CD baked in.
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
