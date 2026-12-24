import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/lru-cache';
import { LruCacheVisualizer } from '@/components/visualizers-advanced/lru-cache-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('lru-cache');

export default function Page() {
  return (
    <VisualizerPage algorithmId="lru-cache" principle={<AlgorithmPrinciple {...principle} />}>
      <LruCacheVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
