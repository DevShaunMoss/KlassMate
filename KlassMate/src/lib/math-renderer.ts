export type InlineMathPart =
  | { kind: 'text'; text: string; bold: boolean }
  | { kind: 'fraction'; numerator: string; denominator: string; bold: boolean };

export type MathBlock =
 | { type: 'heading'; level: number; text: string }
 | { type: 'paragraph'; text: string }
 | { type: 'definition'; text: string }
 | { type: 'note'; text: string }
 | { type: 'equation'; text: string }
 | { type: 'list'; ordered: boolean; items: string[] }
 | { type: 'callout'; variant: 'example' | 'worked-example' | 'note'; title: string; blocks: Exclude<MathBlock, { type: 'callout' }>[] };

const superscript: Record<string, string> = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','n':'ⁿ','i':'ⁱ' };
const subscript: Record<string, string> = { '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','n':'ₙ','i':'ᵢ' };
function formatIndices(input: string): string {
 return input.replace(/\^\{?([A-Za-z0-9+-]+)\}?/g, (_match, value: string) => Array.from(value).map((char) => superscript[char] ?? char).join(''))
  .replace(/_\{?([A-Za-z0-9+-]+)\}?/g, (_match, value: string) => Array.from(value).map((char) => subscript[char] ?? char).join(''));
}
function normalizeSymbols(input: string): string {
 return formatIndices(input)
  .replace(/\\sqrt\{([^{}]+)\}/g, '√$1')
  .replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\\leq?/g, '≤')
  .replace(/\\geq?/g, '≥').replace(/\\neq/g, '≠').replace(/\\pi/g, 'π');
}
export function parseMathLine(line: string): InlineMathPart[] {
 const parts: InlineMathPart[] = [];
 const input = normalizeSymbols(line);
 const token = /(\*\*[^*]+\*\*|\\frac\{[^{}]+\}\{[^{}]+\}|\b\d+\/\d+\b)/g;
 let cursor = 0;
 for (const match of input.matchAll(token)) {
  const index = match.index ?? 0;
  if (index > cursor) parts.push({ kind: 'text', text: input.slice(cursor, index), bold: false });
  const value = match[0];
  const bold = value.startsWith('**');
  const math = bold ? value.slice(2, -2) : value;
  const fraction = /^\\frac\{([^{}]+)\}\{([^{}]+)\}$/.exec(math) ?? /^(\d+)\/(\d+)$/.exec(math);
  if (fraction) parts.push({ kind: 'fraction', numerator: fraction[1] ?? '', denominator: fraction[2] ?? '', bold });
  else parts.push({ kind: 'text', text: math, bold });
  cursor = index + value.length;
 }
 if (cursor < input.length) parts.push({ kind: 'text', text: input.slice(cursor), bold: false });
 return parts;
}

function isCalculation(line: string): boolean {
 const value = line.trim();
 return /[=×÷+−*/^<>≤≥]/.test(value)
  && /^[\d\s().,+−\-×÷*/^_=<>≤≥√π%…]+$/.test(value);
}

function paragraphType(text: string): 'paragraph' | 'definition' | 'note' | 'equation' {
 if (/^(?:a\s+)?(?:important(?: note)?|note|remember|warning)\s*:/i.test(text)) return 'note';
 if (/^(?:(?:a|an|the)\s+)?[\w-]+(?:\s+[\w-]+){0,5}\s+(?:is|are|means|refers to)\b/i.test(text)) return 'definition';
 if (isCalculation(text)) return 'equation';
 return 'paragraph';
}

function isCalloutHeading(block: MathBlock): boolean {
 return block.type === 'heading' && block.level >= 3
  && /^(?:worked\s+examples?|examples?|important(?:\s+notes?)?|notes?|warning)\b/i.test(block.text.trim());
}

/** Parse the lesson Markdown into readable sections without changing its source text. */
export function parseMathBlocks(source: string): MathBlock[] {
 const rawBlocks: Exclude<MathBlock, { type: 'callout' }>[] = [];
 const lines = source.split(/\r?\n/);
 let paragraph: string[] = [];
 let list: { ordered: boolean; items: string[] } | null = null;

 const flushParagraph = () => {
  const text = paragraph.join(' ').trim();
  if (text) rawBlocks.push({ type: paragraphType(text), text });
  paragraph = [];
 };
 const flushList = () => {
  if (list?.items.length) rawBlocks.push({ type: 'list', ordered: list.ordered, items: list.items });
  list = null;
 };

 for (const line of lines) {
  if (!line.trim()) {
   flushParagraph();
   flushList();
   continue;
  }
  const heading = /^(#{1,3})\s+(.+)$/.exec(line.trim());
  if (heading) {
   flushParagraph();
   flushList();
   rawBlocks.push({ type: 'heading', level: heading[1]?.length ?? 1, text: heading[2]?.trim() ?? '' });
   continue;
  }
  const listItem = /^(?:([-*])\s+|(\d+)[.)]\s+)(.*)$/.exec(line.trim());
  if (listItem) {
   flushParagraph();
   const ordered = listItem[2] !== undefined;
   if (list && list.ordered !== ordered) flushList();
   list ??= { ordered, items: [] };
   list.items.push(listItem[3] ?? '');
   continue;
  }
  if (isCalculation(line.trim())) {
   flushParagraph();
   flushList();
   rawBlocks.push({ type: 'equation', text: line.trim() });
   continue;
  }
  flushList();
  paragraph.push(line.trim());
 }
 flushParagraph();
 flushList();

 const blocks: MathBlock[] = [];
 let activeCallout: Extract<MathBlock, { type: 'callout' }> | null = null;
 for (const block of rawBlocks) {
  if (block.type === 'heading' && isCalloutHeading(block)) {
   const heading = block.text.trim();
   const variant = /^worked\s+example/i.test(heading) ? 'worked-example'
    : /^(?:important|notes?|warning)/i.test(heading) ? 'note' : 'example';
   activeCallout = { type: 'callout', variant, title: heading, blocks: [] };
   blocks.push(activeCallout);
  } else if (block.type === 'heading') {
   activeCallout = null;
   blocks.push(block);
  } else if (block.type === 'note') {
   activeCallout = null;
   blocks.push({ type: 'callout', variant: 'note', title: 'Important note', blocks: [{ type: 'paragraph', text: block.text.replace(/^(?:a\s+)?(?:important(?: note)?|note|remember|warning)\s*:\s*/i, '') }] });
  } else if (activeCallout) {
   activeCallout.blocks.push(block);
  } else {
   blocks.push(block);
  }
 }
 return blocks;
}

export function parseMathDocument(source: string): { text: string; heading: boolean; bullet: boolean }[] {
 return source.split('\n').map((line) => {
  if (/^#{1,3} /.test(line)) return { text: line.replace(/^#{1,3} /, ''), heading: true, bullet: false };
  if (/^- /.test(line)) return { text: line.slice(2), heading: false, bullet: true };
  return { text: line, heading: false, bullet: false };
 });
}
