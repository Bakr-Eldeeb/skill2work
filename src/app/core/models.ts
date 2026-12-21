import type { DirectMessage } from './messaging';
export type Role = 'candidate' | 'company' | 'university' | 'admin' | 'staff';
export type Status = 'Applied' | 'Shortlisted' | 'Interview' | 'Offer' | 'Hired' | 'Rejected';
export interface User {
  id: string;
  email: string;
  password: string;
  role: Role;
  entityId: string;
  name: string;
}
export interface Skill {
  review?: "Pending" | "Approved" | "Invalidated";
  name: string;
  score?: number;
  date?: string;
  summary?: string;
  simulated?: boolean;
}
export interface PortfolioProject {
  id: string;
  title: string;
  description: string;
  skills: string;
  category?: string;
  github?: string;
  website?: string;
  caseStudy?: string;
  video?: string;
  thumbnail?: string;
  team: 'Solo' | 'Team' | 'Not specified';
  role?: string;
}
export interface CareerEntry {
  id: string;
  title: string;
  organization: string;
  start: string;
  end: string;
  description: string;
}
export interface Candidate {
  affiliation?: { source?: 'graduate-registry' | 'physical-id'; officialName?: string; studentId: string; email: string; status: "Pending" | "Verified" | "Rejected" | "Revoked"; date: string; reason?: string };
  shareContact?: boolean;
  id: string;
  name: string;
  location: string;
  universityId: string;
  track: string;
  bio: string;
  education: string;
  experience: string;
  projects: string;
  skills: Skill[];
  headline?: string;
  contactEmail?: string;
  linkedin?: string;
  phone?: string;
  github?: string;
  website?: string;
  photo?: string;
  cover?: string;
  portfolio?: PortfolioProject[];
  experienceEntries?: CareerEntry[];
  educationEntries?: CareerEntry[];
}
export interface Company {
  id: string;
  name: string;
  location: string;
  description: string;
  website: string;
  industry?: string;
  logo?: string;
  cover?: string;
  contactEmail?: string;
  socialLinks?: string[];
  status: 'Pending' | 'Approved' | 'Rejected';
  reason?: string;
}
export interface Institution {
  logo?: string;
  cover?: string;
  website?: string;
  description?: string;
  campuses?: string;
  contactEmail?: string;
  id: string;
  name: string;
  location: string;
}
export interface JobSkill {
  name: string;
  must: boolean;
  minimum?: number;
}
export interface Job {
  id: string;
  companyId: string;
  title: string;
  description: string;
  location: string;
  mode: string;
  type: string;
  experience: string;
  salary: string;
  skills: JobSkill[];
  published: boolean;
}
export interface Interview {
  date: string;
  response: 'Pending' | 'Accepted' | 'Declined' | 'Reschedule requested';
  note: string;
}
export interface Application {
  humanReview?: { scores: Record<string, number>; notes: string; reviewer: string; date: string };
  offerResponse?: "Accepted" | "Declined";
  id: string;
  candidateId: string;
  jobId: string;
  status: Status;
  letter: string;
  date: string;
  fairId?: string;
  interview?: Interview;
}
export interface Fair {
  capacity?: number;
  endsAt?: string;
  eligibility?: "students" | "graduates" | "both";
  id: string;
  universityId: string;
  name: string;
  date: string;
  location: string;
  description: string;
  companies: { companyId: string; jobIds: string[] }[];
}
export interface FairRegistration {
  id: string;
  candidateId: string;
  fairId: string;
  studentId: string;
  method?: "physical" | "digital";
  category?: "student" | "graduate";
  officialName?: string;
  cancelledAt?: string;
  ticketToken?: string;
  checkedInAt?: string;
}
export interface Notification {
  id: string;
  userId: string;
  text: string;
  date: string;
  read: boolean;
}
export interface AssessmentQuestion {
  id: string;
  skill: string;
  type: 'mcq' | 'open';
  prompt: string;
  options?: string[];
  correctAnswer?: string;
}
export interface QuestionResponse {
  questionId: string;
  answer: string;
  status: 'answered' | 'timed-out';
}
export interface AssessmentResult {
  review?: "Pending" | "Approved" | "Invalidated";
  attemptId?: string;
  flagged?: boolean;
  reviewNote?: string;
  topics?: { topic: string; score: number }[];
  responses?: QuestionResponse[];
  id: string;
  candidateId: string;
  skill: string;
  score: number;
  date: string;
  simulated: true;
  strengths: string;
  weaknesses: string;
  explanations: string[];
}
export interface AssessmentAttempt {
  id?: string;
  flagged?: boolean;
  responses?: QuestionResponse[];
  candidateId: string;
  difficulty: string;
  questions: AssessmentQuestion[];
  answers: string[];
  index: number;
  deadline: number;
}
export interface DemoState {
  version: number;
  users: User[];
  candidates: Candidate[];
  companies: Company[];
  universities: Institution[];
  jobs: Job[];
  applications: Application[];
  fairs: Fair[];
  registrations: FairRegistration[];
  notifications: Notification[];
  messages?: DirectMessage[];
  results: AssessmentResult[];
  attempts?: { id: string; candidateId: string; skill: string; date: string; status: "Started" | "Completed" | "Abandoned" }[];
  graduateRegistry?: GraduateRecord[];
  studentRegistry?: { universityId:string; studentId:string; email:string }[];
  audit?: { actor: string; action: string; date: string }[];
  trackWeights: Record<string, Record<string, number>>;
}

export type CandidateSkill = Skill;
export type CareerTrackWeights = Record<string, Record<string, number>>;

export interface GraduateRecord { universityId:string; studentId:string; name:string; graduationYear:number; faculty:string; department:string }
