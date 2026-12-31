import {AxiosError} from 'axios';

import {t} from '../../../i18n';
import {BaseFormError, FieldError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import api from '../../../services/api';
import {apiMessage} from '../../../utils/api-message';
import {ProblemContext, ProblemKind} from '../models';
import {DeviceDetails} from '../utils/device';

/** Everything that leaves the phone with a report, and nothing else. */
export interface ProblemReport extends DeviceDetails {
  kind: ProblemKind;
  text?: string;
  screen: ProblemContext['screen'];
  lessonId?: string;
  lessonVersion?: number;
}

/**
 * What goes to the API for this form, on this screen, from this phone.
 * The screen lists the same things before the student sends them.
 */
export const reportOf = (
  kind: ProblemKind,
  text: string,
  {screen, lesson}: ProblemContext,
  device: DeviceDetails,
): ProblemReport => {
  const report: ProblemReport = {kind, screen};
  if (text.trim()) {
    report.text = text.trim();
  }
  if (lesson) {
    report.lessonId = lesson.referenceId;
    if (lesson.recordId && lesson.version) {
      report.lessonVersion = lesson.version;
    }
  }
  return {...report, ...device};
};

const FORM_FIELDS = ['kind', 'text'];

/** Turns an API failure into something the form can show. */
const formError = (err: unknown): Error => {
  if (!(err instanceof AxiosError)) {
    return err instanceof Error ? err : new Error(String(err));
  }
  if (!err.response) {
    return new ConnectionError(t('common.noConnection'), t('report.offline'));
  }
  const {status, data} = err.response;
  const fields: FieldError[] = (data?.fields ?? []).filter(
    (field: FieldError) => FORM_FIELDS.includes(field.field),
  );
  if (status === 400 && fields.length) {
    return new BaseFormError(
      t('report.failedTitle'),
      fields[0].message,
      status,
      fields,
    );
  }
  // A limit was reached: the API wrote the sentence for the student.
  return new BaseFormError(
    t('report.failedTitle'),
    (status === 429 && apiMessage(err)) || t('report.failed'),
    status ?? 500,
    [],
  );
};

/** Sends the report and answers with its number. */
export const sendProblemReport = async (
  report: ProblemReport,
): Promise<number> => {
  try {
    const {data} = await api.post<{id: number}>('/problem-reports', report);
    if (typeof data?.id !== 'number') {
      throw new Error('Unexpected problem report answer');
    }
    return data.id;
  } catch (err) {
    throw formError(err);
  }
};
