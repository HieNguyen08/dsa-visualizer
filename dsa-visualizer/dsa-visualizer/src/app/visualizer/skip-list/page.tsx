import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/skip-list';
import { SkipListVisualizer } from '@/components/visualizers-advanced/skip-list-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('skip-list');

export default function Page() {
  return (
    <VisualizerPage algorithmId="skip-list" principle={<AlgorithmPrinciple {...principle} />}>
      <SkipListVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
