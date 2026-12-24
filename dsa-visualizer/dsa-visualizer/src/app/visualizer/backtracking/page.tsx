import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/backtracking';
import { BacktrackingVisualizer } from '@/components/visualizers-advanced/backtracking-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('backtracking');

export default function Page() {
  return (
    <VisualizerPage algorithmId="backtracking" principle={<AlgorithmPrinciple {...principle} />}>
      <BacktrackingVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
