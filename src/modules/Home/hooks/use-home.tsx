import {createContext, useContext, useState} from 'react';

import React from 'react';
import {Course} from '../../../models/course';
import api from '../../../services/api';
import {ProfileResponseDTO} from '../../../models/profile';
import {setAnimationsPreference} from '../../../hooks/useMotion';
import {setFeedbackPreferences} from '../../../hooks/useFeedback';

interface HomeProviderProps {
  children: React.ReactNode;
}

interface HomeContextData {
  course: Course | null;
  profile: ProfileResponseDTO | null;
  loading: boolean;
  fetchCourses: () => Promise<void>;
  fetchProfile: () => Promise<void>;
}

export const HomeContext = createContext<HomeContextData | null>(null);

const HomeProvider: React.FC<HomeProviderProps> = ({children}) => {
  const [course, setCourses] = useState<Course | null>(null);
  const [profile, setProfile] = useState<ProfileResponseDTO | null>(null);
  const [loading, setLoading] = useState(false);

  // Stable, so screens can list them as effect dependencies.
  const fetchCourses = React.useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/courses/active');
      console.log('Courses', response.data);
      setCourses(response.data);
    } catch (error) {
      console.log('Error fetching courses', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProfile = React.useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/profile/me');
      console.log('Profile', response.data);
      setProfile(response.data);
      setAnimationsPreference(response.data?.userPreference?.chatAnimation);
      setFeedbackPreferences({
        soundEffects: response.data?.userPreference?.soundEffects,
        hapticFeedback: response.data?.userPreference?.vibration,
      });
    } catch (error) {
      console.log('Error fetching profile', error);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <HomeContext.Provider
      value={{
        fetchCourses,
        fetchProfile,
        course,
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
