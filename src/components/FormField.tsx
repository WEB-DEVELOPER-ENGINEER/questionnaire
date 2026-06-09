'use client';

import React, { useState, useEffect } from 'react';
import { Question } from '@/types/questionnaire';
import { validateField } from '@/utils/validation';

interface FormFieldProps {
  question: Question;
  value: string | string[] | number | boolean | undefined;
  onChange: (value: string | string[] | number | boolean) => void;
  error?: string;
  showError?: boolean;
}

export default function FormField({
  question,
  value,
  onChange,
  error,
  showError = false,
}: FormFieldProps) {
  const [touched, setTouched] = useState(false);
  const [localError, setLocalError] = useState<string | undefined>(error);

  useEffect(() => {
    setLocalError(error);
  }, [error]);

  const handleBlur = () => {
    setTouched(true);
    const validation = validateField(question, value);
    if (!validation.isValid) {
      setLocalError(validation.error);
    } else {
      setLocalError(undefined);
    }
  };

  const handleChange = (newValue: string | string[] | number | boolean) => {
    onChange(newValue);
    if (touched) {
      const validation = validateField(question, newValue);
      setLocalError(validation.isValid ? undefined : validation.error);
    }
  };

  const showErrorMessage = (showError || touched) && localError;
  const inputId = `field-${question.id}`;
  const errorId = `error-${question.id}`;

  const baseInputClasses = `
    w-full px-4 py-3 rounded-lg border-2 transition-all duration-200
    bg-gray-800 text-white placeholder-gray-500
    focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary
    ${showErrorMessage ? 'border-red-500' : 'border-gray-700 hover:border-primary/50'}
  `;

  if (question.type === 'textarea') {
    return (
      <div className="space-y-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-white">
          {question.text}
        </label>
        {question.helpText && (
          <p className="text-sm text-gray-400">{question.helpText}</p>
        )}
        <textarea
          id={inputId}
          value={(value as string) || ''}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          placeholder={question.placeholder}
          rows={4}
          className={baseInputClasses}
          aria-required={question.required}
          aria-invalid={showErrorMessage ? true : undefined}
          aria-describedby={showErrorMessage ? errorId : undefined}
        />
        {showErrorMessage && (
          <p id={errorId} className="text-sm text-red-500 flex items-center gap-1 animate-slide-down" role="alert">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            {localError}
          </p>
        )}
      </div>
    );
  }

  if (question.type === 'radio') {
    return (
      <div className="space-y-3">
        <fieldset>
          <legend className="block text-sm font-medium text-white mb-3">
            {question.text}
          </legend>
          {question.helpText && (
            <p className="text-sm text-gray-400 mb-3">{question.helpText}</p>
          )}
          <div className="space-y-2">
            {question.options?.map((option) => (
              <label
                key={option.value}
                className={`
                  flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
                  ${
                    value === option.value
                      ? 'bg-primary/20 border-primary'
                      : 'bg-gray-800 border-gray-700 hover:border-primary/50 hover:bg-gray-750'
                  }
                `}
              >
                <input
                  type="radio"
                  name={question.id}
                  value={option.value}
                  checked={value === option.value}
                  onChange={(e) => handleChange(e.target.value)}
                  onBlur={handleBlur}
                  className="w-5 h-5 text-primary focus:ring-primary focus:ring-offset-accent border-gray-600"
                  aria-required={question.required}
                />
                <span className="mr-3 text-white">{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {showErrorMessage && (
          <p id={errorId} className="text-sm text-red-500 flex items-center gap-1 animate-slide-down" role="alert">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            {localError}
          </p>
        )}
      </div>
    );
  }

  if (question.type === 'dynamic-url') {
    const arrayValue = Array.isArray(value) ? value : value ? [value as string] : [''];

    const handleUrlChange = (index: number, newUrl: string) => {
      const newUrls = [...arrayValue];
      newUrls[index] = newUrl;
      handleChange(newUrls.filter(url => url.trim() !== ''));
    };

    const handleAddUrl = () => {
      handleChange([...arrayValue, '']);
    };

    const handleRemoveUrl = (index: number) => {
      const newUrls = arrayValue.filter((_, i) => i !== index);
      handleChange(newUrls.length > 0 ? newUrls : ['']);
    };

    return (
      <div className="space-y-3">
        <label className="block text-sm font-medium text-white">
          {question.text}
        </label>
        {question.helpText && (
          <p className="text-sm text-gray-400">{question.helpText}</p>
        )}
        <div className="space-y-3">
          {arrayValue.map((url, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="url"
                value={url}
                onChange={(e) => handleUrlChange(index, e.target.value)}
                onBlur={handleBlur}
                placeholder={question.placeholder || 'https://docs.google.com/spreadsheets/d/...'}
                className={baseInputClasses + ' flex-1'}
                aria-label={`رابط ${index + 1}`}
              />
              {arrayValue.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveUrl(index)}
                  className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                  aria-label="حذف الرابط"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-light text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          إضافة رابط آخر
        </button>
        {showErrorMessage && (
          <p id={errorId} className="text-sm text-red-500 flex items-center gap-1 animate-slide-down" role="alert">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            {localError}
          </p>
        )}
      </div>
    );
  }

  if (question.type === 'checkbox') {
    const arrayValue = Array.isArray(value) ? value : [];

    return (
      <div className="space-y-3">
        <fieldset>
          <legend className="block text-sm font-medium text-white mb-3">
            {question.text}
          </legend>
          {question.helpText && (
            <p className="text-sm text-gray-400 mb-3">{question.helpText}</p>
          )}
          <div className="space-y-2">
            {question.options?.map((option) => {
              const isChecked = arrayValue.includes(option.value);
              return (
                <label
                  key={option.value}
                  className={`
                    flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
                    ${
                      isChecked
                        ? 'bg-primary/20 border-primary'
                        : 'bg-gray-800 border-gray-700 hover:border-primary/50 hover:bg-gray-750'
                    }
                  `}
                >
                  <input
                    type="checkbox"
                    value={option.value}
                    checked={isChecked}
                    onChange={(e) => {
                      const newValue = e.target.checked
                        ? [...arrayValue, option.value]
                        : arrayValue.filter((v) => v !== option.value);
                      handleChange(newValue);
                    }}
                    onBlur={handleBlur}
                    className="w-5 h-5 text-primary focus:ring-primary focus:ring-offset-accent border-gray-600 rounded"
                    aria-required={question.required}
                  />
                  <span className="mr-3 text-white">{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {showErrorMessage && (
          <p id={errorId} className="text-sm text-red-500 flex items-center gap-1 animate-slide-down" role="alert">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            {localError}
          </p>
        )}
      </div>
    );
  }

  // Default input types: text, number, email, tel
  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-sm font-medium text-white">
        {question.text}
      </label>
      {question.helpText && (
        <p className="text-sm text-gray-400">{question.helpText}</p>
      )}
      <input
        id={inputId}
        type={question.type}
        value={(value as string | number) || ''}
        onChange={(e) =>
          handleChange(
            question.type === 'number' ? Number(e.target.value) : e.target.value
          )
        }
        onBlur={handleBlur}
        placeholder={question.placeholder}
        className={baseInputClasses}
        aria-required={question.required}
        aria-invalid={showErrorMessage ? true : undefined}
        aria-describedby={showErrorMessage ? errorId : undefined}
        min={question.validation?.min}
        max={question.validation?.max}
        minLength={question.validation?.minLength}
        maxLength={question.validation?.maxLength}
      />
      {showErrorMessage && (
        <p id={errorId} className="text-sm text-red-500 flex items-center gap-1 animate-slide-down" role="alert">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {localError}
        </p>
      )}
    </div>
  );
}
