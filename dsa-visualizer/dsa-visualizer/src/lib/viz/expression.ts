import { annotate } from './code';
import type { Parsed } from './input';
import type { BaseStep } from './tones';

export const EXPRESSION_MAX_LENGTH = 60;
export const EXPRESSION_SAMPLES = ['A+B*C', 'A*(B+C)', '(A+B)*(C-D)/(E+F)', 'A^B^C', '3+4*2/(1-5)^2', '2^3^2-10'];

export interface Token {
  /** Number, name, operator or parenthesis. */
  text: string;
  kind: 'operand' | 'operator' | '(' | ')';
}

const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
const isOperator = (text: string) => Object.hasOwn(PRECEDENCE, text);

export function tokenize(input: string): Parsed<Token[]> {
  const error = (message: string) => ({ ok: false as const, error: message });
  if (!input.trim()) return error('Hãy nhập một biểu thức.');
  if (input.length > EXPRESSION_MAX_LENGTH) return error(`Biểu thức dài tối đa ${EXPRESSION_MAX_LENGTH} ký tự.`);
  const tokens: Token[] = [];
  let open = 0;
  let expectOperand = true;
  for (const [text] of input.matchAll(/\d+(\.\d+)?|[A-Za-z]\w*|\S/g)) {
    if (/^\w/.test(text)) {
      if (!expectOperand) return error(`Thiếu toán tử trước "${text}".`);
      tokens.push({ text, kind: 'operand' });
      expectOperand = false;
    } else if (text === '(') {
      if (!expectOperand) return error('Thiếu toán tử trước dấu "(".');
      open++;
      tokens.push({ text, kind: '(' });
    } else if (text === ')') {
      if (open === 0) return error('Dấu ")" không có dấu "(" tương ứng.');
      if (expectOperand) return error('Thiếu toán hạng trước dấu ")".');
      open--;
      tokens.push({ text, kind: ')' });
    } else if (isOperator(text)) {
      if (expectOperand) return error(text === '-' ? 'Không hỗ trợ dấu âm đứng trước. Hãy viết (0-x).' : `Thiếu toán hạng trước "${text}".`);
      tokens.push({ text, kind: 'operator' });
      expectOperand = true;
    } else return error(`Ký tự "${text}" không hợp lệ.`);
  }
  if (expectOperand) return error('Biểu thức kết thúc khi còn thiếu toán hạng.');
  if (open > 0) return error(`Còn ${open} dấu "(" chưa đóng.`);
  return { ok: true, value: tokens };
}

export interface ConvertStep extends BaseStep {
  /** Index into the infix tokens, or -1 before the start and after the end. */
  position: number;
  action: 'start' | 'output' | 'push' | 'pop' | 'discard' | 'done';
  stack: string[];
  output: string[];
}

/** Dijkstra's shunting-yard algorithm. */
export function toPostfix(tokens: readonly Token[]): ConvertStep[] {
  const stack: string[] = [];
  const output: string[] = [];
  const steps: ConvertStep[] = [];
  const emit = (position: number, action: ConvertStep['action'], at: string, text: string) => steps.push({ position, action, at, text, stack: [...stack], output: [...output] });

  emit(-1, 'start', 'start', 'Đọc biểu thức từ trái sang phải với một stack toán tử rỗng.');
  tokens.forEach(({ text, kind }, i) => {
    if (kind === 'operand') {
      output.push(text);
      emit(i, 'output', 'operand', `${text} là toán hạng, đưa thẳng ra kết quả.`);
    } else if (kind === '(') {
      stack.push(text);
      emit(i, 'push', 'open', 'Dấu "(" mở biểu thức con, đẩy vào stack.');
    } else if (kind === ')') {
      while (stack.at(-1) !== '(') {
        const op = stack.pop()!;
        output.push(op);
        emit(i, 'pop', 'close', `Gặp ")": lấy ${op} ra kết quả cho tới khi gặp "(".`);
      }
      stack.pop();
      emit(i, 'discard', 'discard', 'Bỏ cặp ngoặc đã xử lý xong.');
    } else {
      while (stack.length && stack.at(-1) !== '(') {
        const top = stack.at(-1)!;
        const higher = PRECEDENCE[top] > PRECEDENCE[text];
        // Only ^ is right-associative: on equal precedence it stays on the stack.
        if (!higher && !(PRECEDENCE[top] === PRECEDENCE[text] && text !== '^')) break;
        stack.pop();
        output.push(top);
        emit(i, 'pop', 'precedence', `${top} ở đỉnh stack ${higher ? `ưu tiên cao hơn ${text}` : `cùng mức ưu tiên với ${text} và kết hợp trái`}, lấy ra kết quả trước.`);
      }
      stack.push(text);
      emit(i, 'push', 'operator', `Đẩy toán tử ${text} vào stack.`);
    }
  });
  while (stack.length) {
    const op = stack.pop()!;
    output.push(op);
    emit(-1, 'pop', 'drain', `Hết biểu thức, lấy ${op} còn lại trong stack ra kết quả.`);
  }
  emit(-1, 'done', 'done', `Biểu thức hậu tố: ${output.join(' ')}. Không còn cần dấu ngoặc.`);
  return steps;
}

