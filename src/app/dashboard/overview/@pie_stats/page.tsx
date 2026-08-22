import { delay } from '@/features/overview/constants/mock-api';
import { PieGraph } from '@/features/overview/components/pie-graph';

export default async function Stats() {
  await delay(150);
  return <PieGraph />;
}
