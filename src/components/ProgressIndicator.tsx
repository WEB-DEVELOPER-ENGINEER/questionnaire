'use client';

import React from 'react';

interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
  onStepClick: (step: number) => void;
  completedSteps: Set<number>;
}

export default function ProgressIndicator({
  currentStep,
  totalSteps,
  onStepClick,
  completedSteps,
}: ProgressIndicatorProps) {
  const percentage = Math.round((currentStep / totalSteps) * 100);

  return (
    <div
      className="sticky top-0 z-50 bg-accent border-b border-primary/20 shadow-lg"
      role="navigation"
      aria-label="تقدم الاستبيان"
    >
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-white">
              الخطوة {currentStep} من {totalSteps}
            </span>
            <span className="text-sm font-medium text-primary-light">
              {percentage}% مكتمل
            </span>
          </div>
          <div
            className="h-2 bg-gray-700 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`تقدم الاستبيان ${percentage}%`}
          >
            <div
              className="h-full bg-gradient-to-r from-primary to-primary-light transition-all duration-500 ease-out"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {/* Step Indicators - Hidden on mobile, visible on tablet+ */}
        <div className="hidden md:flex gap-2 overflow-x-auto pb-2">
          {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => {
            const isCompleted = completedSteps.has(step);
            const isCurrent = step === currentStep;
            const isAccessible = step <= currentStep || isCompleted;

            return (
              <button
                key={step}
                onClick={() => isAccessible && onStepClick(step)}
                disabled={!isAccessible}
                className={`
                  flex-shrink-0 w-10 h-10 rounded-full font-medium text-sm
                  transition-all duration-200 transform hover:scale-110
                  focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-accent
                  ${
                    isCurrent
                      ? 'bg-primary text-white ring-2 ring-primary-light'
                      : isCompleted
                      ? 'bg-primary-dark text-white hover:bg-primary'
                      : isAccessible
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  }
                `}
                aria-label={`الخطوة ${step}${isCurrent ? ' (الحالية)' : ''}${
                  isCompleted ? ' (مكتملة)' : ''
                }`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {isCompleted ? (
                  <svg
                    className="w-5 h-5 m-auto"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  step
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
