import { useState, useEffect, useCallback } from 'react';
import { FormData, AutosaveState } from '@/types/questionnaire';

const STORAGE_KEY = 'crm_questionnaire_draft';
const AUTOSAVE_DELAY = 2000; // 2 seconds

export function useFormPersistence() {
  const [formData, setFormData] = useState<FormData>({});
  const [autosaveState, setAutosaveState] = useState<AutosaveState>({
    status: 'idle',
  });
  const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          setFormData(JSON.parse(saved));
        }
      } catch (error) {
        console.error('Error loading saved data:', error);
      }
    }
  }, []);

  // Autosave to localStorage
  const saveToStorage = useCallback((data: FormData) => {
    try {
      setAutosaveState({ status: 'saving' });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setAutosaveState({
        status: 'saved',
        lastSaved: new Date(),
      });
      
      // Reset to idle after 3 seconds
      setTimeout(() => {
        setAutosaveState(prev => ({ ...prev, status: 'idle' }));
      }, 3000);
    } catch (error) {
      console.error('Error saving data:', error);
      setAutosaveState({ status: 'error' });
    }
  }, []);

  // Update form data with debounced autosave
  const updateFormData = useCallback(
    (key: string, value: string | string[] | number | boolean) => {
      const newData = { ...formData, [key]: value };
      setFormData(newData);

      // Clear existing timeout
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }

      // Set new timeout for autosave
      const timeout = setTimeout(() => {
        saveToStorage(newData);
      }, AUTOSAVE_DELAY);

      setSaveTimeout(timeout);
    },
    [formData, saveTimeout, saveToStorage]
  );

  // Clear saved data
  const clearSavedData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      setFormData({});
      setAutosaveState({ status: 'idle' });
    } catch (error) {
      console.error('Error clearing data:', error);
    }
  }, []);

  // Check if draft exists
  const hasDraft = useCallback(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(STORAGE_KEY) !== null;
    }
    return false;
  }, []);

  return {
    formData,
    updateFormData,
    autosaveState,
    clearSavedData,
    hasDraft,
  };
}
