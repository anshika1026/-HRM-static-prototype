'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/http';
import { localDateTimeInputValue } from '@/lib/date-input';

interface Application {
  id: string;
  stage: string;
  candidate: { firstName: string; lastName: string };
  jobOpening: { title: string };
}

const INTERVIEW_ELIGIBLE_STAGES = new Set(['SHORTLISTED', 'INTERVIEW']);
interface Interview {
  id: string;
  title: string;
  scheduledAt: string;
  status: string;
  mode?: string;
  locationOrLink?: string | null;
  candidate: { firstName: string; lastName: string } | null;
  jobOpening: { title: string } | null;
  feedbackEntries: Array<{ id: string; rating: number; feedback: string | null }>;
}

function messageFrom(body: unknown, fallback: string) {
  if (typeof body === 'object' && body !== null && 'message' in body) {
    const message = (body as { message?: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return fallback;
}

export default function RecruitmentInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationId, setApplicationId] = useState('');
  const [scheduledAt, setScheduledAt] = useState(localDateTimeInputValue());
  const [platform, setPlatform] = useState<'Google Meet' | 'Zoom'>('Google Meet');
  const [duration, setDuration] = useState('60');
  const [interviewer, setInterviewer] = useState('');
  const [demoLinks, setDemoLinks] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const responses = await Promise.all([apiFetch('/recruitment/interviews'), apiFetch('/recruitment/applications')]);
      const bodies: unknown[] = await Promise.all(responses.map((response) => response.json()));
      const failed = responses.findIndex((response) => !response.ok);
      if (failed >= 0) throw new Error(messageFrom(bodies[failed], `Request failed (${responses[failed]?.status})`));
      setInterviews(Array.isArray(bodies[0]) ? bodies[0] as Interview[] : ((bodies[0] as { items?: Interview[] })?.items ?? []));
      setApplications(
        (Array.isArray(bodies[1]) ? bodies[1] as Application[] : ((bodies[1] as { items?: Application[] })?.items ?? [])).filter((application) =>
          INTERVIEW_ELIGIBLE_STAGES.has(application.stage),
        ),
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load interviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { try { setDemoLinks(JSON.parse(window.localStorage.getItem('peoplepilot-demo-interview-links') ?? '{}') as Record<string, string>); } catch { setDemoLinks({}); } }, []);

  async function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const application = applications.find((item) => item.id === applicationId);
    if (!application) return;
    const meetingLink = platform === 'Google Meet' ? `demo://google-meet/suryatech/${Date.now().toString(36)}` : `demo://zoom/suryatech/${Date.now().toString(36)}`;
    setBusy(true);
    setError('');
    try {
      const response = await apiFetch('/recruitment/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId,
          title: `${application.jobOpening.title} interview · ${platform} · ${duration} min${interviewer.trim() ? ` · ${interviewer.trim()}` : ''}`,
          scheduledAt: new Date(scheduledAt).toISOString(),
          mode: 'video',
          locationOrLink: meetingLink,
        }),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error(messageFrom(body, `Request failed (${response.status})`));
      const created = body as Interview;
      const nextLinks = { ...demoLinks, [created.id]: meetingLink };
      setDemoLinks(nextLinks);
      try { window.localStorage.setItem('peoplepilot-demo-interview-links', JSON.stringify(nextLinks)); } catch { /* The current page still displays the demo link. */ }
      setApplicationId('');
      setScheduledAt(localDateTimeInputValue());
      setInterviewer('');
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to schedule interview.');
    } finally {
      setBusy(false);
    }
  }

  async function provideFeedback(interview: Interview) {
    const rawRating = window.prompt('Interview rating (1–5)');
    if (rawRating === null) return;
    const rating = Number(rawRating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError('Rating must be a whole number from 1 to 5.');
      return;
    }
    const feedback = window.prompt('Feedback (optional)') ?? '';
    setBusy(true);
    setError('');
    try {
      const response = await apiFetch(`/recruitment/interviews/${interview.id}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, feedback: feedback || undefined }),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error(messageFrom(body, `Request failed (${response.status})`));
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to submit interview feedback.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Interviews</h1>
        <p className="mt-1 text-sm text-slate-500">Schedule interviews for existing applications and record interviewer feedback.</p>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={schedule} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <label className="grid gap-1 text-sm">Application
          <select required value={applicationId} onChange={(event) => setApplicationId(event.target.value)} className="rounded-md border px-3 py-2">
            <option value="">Select application</option>
            {applications.map((item) => (
              <option key={item.id} value={item.id}>{item.candidate.firstName} {item.candidate.lastName} · {item.jobOpening.title}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">Scheduled time
          <input required type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="rounded-md border px-3 py-2" />
        </label>
        <label className="grid gap-1 text-sm">Meeting platform<select value={platform} onChange={(event) => setPlatform(event.target.value as 'Google Meet' | 'Zoom')} className="rounded-md border px-3 py-2"><option>Google Meet</option><option>Zoom</option></select></label>
        <label className="grid gap-1 text-sm">Duration<select value={duration} onChange={(event) => setDuration(event.target.value)} className="rounded-md border px-3 py-2">{['30','45','60','90','120'].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select></label>
        <label className="grid gap-1 text-sm">Interviewer<input value={interviewer} onChange={(event) => setInterviewer(event.target.value)} placeholder="Interviewer name" className="rounded-md border px-3 py-2" /></label>
        <p className="self-end text-xs text-slate-500">A simulated {platform} link will be generated. No real meeting is created.</p>
        <button disabled={busy || loading || !applications.length} className="self-end rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          Schedule video interview
        </button>
        {!loading && applications.length === 0 && (
          <p className="text-sm text-slate-500 sm:col-span-3">
            No shortlisted or interviewing applications are available. Move an application to one of these stages before scheduling an interview.
          </p>
        )}
      </form>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? <p className="p-5 text-sm text-slate-500">Loading interviews…</p> : interviews.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No interviews scheduled.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {interviews.map((interview) => (
              <li key={interview.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">{interview.title}</p>
                  <p className="text-sm text-slate-500">
                    {interview.candidate ? `${interview.candidate.firstName} ${interview.candidate.lastName}` : 'Candidate'} · {interview.jobOpening?.title ?? 'Job opening'} · {new Date(interview.scheduledAt).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{interview.status} · {interview.feedbackEntries.length} feedback entries</p>
                  {(demoLinks[interview.id] || interview.locationOrLink) && <div className="mt-2 flex flex-wrap items-center gap-2"><span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800">Demo {interview.title.includes('Zoom') ? 'Zoom' : 'Google Meet'}</span><code className="max-w-full break-all rounded bg-muted px-2 py-1 text-xs text-foreground">{demoLinks[interview.id] || interview.locationOrLink}</code><button type="button" onClick={() => void navigator.clipboard?.writeText(demoLinks[interview.id] || interview.locationOrLink || '')} className="rounded border px-2 py-1 text-xs">Copy link</button></div>}
                </div>
                <button disabled={busy} onClick={() => void provideFeedback(interview)} className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-50">Add feedback</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
