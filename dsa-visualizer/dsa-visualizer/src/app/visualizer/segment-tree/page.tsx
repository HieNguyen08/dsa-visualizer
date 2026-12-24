import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/segment-tree';
import { SegmentTreeVisualizer } from '@/components/visualizers-advanced/segment-tree-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('segment-tree');

export default function Page() {
  return (
    <VisualizerPage algorithmId="segment-tree" principle={<AlgorithmPrinciple {...principle} />}>
      <SegmentTreeVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
