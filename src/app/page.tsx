'use client';

import React, { useState, useEffect } from 'react';
import { questionnaireSteps } from '@/data/questions';
import { FormData } from '@/types/questionnaire';
import { validateStep } from '@/utils/validation';
import { useFormPersistence } from '@/hooks/useFormPersistence';
import ProgressIndicator from '@/components/ProgressIndicator';
import AutosaveIndicator from '@/components/AutosaveIndicator';
import FormField from '@/components/FormField';

export default function QuestionnaireForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submissionId] = useState(() => `CRM-${Date.now()}`);

  const { formData, updateFormData, autosaveState, clearSavedData, hasDraft } =
    useFormPersistence();

  const currentStepData = questionnaireSteps.find((s) => s.id === currentStep);
  const totalSteps = questionnaireSteps.length;

  // Show draft resume dialog
  useEffect(() => {
    if (hasDraft() && !isSubmitted) {
      const resume = confirm('لديك مسودة محفوظة. هل ترغب في استكمالها؟');
      if (!resume) {
        clearSavedData();
      }
    }
  }, []);

  const handleNext = () => {
    if (!currentStepData) return;

    // Skip validation - allow moving forward without filling fields
    // const stepErrors = validateStep(currentStepData.questions, formData);
    // setErrors(stepErrors);

    // if (Object.keys(stepErrors).length > 0) {
    //   setShowErrors(true);
    //   // Focus on first error
    //   const firstErrorField = document.getElementById(
    //     `field-${Object.keys(stepErrors)[0]}`
    //   );
    //   firstErrorField?.focus();
    //   return;
    // }

    setShowErrors(false);
    setCompletedSteps((prev) => new Set([...prev, currentStep]));

    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setIsReviewMode(true);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setShowErrors(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStepClick = (step: number) => {
    setCurrentStep(step);
    setShowErrors(false);
    setIsReviewMode(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    // Skip validation - allow submission without filling all fields
    // let hasErrors = false;
    // questionnaireSteps.forEach((step) => {
    //   const stepErrors = validateStep(step.questions, formData);
    //   if (Object.keys(stepErrors).length > 0) {
    //     hasErrors = true;
    //   }
    // });

    // if (hasErrors) {
    //   alert('يرجى إكمال جميع الحقول المطلوبة');
    //   setIsReviewMode(false);
    //   setCurrentStep(1);
    //   return;
    // }

    // Save to database
    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          submissionId,
          formData,
        }),
      });

      const data = await response.json();
      if (!data.success) {
        console.error('Failed to save submission:', data.error);
        alert('حدث خطأ أثناء حفظ البيانات، لكن يمكنك تحميلها يدوياً');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      alert('حدث خطأ أثناء حفظ البيانات، لكن يمكنك تحميلها يدوياً');
    }

    setIsSubmitted(true);
    clearSavedData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exportAsJSON = () => {
    const dataStr = JSON.stringify(formData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `questionnaire-${submissionId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportAsCSV = () => {
    const rows = [['السؤال', 'الإجابة']];
    
    questionnaireSteps.forEach((step) => {
      step.questions.forEach((question) => {
        const value = formData[question.id];
        const answer = Array.isArray(value)
          ? value.join(', ')
          : value?.toString() || '';
        rows.push([question.text, answer]);
      });
    });

    const csvContent = rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const dataBlob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `questionnaire-${submissionId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Check if question should be shown based on dependencies
  const shouldShowQuestion = (question: any) => {
    if (!question.dependsOn) return true;

    const dependentValue = formData[question.dependsOn.questionId];
    const requiredValue = question.dependsOn.value;

    if (Array.isArray(requiredValue)) {
      return requiredValue.some((val) =>
        Array.isArray(dependentValue)
          ? dependentValue.includes(val)
          : dependentValue === val
      );
    }

    return dependentValue === requiredValue;
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-accent text-white flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-gray-800 rounded-2xl shadow-2xl p-8 md:p-12 text-center animate-fade-in">
          <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-10 h-10 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          
          <h1 className="text-3xl font-bold mb-4">تم إرسال الاستبيان بنجاح!</h1>
          <p className="text-gray-300 mb-2">شكراً لك على إكمال الاستبيان</p>
          <p className="text-primary-light font-mono text-lg mb-8">
            رقم المرجع: {submissionId}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={exportAsJSON}
              className="px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-accent"
            >
              تحميل JSON
            </button>
            <button
              onClick={exportAsCSV}
              className="px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-accent"
            >
              تحميل CSV
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <button
              onClick={() => {
                setIsSubmitted(false);
                setCurrentStep(1);
                setCompletedSteps(new Set());
              }}
              className="px-6 py-3 text-gray-400 hover:text-white transition-colors"
            >
              إنشاء استبيان جديد
            </button>
            <button
              onClick={() => window.location.href = '/submissions'}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all"
            >
              عرض الاستبيانات السابقة
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isReviewMode) {
    return (
      <div className="min-h-screen bg-accent">
        <ProgressIndicator
          currentStep={totalSteps + 1}
          totalSteps={totalSteps + 1}
          onStepClick={handleStepClick}
          completedSteps={completedSteps}
        />

        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-8">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
              مراجعة الإجابات
            </h2>
            <p className="text-gray-300 mb-8">
              يرجى مراجعة إجاباتك قبل الإرسال النهائي
            </p>

            <div className="space-y-8">
              {questionnaireSteps.map((step) => (
                <div key={step.id} className="border-b border-gray-700 pb-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-primary-light">
                      {step.title}
                    </h3>
                    <button
                      onClick={() => handleStepClick(step.id)}
                      className="text-sm text-primary hover:text-primary-light transition-colors focus:outline-none focus:underline"
                      aria-label={`تعديل ${step.title}`}
                    >
                      تعديل
                    </button>
                  </div>

                  <div className="space-y-4">
                    {step.questions.map((question) => {
                      if (!shouldShowQuestion(question)) return null;

                      const value = formData[question.id];
                      
                      let displayValue: string | React.ReactNode;
                      
                      if (question.type === 'dynamic-url') {
                        // Special handling for dynamic URLs
                        const urls = Array.isArray(value) ? value : value ? [value as string] : [];
                        displayValue = urls.length > 0 ? (
                          <div className="space-y-2">
                            {urls.map((url, index) => (
                              <a
                                key={index}
                                href={url as string}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block text-primary hover:text-primary-light underline break-all"
                              >
                                {url}
                              </a>
                            ))}
                          </div>
                        ) : 'لم يتم الإجابة';
                      } else if (question.type === 'textarea') {
                        // Preserve line breaks for textarea
                        displayValue = value ? (
                          <span className="whitespace-pre-wrap">{value.toString()}</span>
                        ) : 'لم يتم الإجابة';
                      } else {
                        // Default handling for other types
                        displayValue = Array.isArray(value)
                          ? value
                              .map(
                                (v) =>
                                  question.options?.find((o) => o.value === v)
                                    ?.label || v
                              )
                              .join('، ')
                          : question.options?.find((o) => o.value === value)
                              ?.label || value?.toString() || 'لم يتم الإجابة';
                      }

                      return (
                        <div key={question.id} className="bg-gray-900/50 rounded-lg p-4">
                          <p className="text-sm text-gray-400 mb-1">
                            {question.text}
                          </p>
                          <p className="text-white font-medium">{displayValue}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              <button
                onClick={() => setIsReviewMode(false)}
                className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                رجوع
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-accent"
              >
                إرسال الاستبيان
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-accent">
      <ProgressIndicator
        currentStep={currentStep}
        totalSteps={totalSteps}
        onStepClick={handleStepClick}
        completedSteps={completedSteps}
      />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-8 animate-slide-up">
          {/* Header */}
          <div className="mb-8">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
                  {currentStepData?.title}
                </h2>
                {currentStepData?.description && (
                  <p className="text-gray-300">{currentStepData.description}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <button
                  onClick={() => window.location.href = '/submissions'}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg font-medium transition-all whitespace-nowrap"
                  title="عرض الاستبيانات السابقة"
                >
                  📋 الاستبيانات السابقة
                </button>
                <AutosaveIndicator autosaveState={autosaveState} />
              </div>
            </div>
          </div>

          {/* Questions */}
          <div className="space-y-6 mb-8">
            {currentStepData?.questions.map((question) => {
              if (!shouldShowQuestion(question)) return null;

              return (
                <FormField
                  key={question.id}
                  question={question}
                  value={formData[question.id]}
                  onChange={(value) => updateFormData(question.id, value)}
                  error={errors[question.id]}
                  showError={showErrors}
                />
              );
            })}
          </div>

          {/* Navigation */}
          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-700">
            {currentStep > 1 && (
              <button
                onClick={handlePrevious}
                className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                السابق
              </button>
            )}
            <button
              onClick={handleNext}
              className={`flex-1 px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-accent ${
                currentStep === 1 ? 'w-full' : ''
              }`}
            >
              {currentStep === totalSteps ? 'المراجعة النهائية' : 'التالي'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
