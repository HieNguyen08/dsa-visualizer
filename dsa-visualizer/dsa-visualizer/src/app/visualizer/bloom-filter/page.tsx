import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/bloom-filter';
import { BloomFilterVisualizer } from '@/components/visualizers-advanced/bloom-filter-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('bloom-filter');

export default function Page() {
  return (
    <VisualizerPage algorithmId="bloom-filter" principle={<AlgorithmPrinciple {...principle} />}>
      <BloomFilterVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
