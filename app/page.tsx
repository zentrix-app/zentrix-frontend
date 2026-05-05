import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-surface flex flex-col">
      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="text-4xl font-semibold text-text tracking-tight mb-4">Zentrix CRM</h1>
        <p className="text-base text-muted-foreground max-w-md mb-8">
          Premium high-performance CRM for modern teams.
        </p>
        <Link href="/sign-in">
          <Button size="lg">Sign in with Google</Button>
        </Link>
      </section>
    </main>
  );
}
