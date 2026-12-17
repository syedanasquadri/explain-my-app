export interface Token {
  kind: "keyword" | "string" | "plain";
  text: string;
}

const TOKENS =
  /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:as|async|await|catch|class|const|def|else|except|export|for|from|function|if|import|let|new|return|throw|try|var)\b)/;

/** Splits one line of code into the few kinds of token worth colouring. */
export function tokenize(line: string): Token[] {
  return line
    .split(TOKENS)
    .map((text, index): Token => {
      if (index % 2 === 0) return { kind: "plain", text };
      return { kind: /^["']/.test(text) ? "string" : "keyword", text };
    })
    .filter(({ text }) => text);
}
