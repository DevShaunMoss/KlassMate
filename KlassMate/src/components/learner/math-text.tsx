import { StyleSheet, View } from 'react-native';
import { createContext, useContext } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useReadingSize } from '@/hooks/learner-provider';
import { parseMathBlocks, parseMathLine, type MathBlock } from '@/lib/math-renderer';

type MathTextProps = { children: string; variant?: 'body' | 'secondary' | 'question' };
const ReadingContext = createContext({ size: 16, bold: false });

function InlineMath({ text, strong = false }: { text: string; strong?: boolean }) {
 const theme = useTheme();
 const reading = useContext(ReadingContext);
 return <View style={styles.inline}>
  {parseMathLine(text).map((part, index) => part.kind === 'fraction' ? (
   <View key={index} accessibilityLabel={part.numerator + ' over ' + part.denominator} style={styles.fraction}>
    <ThemedText style={[styles.fractionPart, { fontSize: reading.size - 1, lineHeight: reading.size + 3 }, (part.bold || strong || reading.bold) && styles.strong]}>{part.numerator}</ThemedText>
    <View style={[styles.fractionRule, { backgroundColor: theme.text }]} />
    <ThemedText style={[styles.fractionPart, { fontSize: reading.size - 1, lineHeight: reading.size + 3 }, (part.bold || strong || reading.bold) && styles.strong]}>{part.denominator}</ThemedText>
   </View>
  ) : <ThemedText key={index} style={[styles.readingText, { fontSize: reading.size, lineHeight: Math.round(reading.size * (reading.bold ? 1.36 : 1.55)) }, (part.bold || strong || reading.bold) && styles.strong]}>{part.text}</ThemedText>)}
 </View>;
}

function MathBlockView({ block, index }: { block: MathBlock; index: number }) {
 const theme = useTheme();
 const reading = useContext(ReadingContext);
 if (block.type === 'heading') {
  const headingStyle = block.level === 1 ? styles.mainHeading : block.level === 2 ? styles.subHeading : styles.minorHeading;
  return <ThemedText key={index} style={[headingStyle, { fontSize: Math.max(reading.size, headingStyle.fontSize), borderBottomColor: theme.border }]}>{block.text}</ThemedText>;
 }
 if (block.type === 'callout') {
  const note = block.variant === 'note';
  return <View key={index} style={[styles.callout, note ? styles.note : styles.example,
   { borderColor: note ? theme.warning : theme.border, backgroundColor: note ? theme.warningBackground : theme.backgroundElement }]}>
   <ThemedText type="smallBold" themeColor={note ? 'warning' : 'textSecondary'}>{block.title}</ThemedText>
   <View style={styles.calloutContent}>{block.blocks.map((item, childIndex) => <MathBlockView key={childIndex} block={item} index={childIndex} />)}</View>
  </View>;
 }
 if (block.type === 'list') {
  return <View key={index} style={styles.list}>
   {block.items.map((item, itemIndex) => <View key={itemIndex} style={styles.listRow}>
    <ThemedText style={[styles.listMarker, { fontSize: reading.size, lineHeight: reading.size * 1.55 }]}>{block.ordered ? `${itemIndex + 1}.` : '•'}</ThemedText>
    <InlineMath text={item} />
   </View>)}
  </View>;
 }
 if (block.type === 'equation') {
  return <View key={index} style={styles.equation}>
   <InlineMath text={block.text} strong />
  </View>;
 }
 if (block.type === 'definition') {
  return <View key={index} style={[styles.definition, { borderLeftColor: theme.primary }]}>
   <InlineMath text={block.text} />
  </View>;
 }
 if (block.type === 'note') {
  return <View key={index} style={[styles.callout, styles.note, { borderColor: theme.warning, backgroundColor: theme.warningBackground }]}>
   <ThemedText type="smallBold" themeColor="warning">Important note</ThemedText>
   <InlineMath text={block.text} />
  </View>;
 }
 return <View key={index} style={styles.paragraph}><InlineMath text={block.text} /></View>;
}

export function MathText({ children, variant = 'body' }: MathTextProps) {
 const sizes = useReadingSize();
 const blocks = parseMathBlocks(children);
 if (!children.trim() || blocks.length === 0) {
  return <ThemedText themeColor="textSecondary">This learning material is not available yet.</ThemedText>;
 }
 return <ReadingContext value={{ size: sizes[variant], bold: variant === 'question' }}><View style={styles.container}>
  {blocks.map((block, index) => <MathBlockView key={index} block={block} index={index} />)}
 </View></ReadingContext>;
}

const styles = StyleSheet.create({
 container: { gap: Spacing.three },
 readingText: { fontSize: 16, lineHeight: 27 },
 inline: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', flexShrink: 1 },
 strong: { fontWeight: '700' },
 mainHeading: { fontSize: 24, lineHeight: 32, fontWeight: '700', marginTop: Spacing.two, paddingBottom: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.border },
 subHeading: { fontSize: 21, lineHeight: 29, fontWeight: '700', marginTop: Spacing.two },
 minorHeading: { fontSize: 18, lineHeight: 27, fontWeight: '700', marginTop: Spacing.one },
 paragraph: { alignSelf: 'stretch' },
 definition: { borderLeftWidth: 3, paddingLeft: Spacing.three, paddingVertical: Spacing.one },
 list: { gap: Spacing.two },
 listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two, paddingRight: Spacing.one },
 listMarker: { minWidth: 22, fontSize: 16, lineHeight: 27, fontWeight: '700' },
 callout: { gap: Spacing.two, padding: Spacing.three, borderWidth: 1, borderRadius: Spacing.two },
 example: { backgroundColor: Colors.light.backgroundElement },
 note: { backgroundColor: Colors.light.warningBackground },
 calloutContent: { gap: Spacing.two },
 equation: { alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
 fraction: { alignItems: 'center', justifyContent: 'center', marginHorizontal: 3, minWidth: 18, paddingVertical: 1 },
 fractionPart: { fontSize: 15, lineHeight: 18 },
 fractionRule: { alignSelf: 'stretch', height: StyleSheet.hairlineWidth, marginVertical: 1 },
});
