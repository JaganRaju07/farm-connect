import type { Metadata } from 'next';
import HarvestAtlasExperience from '@/components/harvest-atlas/HarvestAtlasExperience';

export const metadata: Metadata = {
  title: 'Harvest Atlas',
  description: 'Explore a living snapshot of fresh harvests from local Farm Connect growers.',
};

export default function HarvestAtlasPage() {
  return <HarvestAtlasExperience />;
}
