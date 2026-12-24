import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/consistent-hashing';
import { ConsistentHashingVisualizer } from '@/components/visualizers-advanced/consistent-hashing-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('consistent-hashing');

export default function Page() {
  return (
    <VisualizerPage algorithmId="consistent-hashing" principle={<AlgorithmPrinciple {...principle} />}>
      <ConsistentHashingVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
