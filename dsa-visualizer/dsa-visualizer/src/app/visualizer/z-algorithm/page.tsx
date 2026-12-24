import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/z-algorithm';
import { ZAlgorithmVisualizer } from '@/components/visualizers-advanced/z-algorithm-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('z-algorithm');

export default function Page() {
  return (
    <VisualizerPage algorithmId="z-algorithm" principle={<AlgorithmPrinciple {...principle} />}>
      <ZAlgorithmVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
