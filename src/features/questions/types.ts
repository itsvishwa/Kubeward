/** Props shared by every question view. */
import type { Question } from '@/content/schema'
import type { CheckResult, PlayerAnswer } from '@/engine/answerCheck'

export interface QuestionViewProps<Q extends Question = Question> {
  question: Q
  /**
   * The graded result once the player has submitted. While it is set, the view
   * is read-only and shows which parts were right or wrong.
   */
  result: CheckResult | undefined
  onSubmit: (answer: PlayerAnswer) => void
}

/**
 * True when a keyboard event comes from a text field. Single-key shortcuts
 * (1–6, H, Backspace) must not fire while the player is typing.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/** Short label per format, shown above the prompt. */
export const FORMAT_LABELS: Record<Question['format'], string> = {
  mcq: 'Multiple choice',
  command: 'Type the command',
  yaml: 'Fill in the YAML',
  order: 'Put the steps in order',
  flashcard: 'Flashcard',
}
