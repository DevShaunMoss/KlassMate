import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { AnswerOptionKey, AttemptFeedback } from '@/lib/queries';
import { Icon } from './icon';
import { MathText } from './math-text';
import { Panel, ui } from './ui';
export function AnswerFeedback({ feedback, selected, options, explanation = true }: { feedback: AttemptFeedback; selected: AnswerOptionKey; options: { key: AnswerOptionKey; text: string }[]; explanation?: boolean }) {
 const t = useTheme();
 return <View style={{ gap: 13 }}>
  <Panel soft={feedback.isCorrect}><View accessibilityLiveRegion="polite" style={ui.inset}><ThemedText type="smallBold" themeColor={feedback.isCorrect ? 'primaryPressed' : 'textSecondary'}>{feedback.isCorrect ? 'Your answer is correct' : 'Your answer'}</ThemedText><View style={[ui.line, { alignItems: 'flex-start' }]}><ThemedText type="smallBold">{selected}.</ThemedText><View style={ui.flex}><MathText variant="secondary">{options.find(o => o.key === selected)?.text ?? selected}</MathText></View><Icon name={feedback.isCorrect ? 'correct' : 'wrong'} size={19} color={feedback.isCorrect ? t.primary : t.danger} /></View></View></Panel>
  {!feedback.isCorrect && <Panel soft><View style={ui.inset}><ThemedText type="smallBold" style={{ color: t.primaryPressed }}>Correct answer</ThemedText><View style={[ui.line, { alignItems: 'flex-start' }]}><ThemedText type="smallBold">{feedback.correctOption}</ThemedText><View style={ui.flex}><MathText variant="secondary">{options.find(o => o.key === feedback.correctOption)?.text ?? feedback.correctOption}</MathText></View><Icon name="correct" size={19} /></View></View></Panel>}
  {explanation && <View style={{ gap: 7 }}><ThemedText type="smallBold" themeColor="primaryPressed">{feedback.isCorrect ? 'Why it works' : 'Explanation'}</ThemedText><MathText variant="secondary">{feedback.workedSolution}</MathText></View>}
 </View>;
}
