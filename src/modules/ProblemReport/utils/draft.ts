import {ProblemForm} from '../models';

// What the student chose and wrote in "Relatar um problema" and hasn't
// sent yet. In memory only: it survives leaving the screen and a failed
// send, and is gone when the app closes. Nothing is written to the phone.
const EMPTY: ProblemForm = {kind: null, text: ''};

let draft: ProblemForm = EMPTY;

export const readDraft = (): ProblemForm => ({...draft});

export const keepDraft = (form: ProblemForm) => {
  draft = {kind: form.kind ?? null, text: form.text ?? ''};
};

/** After the report was sent, and when the student signs out. */
export const forgetDraft = () => {
  draft = EMPTY;
};
