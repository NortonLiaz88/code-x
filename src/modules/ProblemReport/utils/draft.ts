import {ProblemContext, ProblemForm} from '../models';

// What the student chose and wrote in "Relatar um problema" and hasn't
// sent yet, for each lesson and for the rest of the app: words about one
// lesson never appear in the report of another. In memory only: it survives
// leaving the screen and a failed send, and is gone when the app closes.
// Nothing is written to the phone.
const drafts = new Map<string, ProblemForm>();
// Whose they are.
let writer: number | undefined;

const placeOf = ({lesson}: ProblemContext) => lesson?.referenceId ?? '';

export const readDraft = (context: ProblemContext): ProblemForm =>
  drafts.get(placeOf(context)) ?? {kind: null, text: ''};

export const keepDraft = (context: ProblemContext, form: ProblemForm) => {
  drafts.set(placeOf(context), {
    kind: form.kind ?? null,
    text: form.text ?? '',
  });
};

/** After the report was sent. */
export const forgetDraft = (context: ProblemContext) => {
  drafts.delete(placeOf(context));
};

/** When the student signs out. */
export const forgetDrafts = () => drafts.clear();

/**
 * When a student signs in. After a session the API ended, the same student
 * finds their drafts; another one on the same phone never sees them.
 */
export const draftsBelongTo = (userId: number | undefined) => {
  if (userId !== writer) {
    forgetDrafts();
  }
  writer = userId;
};
