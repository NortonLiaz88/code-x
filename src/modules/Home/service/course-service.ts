import api from '../../../services/api';
import {CourseSummary} from '../../../models/course';

/** Every course, with how far this student is in each. */
export async function fetchCourseList(): Promise<CourseSummary[]> {
  const {data} = await api.get<CourseSummary[]>('/courses');
  if (!Array.isArray(data)) {
    throw new Error('Unexpected course list');
  }
  return data;
}
