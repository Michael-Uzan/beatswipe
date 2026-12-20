// Only the cause's name and code: driver messages can carry hosts or credentials.
function describeCause(cause: Error): string {
  const code = 'code' in cause ? cause.code : undefined;
  const hasCode = typeof code === 'string' || typeof code === 'number';
  const detail = hasCode ? `${cause.name}: ${String(code)}` : cause.name;

  return ` [${detail}]`;
}

export function describeError(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }
  let causeText = '';
  for (let cause = error.cause; cause instanceof Error; cause = cause.cause) {
    causeText += describeCause(cause);
  }

  return `${error.message}${causeText}`;
}