export interface EvaluateStep extends BaseStep {
  position: number;
  stack: number[];
  /** The evaluation cannot continue, e.g. division by zero. */
  failed?: boolean;
}

export const isNumeric = (tokens: readonly Token[]) => tokens.every((t) => t.kind !== 'operand' || /^\d/.test(t.text));

/** Rounds away binary noise such as 0.30000000000000004. */
export const formatNumber = (n: number) => String(Number(n.toPrecision(10))).replace('.', ',');

export function evaluatePostfix(postfix: readonly string[]): EvaluateStep[] {
  const stack: number[] = [];
  const steps: EvaluateStep[] = [{ position: -1, at: 'start', stack: [], text: 'Đọc biểu thức hậu tố từ trái sang phải với một stack số rỗng.' }];
  for (const [i, token] of postfix.entries()) {
    if (!isOperator(token)) {
      stack.push(Number(token));
      steps.push({ position: i, at: 'number', stack: [...stack], text: `${formatNumber(Number(token))} là số, đẩy vào stack.` });
      continue;
    }
    const b = stack.pop()!;
    const a = stack.pop()!;
    const value = { '+': a + b, '-': a - b, '*': a * b, '/': a / b, '^': a ** b }[token as '+'];
    const operation = `${formatNumber(a)} ${token} ${formatNumber(b)}`;
    if (!Number.isFinite(value)) {
      steps.push({ position: i, at: 'apply', stack: [...stack, a, b], failed: true, text: `Không tính được ${operation}: ${token === '/' && b === 0 ? 'chia cho 0' : 'kết quả không phải số thực hữu hạn'}.` });
      return steps;
    }
    stack.push(value);
    steps.push({ position: i, at: 'apply', stack: [...stack], text: `Lấy hai số ở đỉnh, số lấy ra sau là vế trái: ${operation} = ${formatNumber(value)}. Đẩy lại vào stack.` });
  }
  steps.push({ position: -1, at: 'done', stack: [...stack], text: `Giá trị của biểu thức là ${formatNumber(stack[0])}.` });
  return steps;
}

export const CONVERT_CODE = annotate({
  javascript: `
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };

function toPostfix(tokens) {
  const stack = [], output = []; @@start
  for (const t of tokens) {
    if (t === '(') stack.push(t); @@open
    else if (t === ')') {
      while (stack.at(-1) !== '(') output.push(stack.pop()); @@close
      stack.pop(); @@discard
    } else if (t in PREC) {
      while (stack.length && stack.at(-1) !== '(' &&
             (PREC[stack.at(-1)] > PREC[t] ||
              (PREC[stack.at(-1)] === PREC[t] && t !== '^'))) {
        output.push(stack.pop()); @@precedence
      }
      stack.push(t); @@operator
    } else output.push(t); @@operand
  }
  while (stack.length) output.push(stack.pop()); @@drain
  return output; @@done
}`,
  python: `
PREC = {"+": 1, "-": 1, "*": 2, "/": 2, "^": 3}

def to_postfix(tokens):
    stack, output = [], [] @@start
    for t in tokens:
        if t == "(":
            stack.append(t) @@open
        elif t == ")":
            while stack[-1] != "(":
                output.append(stack.pop()) @@close
            stack.pop() @@discard
        elif t in PREC:
            while stack and stack[-1] != "(" and (
                PREC[stack[-1]] > PREC[t]
                or (PREC[stack[-1]] == PREC[t] and t != "^")
            ):
                output.append(stack.pop()) @@precedence
            stack.append(t) @@operator
        else:
            output.append(t) @@operand
    while stack:
        output.append(stack.pop()) @@drain
    return output @@done`,
});

export const EVALUATE_CODE = annotate({
  javascript: `
const APPLY = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => a / b,
  '^': (a, b) => a ** b,
};

function evaluate(postfix) {
  const stack = []; @@start
  for (const t of postfix) {
    if (t in APPLY) {
      const b = stack.pop(), a = stack.pop();
      stack.push(APPLY[t](a, b)); @@apply
    } else stack.push(Number(t)); @@number
  }
  return stack[0]; @@done
}`,
  python: `
import operator

APPLY = {"+": operator.add, "-": operator.sub, "*": operator.mul,
         "/": operator.truediv, "^": operator.pow}

def evaluate(postfix):
    stack = [] @@start
    for t in postfix:
        if t in APPLY:
            b, a = stack.pop(), stack.pop()
            stack.append(APPLY[t](a, b)) @@apply
        else:
            stack.append(float(t)) @@number
    return stack[0] @@done`,
});
