export type FieldType = 
  | 'text' 
  | 'number' 
  | 'email' 
  | 'tel' 
  | 'textarea' 
  | 'radio' 
  | 'checkbox' 
  | 'select'
  | 'multiselect'
  | 'dynamic-url';

export interface QuestionOption {
  value: string;
  label: string;
}

export interface Question {
  id: string;
  text: string;
  type: FieldType;
  required?: boolean;
  options?: QuestionOption[];
  placeholder?: string;
  validation?: {
    pattern?: RegExp;
    message?: string;
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
  };
  helpText?: string;
  dependsOn?: {
    questionId: string;
    value: string | string[];
  };
}

export interface Step {
  id: number;
  title: string;
  description?: string;
  questions: Question[];
}

export interface FormData {
  [key: string]: string | string[] | number | boolean;
}

export interface AutosaveState {
  status: 'idle' | 'saving' | 'saved' | 'error';
  lastSaved?: Date;
}
