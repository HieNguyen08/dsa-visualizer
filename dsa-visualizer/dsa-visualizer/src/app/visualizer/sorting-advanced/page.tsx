import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/sorting-advanced';
import { SortingAdvancedVisualizer } from '@/components/visualizers-advanced/sorting-advanced-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('sorting-advanced');

export default function Page() {
  return (
    <VisualizerPage algorithmId="sorting-advanced" principle={<AlgorithmPrinciple {...principle} />}>
      <SortingAdvancedVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
