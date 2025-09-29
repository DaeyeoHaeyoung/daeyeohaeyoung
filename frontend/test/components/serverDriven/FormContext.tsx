import React, { createContext, useContext, useState, ReactNode } from 'react';
import { ImageData } from '@/components/ImagePicker';

interface FormData {
  [key: string]: any;
  images?: ImageData[];
  location?: {
    lat: number;
    lng: number;
  };
}

interface FormContextType {
  formData: FormData;
  updateField: (key: string, value: any) => void;
  setFormData: (data: FormData) => void;
  resetForm: () => void;
  clearForm: () => void;
}

const FormContext = createContext<FormContextType | undefined>(undefined);

interface FormProviderProps {
  children: ReactNode;
  initialData?: FormData;
}

export function FormProvider({
  children,
  initialData = {},
}: FormProviderProps) {
  const [formData, setFormData] = useState<FormData>(initialData);

  const updateField = (key: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const resetForm = () => {
    setFormData(initialData);
  };

  const clearForm = () => {
    setFormData({});
  };

  return (
    <FormContext.Provider
      value={{
        formData,
        updateField,
        setFormData,
        resetForm,
        clearForm,
      }}
    >
      {children}
    </FormContext.Provider>
  );
}

export function useFormContext() {
  const context = useContext(FormContext);
  if (context === undefined) {
    throw new Error('useFormContext must be used within a FormProvider');
  }
  return context;
}
