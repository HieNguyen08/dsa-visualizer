import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/fenwick-tree';
import { FenwickTreeVisualizer } from '@/components/visualizers-advanced/fenwick-tree-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('fenwick-tree');

export default function Page() {
  return (
    <VisualizerPage algorithmId="fenwick-tree" principle={<AlgorithmPrinciple {...principle} />}>
      <FenwickTreeVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
