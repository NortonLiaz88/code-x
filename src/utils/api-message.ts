/** An error of axios, as much as this reads of it. */
interface ApiError {
  response?: {status?: number; data?: any};
}

const answerOf = (err: unknown) => (err as ApiError | null)?.response;

/** The API no longer has what was asked for. */
export const isGone = (err: unknown): boolean => answerOf(err)?.status === 404;

/**
 * The sentence the API wrote for the student, when it sent one: which
 * limit was reached, that the tutor is down, what is wrong with a field.
 * Undefined for any other error, whose text is for the code.
 */
export const apiMessage = (err: unknown): string | undefined => {
  const {status, data} = answerOf(err) ?? {};
  const said =
    status === 400
      ? data?.fields?.[0]?.message
      : status === 429 ||
        (status === 503 && data?.error === 'TUTOR_UNAVAILABLE')
      ? data?.message
      : undefined;
  return typeof said === 'string' && said ? said : undefined;
};
