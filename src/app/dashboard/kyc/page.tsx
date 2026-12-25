import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { KycView } from '@/features/kyc/components/kyc-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('kyc');
  return { title: t('title'), description: t('description') };
}

export default function KycPage() {
  return <KycView />;
}
