import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/suffix-tree';
import { SuffixTreeVisualizer } from '@/components/visualizers-advanced/suffix-tree-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('suffix-tree');

export default function Page() {
  return (
    <VisualizerPage algorithmId="suffix-tree" principle={<AlgorithmPrinciple {...principle} />}>
      <SuffixTreeVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
