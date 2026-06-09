'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { questionnaireSteps } from '@/data/questions';
import { FormData } from '@/types/questionnaire';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Submission {
  id: string;
  submissionId: string;
  formData: FormData;
  createdAt: string;
  updatedAt: string;
}

function formatAnswer(
  value: unknown,
  questionType?: string
): React.ReactNode {
  if (value === undefined || value === null || value === '') {
    return <span className="text-gray-500 italic">لم يتم الإجابة</span>;
  }

  if (questionType === 'dynamic-url') {
    const urls = Array.isArray(value) ? value : [value as string];
    return (
      <div className="space-y-1">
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
    );
  }

  if (questionType === 'textarea') {
    return <span className="whitespace-pre-wrap">{value.toString()}</span>;
  }

  return value.toString();
}

export default function SubmissionDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchSubmission = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/submissions/${id}`);
        if (response.status === 401) {
          window.location.href = `/login?from=/submissions/${id}`;
          return;
        }
        const data = await response.json();
        if (cancelled) return;

        if (data.success) {
          setSubmission(data.submission);
        } else {
          setError(data.error || 'Failed to fetch submission');
        }
      } catch (err) {
        if (!cancelled) {
          setError('Failed to connect to server');
          console.error(err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSubmission();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      window.location.href = '/login';
    }
  };

  const exportSubmissionAsJSON = (sub: Submission) => {
    const dataStr = JSON.stringify(sub.formData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sub.submissionId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportSubmissionAsCSV = (sub: Submission) => {
    const rows: string[][] = [
      ['القسم', 'السؤال', 'الإجابة'],
    ];

    questionnaireSteps.forEach((step) => {
      step.questions.forEach((question) => {
        const value = sub.formData[question.id];
        let answer: string;
        if (value === undefined || value === null || value === '') {
          answer = 'لم يتم الإجابة';
        } else if (Array.isArray(value)) {
          answer = value
            .map(
              (v) =>
                question.options?.find((o) => o.value === v)?.label || v.toString()
            )
            .join('، ');
        } else {
          answer =
            question.options?.find((o) => o.value === value)?.label ||
            value.toString();
        }
        rows.push([step.title, question.text, answer]);
      });
    });

    const csvContent = rows
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const dataBlob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sub.submissionId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-accent text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-300">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="min-h-screen bg-accent text-white flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-10 h-10 text-red-500"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">تعذر تحميل الاستبيان</h2>
          <p className="text-gray-300 mb-6">
            {error || 'لم يتم العثور على الاستبيان المطلوب'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => router.push('/submissions')}
              className="px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all"
            >
              العودة للقائمة
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Compute a quick summary of answered vs total
  let totalAnswered = 0;
  let totalQuestions = 0;
  questionnaireSteps.forEach((step) => {
    step.questions.forEach((question) => {
      totalQuestions += 1;
      const value = submission.formData[question.id];
      if (value !== undefined && value !== null && value !== '') {
        totalAnswered += 1;
      }
    });
  });

  return (
    <div className="min-h-screen bg-accent text-white">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-8">
          <div className="flex flex-col gap-4 mb-6 md:flex-row md:justify-between md:items-start">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">
                تفاصيل الاستبيان
              </h1>
              <p className="text-primary-light font-mono text-sm md:text-base">
                {submission.submissionId}
              </p>
              <p className="text-sm text-gray-400 mt-1">
                تم الإرسال:{' '}
                {format(new Date(submission.createdAt), 'PPpp', { locale: ar })}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                تم الإجابة على {totalAnswered} من أصل {totalQuestions} سؤال
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => router.push('/submissions')}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all"
              >
                رجوع للقائمة
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all"
              >
                تسجيل الخروج
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mb-8 pb-6 border-b border-gray-700">
            <button
              onClick={() => exportSubmissionAsJSON(submission)}
              className="px-4 py-2 bg-primary hover:bg-primary-light text-white rounded-lg transition-all"
            >
              تحميل JSON
            </button>
            <button
              onClick={() => exportSubmissionAsCSV(submission)}
              className="px-4 py-2 bg-primary hover:bg-primary-light text-white rounded-lg transition-all"
            >
              تحميل CSV
            </button>
          </div>

          <div className="space-y-10">
            {questionnaireSteps.map((step, stepIndex) => {
              const stepQuestions = step.questions.filter((q) => {
                const value = submission.formData[q.id];
                return value !== undefined && value !== null && value !== '';
              });

              if (stepQuestions.length === 0) return null;

              return (
                <section
                  key={step.id}
                  className="border-b border-gray-700 pb-6 last:border-b-0"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <span className="w-8 h-8 bg-primary/20 text-primary rounded-full flex items-center justify-center text-sm font-bold">
                      {stepIndex + 1}
                    </span>
                    <h2 className="text-xl font-semibold text-primary-light">
                      {step.title}
                    </h2>
                  </div>
                  {step.description && (
                    <p className="text-sm text-gray-400 mb-4">
                      {step.description}
                    </p>
                  )}
                  <dl className="space-y-4">
                    {step.questions.map((question) => {
                      const value = submission.formData[question.id];
                      const isAnswered =
                        value !== undefined && value !== null && value !== '';

                      return (
                        <div
                          key={question.id}
                          className={`rounded-lg p-4 ${
                            isAnswered
                              ? 'bg-gray-900/50'
                              : 'bg-gray-900/20 border border-dashed border-gray-700'
                          }`}
                        >
                          <dt className="text-sm text-gray-400 mb-2 flex items-start gap-2">
                            <span className="text-primary mt-0.5">▸</span>
                            <span>{question.text}</span>
                          </dt>
                          <dd className="text-white font-medium pr-5 leading-relaxed">
                            {formatAnswer(value, question.type)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </section>
              );
            })}
          </div>

          <div className="mt-10 pt-6 border-t border-gray-700 flex flex-col sm:flex-row gap-3 justify-between">
            <button
              onClick={() => router.push('/submissions')}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all"
            >
              رجوع للقائمة
            </button>
            <button
              onClick={() => window.print()}
              className="px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all"
            >
              طباعة / حفظ PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
