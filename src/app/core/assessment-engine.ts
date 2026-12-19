import { Injectable, InjectionToken, inject } from '@angular/core';
import { AssessmentAttempt, AssessmentResult } from './models';
import { fixtureScore } from './assessment';
export interface AssessmentEngine {
  evaluate(attempt: AssessmentAttempt): Promise<AssessmentResult[]>;
}
/** Intentionally fixed UI simulation, not answer grading. No keys or rubrics are sent to a provider. */
@Injectable({ providedIn: 'root' })
export class DemoAssessmentEngine implements AssessmentEngine {
  async evaluate(attempt: AssessmentAttempt): Promise<AssessmentResult[]> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const date = new Date().toISOString();
    return [...new Set(attempt.questions.map((q) => q.skill))].map((skill) => {
      const questions = attempt.questions.filter((q) => q.skill === skill);
      const responses = questions.map(
        (q) =>
          attempt.responses?.find((r) => r.questionId === q.id) ?? {
            questionId: q.id,
            answer: attempt.answers[attempt.questions.indexOf(q)] ?? '',
            status: 'answered' as const,
          },
      );
      const grades=questions.map((q,i)=> {
        const r=responses[i];if(r.status==='timed-out')return 0;
        if(q.type==='mcq')return r.answer===q.correctAnswer?100:0;
        // Transparent, deliberately limited mock rubric: completeness only, not semantic AI.
        const words=r.answer.trim().split(/\s+/).filter(Boolean).length;
        return words>=40?100:words>=20?75:words>=10?50:words>=5?25:0;
      });
      const avg=(g:number[])=>Math.round(g.reduce((a,b)=>a+b,0)/g.length);
      return {
        id: crypto.randomUUID(),
        candidateId: attempt.candidateId,
        skill,
        score: avg(grades),
        attemptId: attempt.id,
        flagged: attempt.flagged,
        topics: [{topic:'Foundations',score:avg(grades.slice(0,2))},{topic:'Applied reasoning',score:avg(grades.slice(2,7))},{topic:'Advanced reasoning',score:avg(grades.slice(7))}],
        date,
        simulated: true,
        strengths: 'Demo rubric: MCQ correctness and open-answer completeness.',
        weaknesses: 'Open-answer scores use word-count bands only; semantic grading requires the AI backend.',
        responses,
        explanations: questions.map(
          (q, i) =>
            `Question ${i + 1}: ${q.prompt} ${responses[i].status === 'timed-out' ? (responses[i].answer ? 'Time expired. Your partial response was saved.' : 'Unanswered (time expired).') : 'Your response was recorded.'} Mock rubric score: ${grades[i]}%. This is not semantic AI grading.`,
        ),
      };
    });
  }
}
export const ASSESSMENT_ENGINE = new InjectionToken<AssessmentEngine>('ASSESSMENT_ENGINE', {
  providedIn: 'root',
  factory: () => inject(DemoAssessmentEngine),
});
