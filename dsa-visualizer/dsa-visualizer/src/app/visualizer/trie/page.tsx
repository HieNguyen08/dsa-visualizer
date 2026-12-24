import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { VisualizerPage, lessonMetadata } from '@/components/shared/visualizer-page';
import { principle, theory } from '@/components/visualizers-advanced/content/trie';
import { TrieVisualizer } from '@/components/visualizers-advanced/trie-visualizer';
import { Theory } from '@/components/visualizers-advanced/theory';

export const metadata = lessonMetadata('trie');

export default function Page() {
  return (
    <VisualizerPage algorithmId="trie" principle={<AlgorithmPrinciple {...principle} />}>
      <TrieVisualizer />
      <Theory sections={theory} />
    </VisualizerPage>
  );
}
