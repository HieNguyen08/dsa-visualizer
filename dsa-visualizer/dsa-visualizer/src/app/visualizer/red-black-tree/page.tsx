import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/red-black-tree';
import { RedBlackTreeVisualizer } from '@/components/visualizers-advanced/red-black-tree-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('red-black-tree');

export default function Page() {
  return (
    <VisualizerPage algorithmId="red-black-tree" principle={<AlgorithmPrinciple {...principle} />}>
      <RedBlackTreeVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
