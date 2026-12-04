const KEYWORDS_BEFORE_EXPRESSION = new Set([
  "return",
  "typeof",
  "instanceof",
  "in",
  "of",
  "new",
  "delete",
  "void",
  "throw",
  "case",
  "do",
  "else",
  "yield",
  "await",
]);

const VALUE_END = /[\w$)\]]/;

const WORD_CHARACTER = /[\w$]/;

interface ScanState {
  readonly source: string;
  readonly comments: string[];
  readonly templateBraceDepths: number[];
  index: number;
  braceDepth: number;
  lastToken: string;
}

function skipQuoted(source: string, start: number, quote: string): number {
  let index = start + 1;
  while (index < source.length && source[index] !== quote && source[index] !== "\n") {
    index += source[index] === "\\" ? 2 : 1;
  }
  return index + 1;
}

function scanTemplate(state: ScanState, start: number): void {
  let index = start;
  while (index < state.source.length) {
    const character = state.source[index];
    if (character === "\\") {
      index += 2;
    } else if (character === "`") {
      state.index = index + 1;
      state.lastToken = "`";
      return;
    } else if (character === "$" && state.source[index + 1] === "{") {
      state.templateBraceDepths.push(state.braceDepth);
      state.braceDepth = 0;
      state.index = index + 2;
      state.lastToken = "{";
      return;
    } else {
      index += 1;
    }
  }
  state.index = index;
}

function skipRegularExpression(source: string, start: number): number {
  let index = start + 1;
  let inClass = false;
  while (index < source.length && source[index] !== "\n") {
    const character = source[index];
    if (character === "\\") {
      index += 2;
      continue;
    }
    if (character === "/" && !inClass) {
      break;
    }
    inClass = character === "[" ? true : character === "]" ? false : inClass;
    index += 1;
  }
  index += 1;
  while (index < source.length && WORD_CHARACTER.test(source[index] ?? "")) {
    index += 1;
  }
  return index;
}

const startsRegularExpression = (lastToken: string): boolean =>
  !VALUE_END.test(lastToken.at(-1) ?? "") || KEYWORDS_BEFORE_EXPRESSION.has(lastToken);

function readComment(state: ScanState, end: number): void {
  state.comments.push(state.source.slice(state.index, end));
  state.index = end;
}

function endOf(source: string, search: string, from: number, extra: number): number {
  const found = source.indexOf(search, from);
  return found === -1 ? source.length : found + extra;
}

function readWord(state: ScanState): void {
  let end = state.index;
  while (end < state.source.length && WORD_CHARACTER.test(state.source[end] ?? "")) {
    end += 1;
  }
  state.lastToken = state.source.slice(state.index, end);
  state.index = end;
}

function closeBrace(state: ScanState): void {
  const resumedDepth = state.braceDepth === 0 ? state.templateBraceDepths.pop() : undefined;
  if (resumedDepth === undefined) {
    state.braceDepth = Math.max(0, state.braceDepth - 1);
    state.lastToken = "}";
    state.index += 1;
    return;
  }
  state.braceDepth = resumedDepth;
  scanTemplate(state, state.index + 1);
}

function scanToken(state: ScanState): void {
  const { source, index } = state;
  const character = source[index] ?? "";
  const next = source[index + 1];
  if (character === "/" && next === "/") {
    readComment(state, endOf(source, "\n", index, 0));
  } else if (character === "/" && next === "*") {
    readComment(state, endOf(source, "*/", index + 2, 2));
  } else if (character === "/" && startsRegularExpression(state.lastToken)) {
    state.index = skipRegularExpression(source, index);
    state.lastToken = "/";
  } else if (character === '"' || character === "'") {
    state.index = skipQuoted(source, index, character);
    state.lastToken = character;
  } else if (character === "`") {
    scanTemplate(state, index + 1);
  } else if (character === "{") {
    state.braceDepth += 1;
    state.lastToken = character;
    state.index += 1;
  } else if (character === "}") {
    closeBrace(state);
  } else if (WORD_CHARACTER.test(character)) {
    readWord(state);
  } else {
    state.lastToken = /\s/.test(character) ? state.lastToken : character;
    state.index += 1;
  }
}

export function listComments(source: string): string[] {
  const state: ScanState = {
    source,
    comments: [],
    templateBraceDepths: [],
    index: 0,
    braceDepth: 0,
    lastToken: "",
  };
  while (state.index < source.length) {
    scanToken(state);
  }
  return state.comments;
}

export const countCommentCharacters = (source: string): number =>
  listComments(source).reduce((total, comment) => total + comment.length, 0);
