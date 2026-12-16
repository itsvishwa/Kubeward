/**
 * Picks the right view for a question's format. Callers should key this
 * component by question so each question starts with fresh input state.
 */
import { CommandView } from './CommandView'
import { FlashcardView } from './FlashcardView'
import { McqView } from './McqView'
import { OrderView } from './OrderView'
import type { QuestionViewProps } from './types'
import { YamlView } from './YamlView'

export function QuestionView(props: QuestionViewProps) {
  const { question } = props
  switch (question.format) {
    case 'mcq':
      return <McqView {...props} question={question} />
    case 'command':
      return <CommandView {...props} question={question} />
    case 'yaml':
      return <YamlView {...props} question={question} />
    case 'order':
      return <OrderView {...props} question={question} />
    case 'flashcard':
      return <FlashcardView {...props} question={question} />
  }
}
