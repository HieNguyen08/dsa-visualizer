import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/string-algorithms';
import { StringAlgorithmsVisualizer } from '@/components/visualizers-advanced/string-algorithms-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('string-algorithms');

export default function Page() {
  return (
    <VisualizerPage algorithmId="string-algorithms" principle={<AlgorithmPrinciple {...principle} />}>
      <StringAlgorithmsVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
