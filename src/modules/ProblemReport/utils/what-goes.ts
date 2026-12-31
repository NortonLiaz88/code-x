import {t} from '../../../i18n';
import {Activity} from '../../../models/course';
import {ProblemContext, ReportedLesson} from '../models';
import {ProblemReport} from '../service/problem-report-service';
import {DeviceDetails} from './device';

/** One thing that leaves the phone with a report, in words. */
export interface Attached {
  /** The field of the report it is. `account` is the sign-in itself. */
  field: keyof ProblemReport | 'account';
  line: string;
}

const lessonLine = ({recordId, version, name}: ReportedLesson) =>
  recordId && version
    ? t('report.goes.lesson', {id: recordId, version})
    : t('report.goes.lessonNamed', {name});

/**
 * Everything that goes with a report besides what the student chose and
 * wrote, one line each, for the screen to list before sending. What the
 * phone doesn't know has no line, and is not sent.
 */
export const whatGoes = (
  {screen, lesson}: ProblemContext,
  device: DeviceDetails,
): Attached[] => {
  const lines: (Attached | false | undefined)[] = [
    {
      field: 'screen',
      line: t('report.goes.screen', {screen: t(`report.screens.${screen}`)}),
    },
    lesson && {field: 'lessonId', line: lessonLine(lesson)},
    !!device.appVersion && {
      field: 'appVersion',
      line: t('report.goes.app', {version: device.appVersion}),
    },
    !!device.androidVersion && {
      field: 'androidVersion',
      line: t('report.goes.android', {version: device.androidVersion}),
    },
    !!device.deviceModel && {
      field: 'deviceModel',
      line: t('report.goes.model', {model: device.deviceModel}),
    },
    {field: 'account', line: t('report.goes.account')},
  ];
  return lines.filter((line): line is Attached => !!line);
};

/** A report opened in a lesson: on it, or on the message in its place. */
export const lessonProblem = (
  activity: Pick<Activity, 'referenceId' | 'name'> | undefined,
  lesson: {recordId?: unknown; recordVersion?: unknown} | null,
  shown: boolean,
): ProblemContext => {
  const screen = shown ? 'lesson' : 'lesson_not_loaded';
  if (!activity?.referenceId) {
    return {screen};
  }
  const {recordId, recordVersion} = lesson ?? {};
  const known =
    typeof recordId === 'string' &&
    !!recordId &&
    Number.isInteger(recordVersion) &&
    (recordVersion as number) >= 1;
  return {
    screen,
    lesson: {
      referenceId: activity.referenceId,
      name: activity.name,
      ...(known && {recordId, version: recordVersion as number}),
    },
  };
};
