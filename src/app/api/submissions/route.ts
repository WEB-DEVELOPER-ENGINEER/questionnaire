import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

interface SubmissionRecord {
  id: string;
  submissionId: string;
  formData: string;
  createdAt: Date;
  updatedAt: Date;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { submissionId, formData } = body;

    const submission = await prisma.submission.create({
      data: {
        submissionId,
        formData: JSON.stringify(formData),
      },
    });

    return NextResponse.json({ success: true, submission });
  } catch (error) {
    console.error('Error saving submission:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save submission' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const submissions = await prisma.submission.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Parse formData back to objects
    const parsedSubmissions = submissions.map((sub: SubmissionRecord) => ({
      ...sub,
      formData: JSON.parse(sub.formData),
    }));

    return NextResponse.json({ success: true, submissions: parsedSubmissions });
  } catch (error) {
    console.error('Error fetching submissions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch submissions' },
      { status: 500 }
    );
  }
}
