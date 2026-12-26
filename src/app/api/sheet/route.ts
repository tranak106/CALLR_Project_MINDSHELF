import { NextRequest, NextResponse } from 'next/server';

const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL || '';

const ALLOWED_POST_ACTIONS = new Set([
  // Visual Stage & Server-Validated Checkpoints
  'getPracticeQuestionsLive',
  'getPracticeExperience',
  'getPassageExperience',
  'saveSceneProgress',
  'submitCheckpointAnswer',

  // Existing Learner, Progress, Vocabulary & Practice Actions
  'check_learner_id',
  'login',
  'register',
  'registerLearner',
  'progress',
  'saveProgress',
  'save_word',
  'remove_word',
  'submitPracticeAnswers',
  'submitFeedback',
  'saveReflection',
  'updateLearnerPreferences',
]);

export async function GET(req: NextRequest) {
  if (!APPS_SCRIPT_URL) {
    return NextResponse.json(
      { mode: 'sheet', data: { success: false, error: { code: 'CONFIG_ERROR', message: 'Missing APPS_SCRIPT_URL' } } },
      { status: 500 }
    );
  }

  const upstreamUrl = new URL(APPS_SCRIPT_URL);
  req.nextUrl.searchParams.forEach((value, key) => {
    upstreamUrl.searchParams.set(key, value);
  });

  const res = await fetch(upstreamUrl.toString(), {
    method: 'GET',
    redirect: 'follow',
    cache: 'no-store',
  });

  const rawText = await res.text();
  try {
    const data = JSON.parse(rawText);
    return NextResponse.json({ mode: 'sheet', data });
  } catch {
    return NextResponse.json(
      { mode: 'sheet', data: { success: false, error: { code: 'UPSTREAM_NON_JSON', message: rawText.slice(0, 200) } } },
      { status: 502 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!APPS_SCRIPT_URL) {
    return NextResponse.json(
      { mode: 'sheet', data: { success: false, error: { code: 'CONFIG_ERROR', message: 'Missing APPS_SCRIPT_URL' } } },
      { status: 500 }
    );
  }

  const body = await req.json();
  const action = String(body?.action || '').trim();

  if (!ALLOWED_POST_ACTIONS.has(action)) {
    return NextResponse.json(
      { mode: 'sheet', data: { success: false, error: { code: 'INVALID_ACTION', message: `Unsupported action: ${action}` } } },
      { status: 400 }
    );
  }

  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });

  const rawText = await res.text();
  try {
    const data = JSON.parse(rawText);
    return NextResponse.json({ mode: 'sheet', data });
  } catch {
    return NextResponse.json(
      { mode: 'sheet', data: { success: false, error: { code: 'UPSTREAM_NON_JSON', message: rawText.slice(0, 200) } } },
      { status: 502 }
    );
  }
}
