import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/convex-hull';
import { ConvexHullVisualizer } from '@/components/visualizers-advanced/convex-hull-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('convex-hull');

export default function Page() {
  return (
    <VisualizerPage algorithmId="convex-hull" principle={<AlgorithmPrinciple {...principle} />}>
      <ConvexHullVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
