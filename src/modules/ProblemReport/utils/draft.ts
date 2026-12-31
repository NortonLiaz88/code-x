import {ProblemContext, ProblemForm} from '../models';

// What the student chose and wrote in "Relatar um problema" and hasn't
// sent yet, for each lesson and for the rest of the app: words about one
// lesson never appear in the report of another. In memory only: it survives
// leaving the screen and a failed send, and is gone when the app closes.
// Nothing is written to the phone.
const drafts = new Map<string, ProblemForm>();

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
