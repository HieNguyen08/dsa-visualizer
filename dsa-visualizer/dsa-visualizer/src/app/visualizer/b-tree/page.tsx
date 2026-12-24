import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/b-tree';
import { BTreeVisualizer } from '@/components/visualizers-advanced/b-tree-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('b-tree');

export default function Page() {
  return (
    <VisualizerPage algorithmId="b-tree" principle={<AlgorithmPrinciple {...principle} />}>
      <BTreeVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
