import 'server-only';
import { getQuiz } from '@/lib/server/quizzes';
import { QuizPanel } from './quiz-panel';

/** Server wrapper: only questions and options reach the browser, never the answers. */
export async function AlgorithmQuiz({ algorithmId }: { algorithmId: string }) {
  const quiz = getQuiz(algorithmId);
  if (!quiz) return null;
  const questions = quiz.questions.map(({ question, options }) => ({ question, options }));
  return <QuizPanel algorithmId={algorithmId} questions={questions} />;
}
