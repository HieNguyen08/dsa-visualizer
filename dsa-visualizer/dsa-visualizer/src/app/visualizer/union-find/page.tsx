import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/union-find';
import { UnionFindVisualizer } from '@/components/visualizers-advanced/union-find-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('union-find');

export default function Page() {
  return (
    <VisualizerPage algorithmId="union-find" principle={<AlgorithmPrinciple {...principle} />}>
      <UnionFindVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
