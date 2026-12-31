import {createContext, useContext, useRef, useState} from 'react';

import React from 'react';
import {CourseLevel, Language} from '../../../enums';
import {Course} from '../../../models/course';
import api from '../../../services/api';
import {ProfileResponseDTO} from '../../../models/profile';
import {setAnimationsPreference} from '../../../hooks/useMotion';
import {setFeedbackPreferences} from '../../../hooks/useFeedback';
import {withLessonFinished} from '../utils/path';

interface HomeProviderProps {
  children: React.ReactNode;
}

/**
 * How the last load of the student's course went. `noCourse` is the API
 * saying the student has no active course (404).
 */
export type CourseStatus = 'idle' | 'loading' | 'ready' | 'failed' | 'noCourse';

interface HomeContextData {
  /**
   * The last course that loaded. It stays while a refresh runs or fails,
   * so `courseStatus` can be `failed` with a course still here.
   */
  course: Course | null;
  courseStatus: CourseStatus;
  profile: ProfileResponseDTO | null;
  loading: boolean;
  /**
   * Loads the student's course and returns it, or null when it fails;
   * `courseStatus` then says how it failed.
   */
  fetchCourses: () => Promise<Course | null>;
  /**
   * Makes another course the student's active one. The new course is in
   * `course` as soon as this resolves; it rejects when the API refuses.
   */
  chooseCourse: (language: Language, level: CourseLevel) => Promise<Course>;
  /**
   * Counts a lesson as finished in `course` at once, so the path and the
   * result screen know the next lesson, then loads the course again in
   * the background.
   */
  finishLesson: (activityId: number) => void;
  fetchProfile: () => Promise<void>;
}

const isNotFound = (error: unknown) =>
  (error as {response?: {status?: number}} | null)?.response?.status === 404;

export const HomeContext = createContext<HomeContextData | null>(null);

const HomeProvider: React.FC<HomeProviderProps> = ({children}) => {
  const [course, setCourses] = useState<Course | null>(null);
  const [profile, setProfile] = useState<ProfileResponseDTO | null>(null);
  const [courseStatus, setCourseStatus] = useState<CourseStatus>('idle');
  const [loading, setLoading] = useState(false);
  // Only the latest course request may change the course: a slow refresh
  // must not bring back the course the student just left.
  const courseRequest = useRef(0);

  // Stable, so screens can list them as effect dependencies.
  const fetchCourses = React.useCallback(async () => {
    const request = ++courseRequest.current;
    const latest = () => request === courseRequest.current;
    try {
      setLoading(true);
      setCourseStatus('loading');
      const response = await api.get<Course>('/courses/active');
      if (latest()) {
        setCourses(response.data);
        setCourseStatus('ready');
      }
      return response.data;
    } catch (error) {
      if (latest()) {
        if (isNotFound(error)) {
          setCourses(null);
          setCourseStatus('noCourse');
        } else {
          setCourseStatus('failed');
        }
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const chooseCourse = React.useCallback(
    async (language: Language, level: CourseLevel) => {
      const {data} = await api.put<Course>('/courses/active', {
        language,
        level,
      });
      if (!data || typeof data.language !== 'string') {
        throw new Error('Unexpected course');
      }
      // Counted after the answer, so it also beats a refresh that began
      // while it was on its way.
      courseRequest.current += 1;
      setCourses(data);
      setCourseStatus('ready');
      return data;
    },
    [],
  );

  const finishLesson = React.useCallback(
    (activityId: number) => {
      setCourses(current => current && withLessonFinished(current, activityId));
      // Its answer replaces what was worked out here, whatever it says.
      fetchCourses();
    },
    [fetchCourses],
  );

  const fetchProfile = React.useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/profile/me');
      setProfile(response.data);
      setAnimationsPreference(response.data?.userPreference?.chatAnimation);
      setFeedbackPreferences({
        soundEffects: response.data?.userPreference?.soundEffects,
        hapticFeedback: response.data?.userPreference?.vibration,
      });
    } catch {
      // The screens that need the profile show their own empty state.
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <HomeContext.Provider
      value={{
        fetchCourses,
        chooseCourse,
        finishLesson,
        fetchProfile,
        course,
        courseStatus,
        profile,
        loading,
      }}>
      {children}
    </HomeContext.Provider>
  );
};

function useHome(): HomeContextData {
  const context = useContext(HomeContext);
  if (!context) {
    throw new Error('useHome must be used within an AudioProvider');
  }
  return context;
}

export {HomeProvider, useHome};
