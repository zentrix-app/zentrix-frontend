import { delay } from '@/features/overview/constants/mock-api';
import { BarGraph } from '@/features/overview/components/bar-graph';

export default async function BarStats() {
  await delay(1000);

  return <BarGraph />;
}
