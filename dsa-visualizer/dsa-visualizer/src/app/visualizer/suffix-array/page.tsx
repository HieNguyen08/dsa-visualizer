import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/suffix-array';
import { SuffixArrayVisualizer } from '@/components/visualizers-advanced/suffix-array-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('suffix-array');

export default function Page() {
  return (
    <VisualizerPage algorithmId="suffix-array" principle={<AlgorithmPrinciple {...principle} />}>
      <SuffixArrayVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
