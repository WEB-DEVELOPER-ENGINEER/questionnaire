'use client';

import React, { useState, useEffect } from 'react';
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

export default function SubmissionsPage() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/submissions');
      if (response.status === 401) {
        window.location.href = '/login?from=/submissions';
        return;
      }
      const data = await response.json();

      if (data.success) {
        setSubmissions(data.submissions);
      } else {
        setError(data.error || 'Failed to fetch submissions');
      }
    } catch (err) {
      setError('Failed to connect to server');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      window.location.href = '/login';
    }
  };

  const exportSubmissionAsJSON = (submission: Submission, event: React.MouseEvent) => {
    event.stopPropagation();
    const dataStr = JSON.stringify(submission.formData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${submission.submissionId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportSubmissionAsCSV = (submission: Submission, event: React.MouseEvent) => {
    event.stopPropagation();
    const rows: string[][] = [
      ['القسم', 'السؤال', 'الإجابة'],
    ];

    questionnaireSteps.forEach((step) => {
      step.questions.forEach((question) => {
        const value = submission.formData[question.id];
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
    link.download = `${submission.submissionId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openSubmission = (submission: Submission) => {
    router.push(`/submissions/${submission.id}`);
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

  if (error) {
    return (
      <div className="min-h-screen bg-accent text-white flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-red-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">خطأ في التحميل</h2>
          <p className="text-gray-300 mb-4">{error}</p>
          <button
            onClick={() => window.location.href = '/'}
            className="px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all"
          >
            العودة للصفحة الرئيسية
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-accent text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-8">
          <div className="flex flex-col gap-4 mb-8 sm:flex-row sm:justify-between sm:items-center">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">
                الاستبيانات السابقة
              </h1>
              <p className="text-gray-300">
                إجمالي الاستبيانات: {submissions.length}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all"
              >
                تسجيل الخروج
              </button>
              <button
                onClick={() => window.location.href = '/'}
                className="px-6 py-2 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all"
              >
                استبيان جديد
              </button>
            </div>
          </div>

          {submissions.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">لا توجد استبيانات</h3>
              <p className="text-gray-400 mb-6">لم يتم إرسال أي استبيان بعد</p>
              <button
                onClick={() => window.location.href = '/'}
                className="px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-all"
              >
                إنشاء أول استبيان
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {submissions.map((submission) => {
                const answeredCount = questionnaireSteps.reduce((acc, step) => {
                  return (
                    acc +
                    step.questions.filter((q) => {
                      const v = submission.formData[q.id];
                      return v !== undefined && v !== null && v !== '';
                    }).length
                  );
                }, 0);
                const totalCount = questionnaireSteps.reduce(
                  (acc, step) => acc + step.questions.length,
                  0
                );
                const firmName =
                  (submission.formData.firm_name as string) || 'بدون اسم';

                return (
                  <div
                    key={submission.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openSubmission(submission)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openSubmission(submission);
                      }
                    }}
                    className="bg-gray-900/50 rounded-lg p-6 border-2 border-gray-700 hover:border-primary transition-all cursor-pointer text-right focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center">
                        <svg
                          className="w-6 h-6 text-primary"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                          <path
                            fillRule="evenodd"
                            d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => exportSubmissionAsJSON(submission, e)}
                          className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-all"
                          aria-label="تحميل JSON"
                          title="تحميل JSON"
                        >
                          JSON
                        </button>
                        <button
                          onClick={(e) => exportSubmissionAsCSV(submission, e)}
                          className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-all"
                          aria-label="تحميل CSV"
                          title="تحميل CSV"
                        >
                          CSV
                        </button>
                      </div>
                    </div>
                    <h3 className="text-white font-semibold text-base mb-1 truncate" title={firmName}>
                      {firmName}
                    </h3>
                    <p className="font-mono text-xs text-primary-light mb-2 truncate">
                      {submission.submissionId}
                    </p>
                    <p className="text-xs text-gray-400 mb-1">
                      {format(new Date(submission.createdAt), 'PPpp', { locale: ar })}
                    </p>
                    <p className="text-xs text-gray-500 mb-3">
                      تم الإجابة على {answeredCount} من {totalCount} سؤال
                    </p>
                    <div className="mt-3 pt-3 border-t border-gray-700 flex justify-between items-center">
                      <span className="text-xs text-primary">عرض التفاصيل ←</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
