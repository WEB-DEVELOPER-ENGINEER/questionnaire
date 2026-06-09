import { Question } from '@/types/questionnaire';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export function validateField(
  question: Question,
  value: string | string[] | number | boolean | undefined
): ValidationResult {
  // All fields are optional now - skip required validation
  // if (question.required) {
  //   if (value === undefined || value === null || value === '') {
  //     return {
  //       isValid: false,
  //       error: 'هذا الحقل مطلوب',
  //     };
  //   }

  //   if (Array.isArray(value) && value.length === 0) {
  //     return {
  //       isValid: false,
  //       error: 'يجب اختيار خيار واحد على الأقل',
  //     };
  //   }
  // }

  // If empty, it's valid (all fields are optional)
  if (!value || (Array.isArray(value) && value.length === 0)) {
    return { isValid: true };
  }

  // Type-specific validation
  if (question.type === 'email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (typeof value === 'string' && !emailRegex.test(value)) {
      return {
        isValid: false,
        error: 'البريد الإلكتروني غير صحيح',
      };
    }
  }

  if (question.type === 'tel') {
    // E.164 format validation (simplified)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (typeof value === 'string' && !phoneRegex.test(value.replace(/[\s-]/g, ''))) {
      return {
        isValid: false,
        error: 'رقم الهاتف غير صحيح (يفضل استخدام صيغة +966xxxxxxxxx)',
      };
    }
  }

  if (question.type === 'number') {
    const numValue = Number(value);
    
    if (isNaN(numValue)) {
      return {
        isValid: false,
        error: 'يجب إدخال رقم صحيح',
      };
    }

    if (question.validation?.min !== undefined && numValue < question.validation.min) {
      return {
        isValid: false,
        error: `القيمة يجب أن تكون ${question.validation.min} أو أكثر`,
      };
    }

    if (question.validation?.max !== undefined && numValue > question.validation.max) {
      return {
        isValid: false,
        error: `القيمة يجب أن تكون ${question.validation.max} أو أقل`,
      };
    }
  }

  if (typeof value === 'string') {
    if (question.validation?.minLength && value.length < question.validation.minLength) {
      return {
        isValid: false,
        error: `يجب أن يكون النص ${question.validation.minLength} حرف على الأقل`,
      };
    }

    if (question.validation?.maxLength && value.length > question.validation.maxLength) {
      return {
        isValid: false,
        error: `يجب أن لا يتجاوز النص ${question.validation.maxLength} حرف`,
      };
    }

    if (question.validation?.pattern && !question.validation.pattern.test(value)) {
      return {
        isValid: false,
        error: question.validation.message || 'القيمة غير صحيحة',
      };
    }
  }

  return { isValid: true };
}

export function validateStep(
  questions: Question[],
  formData: Record<string, any>
): Record<string, string> {
  const errors: Record<string, string> = {};

  questions.forEach((question) => {
    // Check if question should be shown based on dependencies
    if (question.dependsOn) {
      const dependentValue = formData[question.dependsOn.questionId];
      const requiredValue = question.dependsOn.value;

      if (Array.isArray(requiredValue)) {
        const hasMatch = requiredValue.some((val) =>
          Array.isArray(dependentValue)
            ? dependentValue.includes(val)
            : dependentValue === val
        );
        if (!hasMatch) {
          return; // Skip validation for this question
        }
      } else if (dependentValue !== requiredValue) {
        return; // Skip validation for this question
      }
    }

    const result = validateField(question, formData[question.id]);
    if (!result.isValid && result.error) {
      errors[question.id] = result.error;
    }
  });

  return errors;
}
