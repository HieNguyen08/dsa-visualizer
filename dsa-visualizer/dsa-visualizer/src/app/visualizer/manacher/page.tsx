import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/manacher';
import { ManacherVisualizer } from '@/components/visualizers-advanced/manacher-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('manacher');

export default function Page() {
  return (
    <VisualizerPage algorithmId="manacher" principle={<AlgorithmPrinciple {...principle} />}>
      <ManacherVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
