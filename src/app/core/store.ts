import { Injectable, computed, signal, inject } from '@angular/core';
import {
  Application,
  AssessmentResult,
  Candidate,
  Company,
  DemoState,
  Fair,
  Job,
  Role,
  Status,
  User,
} from './models';
import { seed } from './seed';
import { canAccessThread, canSend } from './messaging';
import { jobErrors, key, match, overall, recommended, requiredCoverage } from './matching';
import { DEMO_PERSISTENCE, STORE_KEY } from './demo-persistence';
export { STORE_KEY } from './demo-persistence';
@Injectable({ providedIn: 'root' })
export class DemoRepository {
  private persistence = inject(DEMO_PERSISTENCE);
  readonly state = signal<DemoState>(this.persistence.load());
  readonly session = signal<string | null>(this.persistence.session());
  readonly toast = signal('');
  readonly user = computed(() => this.state().users.find((u) => u.id === this.session()));
  constructor() {
    window.addEventListener('storage', (e) => {
      if (e.key === STORE_KEY) this.state.set(this.persistence.load());
      if (e.key === 's2w.session') this.session.set(e.newValue);
    });
  }
  commit(mut: (d: DemoState) => void) {
    const d = structuredClone(this.state());
    mut(d);
    this.persistence.save(d);
    this.state.set(d);
  }
  sendMessage(candidateId: string, companyId: string, rawText: string) {
    const user = this.user();
    const text = rawText.trim();
    if (!text || text.length > 2000) throw Error('Enter a message between 1 and 2000 characters.');
    this.commit(d => {
      if (!canSend(d,user,candidateId,companyId)) throw Error('You cannot start or access this conversation.');
      (d.messages ??= []).push({id:this.id('msg'), candidateId, companyId, sender:user!.role as 'candidate'|'company', text, date:new Date().toISOString()});
      this.addNotice(d,user!.role==='company'?candidateId:companyId,'New message from '+user!.name+'.');
    });
  }
  readMessages(candidateId:string, companyId:string) {
    const user=this.user();
    if(!canAccessThread(this.state(),user,candidateId,companyId)) return;
    if(!(this.state().messages??[]).some(m=>m.candidateId===candidateId&&m.companyId===companyId&&m.sender!==user?.role&&!m.readAt)) return;
    this.commit(d=>{
      if(!canAccessThread(d,user,candidateId,companyId))return;
      for(const m of d.messages??[]) if(m.candidateId===candidateId&&m.companyId===companyId&&m.sender!==user?.role&&!m.readAt)m.readAt=new Date().toISOString();
    });
  }
  addSkill(name: string) {
    const c = this.candidate();
    if (!name.trim()) throw Error('Enter a skill name.');
    if (c.skills.some((s) => key(s.name) === key(name)))
      throw Error('This skill is already in your profile.');
    this.saveCandidate({ ...c, skills: [...c.skills, { name: name.trim() }] });
  }
  removeSkill(name: string) {
    this.commit((d) => {
      const c = d.candidates.find((c) => c.id === this.user()?.entityId)!;
      c.skills = c.skills.filter((s) => s.name !== name);
      // Retain assessment history and attempt limits even if a skill is removed.
    });
  }
  markNotificationsRead() {
    this.commit((d) =>
      d.notifications.filter((n) => n.userId === this.user()?.id).forEach((n) => (n.read = true)),
    );
  }
  saveCredentials(email: string, password: string) {
    if (!/^\S+@\S+\.\S+$/.test(email) || (password && password.length < 8))
      throw Error('Enter a valid email and (if changing it) a password of at least 8 characters.');
    if (this.state().users.some((u) => u.id !== this.user()?.id && key(u.email) === key(email)))
      throw Error('This email is already registered.');
    this.commit((d) => {
      const u = d.users.find((u) => u.id === this.user()?.id)!;
      u.email = email.trim();
      if (password) u.password = password;
    });
    this.notify('Account saved.');
  }
  completeAssessment(results: AssessmentResult[]) {
    this.commit((d) => {
      const c = d.candidates.find((c) => c.id === this.user()?.entityId);
      if (!c) throw Error('Candidate account required.');
      for (const result of results) {
        if (result.candidateId !== c.id) throw Error('Assessment account mismatch.');
        const skill = c.skills.find((s) => s.name === result.skill);
        if (!skill) throw Error('This skill is no longer in your profile.');
        result.review = result.flagged ? 'Pending' : 'Approved';
        d.results.push(result);
        if (!result.flagged) Object.assign(skill, { score: result.score, date: result.date, summary: result.strengths, simulated: true, review: 'Approved' });
        const attempt = d.attempts?.find(a => a.id === result.attemptId);
        if (attempt) attempt.status = 'Completed';
        this.log(d, 'Assessment submitted: ' + result.skill);
      }
      this.addNotice(d, c.id, 'Assessment submitted. View scores and review status.');
    });
  }
  notify(message: string) {
    this.toast.set(message);
    setTimeout(() => this.toast.set(''), 5000);
  }
  id(prefix: string) {
    return prefix + crypto.randomUUID();
  }
  login(email: string, password: string) {
    const u = this.state().users.find(
      (u) => key(u.email) === key(email) && u.password === password,
    );
    if (!u) throw Error('Email or password is incorrect.');
    this.session.set(u.id);
    this.persistence.setSession(u.id);
    return u;
  }
  logout() {
    this.session.set(null);
    this.persistence.setSession(null);
  }
  reset() {
    this.persistence.save(seed());
    this.state.set(seed());
    this.logout();
  }
  company(id: string) {
    return this.state().companies.find((c) => c.id === id)!;
  }
  candidate(id = this.user()?.entityId) {
    return this.state().candidates.find((c) => c.id === id)!;
  }
  job(id: string) {
    return this.state().jobs.find((j) => j.id === id);
  }
  coverage = requiredCoverage;
  score(c: Candidate, j: Job) {
    return match(c, j);
  }
  overall(c: Candidate) {
    return overall(c, this.state().trackWeights);
  }
  recommendations(j: Job) {
    return recommended(this.state().candidates, j, this.state().trackWeights);
  }
  addNotice(d: DemoState, entity: string, text: string) {
    const user = d.users.find((u) => u.entityId === entity);
    if (user)
      d.notifications.unshift({
        id: this.id('n'),
        userId: user.id,
        text,
        date: new Date().toISOString(),
        read: false,
      });
  }
  signup(
    role: 'candidate' | 'company',
    data: { name: string; email: string; password: string; universityId: string; track: string },
  ) {
    if (this.state().users.some((u) => key(u.email) === key(data.email)))
      throw Error('This email is already registered.');
    if (role === 'candidate' && data.universityId && !this.state().universities.some((u) => u.id === data.universityId))
      throw Error('Select your university.');
    const entityId = this.id(role);
    const u: User = {
      id: this.id('user'),
      role,
      entityId,
      name: data.name,
      email: data.email.trim(),
      password: data.password,
    };
    this.commit((d) => {
      d.users.push(u);
      if (role === 'candidate')
        d.candidates.push({
          id: entityId,
          name: data.name,
          location: 'Cairo',
          universityId: data.universityId,
          track: data.track,
          bio: '',
          education: '',
          experience: '',
          projects: '',
          skills: [],
          headline: data.track,
          contactEmail: data.email.replace(/@skill2work\.demo$/, '@example.test'),
          phone: '',
          portfolio: [],
          educationEntries: [],
          experienceEntries: [],
        });
      else
        d.companies.push({
          id: entityId,
          name: data.name,
          location: 'Cairo',
          description: '',
          website: '',
          status: 'Pending',
        });
    });
    this.login(data.email, data.password);
    return u;
  }
  saveCandidate(candidate: Candidate) {
    if (this.user()?.role !== 'candidate' || candidate.id !== this.user()?.entityId)
      throw Error('Only the candidate can edit this profile.');
    candidate = {
      ...candidate,
      education:
        candidate.educationEntries?.map((e) => e.title + ' · ' + e.organization).join('; ') ??
        candidate.education,
      experience:
        candidate.experienceEntries?.map((e) => e.title + ' · ' + e.organization).join('; ') ??
        candidate.experience,
      projects: candidate.portfolio?.map((p) => p.title).join('; ') ?? candidate.projects,
    };
    this.commit((d) => {
      const old = d.candidates.find((c) => c.id === candidate.id)!;
      if (old.universityId !== candidate.universityId) {
        candidate.affiliation = undefined;
        d.registrations = d.registrations.filter((r) => r.candidateId !== candidate.id);
        this.addNotice(
          d,
          candidate.id,
          'University changed. Previous fair registrations were cancelled.',
        );
      }
      d.candidates[d.candidates.findIndex((c) => c.id === candidate.id)] = candidate;
      const u = d.users.find((u) => u.entityId === candidate.id);
      if (u) u.name = candidate.name;
    });
    this.notify('Profile saved.');
  }
  saveCompany(c: Company) {
    if (!["company","university"].includes(this.user()?.role ?? "") || this.user()?.entityId !== c.id) throw Error("Not authorized.");
    this.commit((d) => {
      d.companies[d.companies.findIndex((x) => x.id === c.id)] = c;
      const u = d.users.find((u) => u.entityId === c.id);
      if (u) u.name = c.name;
    });
    this.notify('Company profile saved.');
  }
  saveJob(job: Job, publish: boolean) {
    if (job.companyId !== this.user()?.entityId) throw Error('You can only edit your own jobs.');
    if (publish) {
      const errors = jobErrors(job.skills);
      if (!job.title.trim() || !job.description.trim() || !job.location.trim())
        errors.unshift('Title, description and location are required.');
      if (errors.length) throw Error(errors.join(' '));
    }
    this.commit((d) => {
      const i = d.jobs.findIndex((j) => j.id === job.id);
      const old = d.jobs[i];
      if (old?.published && JSON.stringify(old.skills) !== JSON.stringify(job.skills))
        for (const a of d.applications.filter((a) => a.jobId === job.id))
          this.addNotice(d, a.candidateId, 'Job requirements updated: ' + job.title);
      if (i < 0) d.jobs.push({ ...job, published: publish });
      else d.jobs[i] = { ...job, published: publish };
    });
    this.notify(publish ? 'Job published.' : 'Draft saved.');
  }
  apply(jobId: string, letter: string, fairId?: string) {
    const c = this.candidate(),
      j = this.job(jobId);
    if (!c || !j?.published) throw Error('This job is unavailable.');
    if (this.state().applications.some((a) => a.candidateId === c.id && a.jobId === jobId))
      throw Error('You already applied to this job.');
    if (fairId) {
      const f = this.state().fairs.find((f) => f.id === fairId);
      if (
        !f ||
        f.universityId !== c.universityId ||
        !f.companies.some((x) => x.jobIds.includes(jobId)) ||
        !this.state().registrations.some((r) => r.candidateId === c.id && r.fairId === fairId)
      )
        throw Error('Register for this fair before applying.');
    }
    this.commit((d) => {
      d.applications.push({
        id: this.id('a'),
        candidateId: c.id,
        jobId,
        status: 'Applied',
        letter,
        date: new Date().toISOString(),
        ...(fairId ? { fairId } : {}),
      });
      this.addNotice(d, j.companyId, 'New application: ' + c.name + ' · ' + j.title);
    });
    this.notify('Application submitted.');
  }
  updateStatus(id: string, status: Status) {
    this.commit((d) => {
      const a = d.applications.find((x) => x.id === id)!;
      if (this.user()?.role !== 'company' || this.job(a?.jobId)?.companyId !== this.user()?.entityId) throw Error('Not authorized.');
      if (status === a.status) return;
      const transitions: Record<Status, Status[]> = {Applied:['Shortlisted','Rejected'],Shortlisted:['Interview','Rejected'],Interview:['Offer','Rejected'],Offer:['Hired','Rejected'],Hired:[],Rejected:[]};
      if (!transitions[a.status].includes(status)) throw Error('Follow the hiring stages in order.');
      if ((status === 'Offer' || status === 'Hired') && !a.humanReview) throw Error('Complete the human interview scorecard first.');
      if (status === 'Interview' && !a.interview) throw Error('Schedule an interview first.');
      if (status === 'Hired' && a.offerResponse !== 'Accepted') throw Error('The candidate must accept the offer first.');
      a.status = status;
      this.log(d, 'Hiring decision: ' + status + ' · ' + a.id);
      this.addNotice(
        d,
        a.candidateId,
        'Application update: ' + status + ' · ' + this.job(a.jobId)?.title,
      );
    });
    this.notify('Application updated.');
  }
  schedule(id: string, date: string) {
    if (!date || new Date(date).getTime() <= Date.now())
      throw Error('Choose a future interview date and time.');
    this.commit((d) => {
      const a = d.applications.find((x) => x.id === id)!;
      if (this.user()?.role !== 'company' || this.job(a?.jobId)?.companyId !== this.user()?.entityId || !['Shortlisted','Interview'].includes(a.status)) throw Error('Shortlist the candidate before scheduling.');
      a.status = 'Interview';
      a.interview = { date, response: 'Pending', note: '' };
      this.addNotice(d, a.candidateId, 'Interview invitation: ' + date);
    });
    this.notify('Interview invitation sent.');
  }
  respond(id: string, response: 'Accepted' | 'Declined' | 'Reschedule requested', note: string) {
    this.commit((d) => {
      const a = d.applications.find((x) => x.id === id)!;
      if (a.candidateId !== this.user()?.entityId || !a.interview)
        throw Error('Interview not found.');
      a.interview.response = response;
      a.interview.note = note;
      this.addNotice(
        d,
        this.job(a.jobId)!.companyId,
        'Interview response: ' + response + (note ? ' · ' + note : ''),
      );
    });
    this.notify('Response saved.');
  }
  saveFair(f: Fair) {
    if (this.user()?.role !== "university" || this.user()?.entityId !== f.universityId) throw Error("Not authorized.");
    if (
      !f.capacity || f.capacity < 1 || f.capacity < this.state().registrations.filter(r=>r.fairId===f.id).length || !f.name.trim() ||
      !f.date ||
      new Date(f.date).getTime() <= Date.now() ||
      !f.location.trim() ||
      !f.description.trim()
    )
      throw Error('Enter a name, future date, location and description.');
    this.commit((d) => {
      const i = d.fairs.findIndex((x) => x.id === f.id);
      if (i < 0) d.fairs.push(f);
      else d.fairs[i] = f;
      for (const r of d.registrations.filter((r) => r.fairId === f.id))
        this.addNotice(d, r.candidateId, 'Fair updated: ' + f.name);
    });
    this.notify('Fair saved.');
  }
  joinFair(id: string, jobIds: string[]) {
    const cid = this.user()!.entityId;
    if (
      !jobIds.length ||
      jobIds.some((id) => {
        const j = this.job(id);
        return !j?.published || j.companyId !== cid;
      })
    )
      throw Error('Select at least one of your published jobs.');
    this.commit((d) => {
      const f = d.fairs.find((f) => f.id === id)!;
      f.companies = f.companies.filter((c) => c.companyId !== cid);
      f.companies.push({ companyId: cid, jobIds });
    });
    this.notify('Fair participation saved.');
  }
  registerFair(id: string, studentId: string) {
    const c = this.candidate();
    if (this.user()?.role !== 'candidate' || c.affiliation?.status !== 'Verified' || c.affiliation.studentId !== studentId.trim()) throw Error('A verified university affiliation and matching student ID are required.');
    const f = this.state().fairs.find(f => f.id === id);
    if (!f || (f.capacity && this.state().registrations.filter(r => r.fairId === id).length >= f.capacity)) throw Error('Fair is unavailable or full.');
    if (this.state().fairs.find((f) => f.id === id)?.universityId !== c.universityId)
      throw Error('This fair is limited to its university.');
    this.commit((d) => {
      if (d.registrations.some((r) => r.candidateId === c.id && r.fairId === id))
        throw Error('Already registered.');
      d.registrations.push({
        id: this.id('r'),
        candidateId: c.id,
        fairId: id,
        studentId: studentId.trim(),
        ticketToken: crypto.randomUUID(),
      });
      this.log(d, 'Fair registration: ' + id);
      this.addNotice(d, c.id, 'Fair registration confirmed. Your ticket is event-specific and single-use.');
    });
    this.notify('Registered for the fair.');
  }
  approve(id: string, status: 'Approved' | 'Rejected', reason = '') {
    if (this.user()?.role !== 'admin') throw Error('Not authorized.');
    this.commit((d) => {
      const c = d.companies.find((c) => c.id === id)!;
      c.status = status;
      c.reason = reason;
      this.addNotice(d, id, 'Company account: ' + status);
    });
    this.notify('Company status updated.');
  }
  saveUniversity(id: string, name: string, location: string, email: string, password: string) {
    if (this.user()?.role !== 'admin') throw Error('Not authorized.');
    const existing = this.state().universities.some((u) => u.id === id);
    if (
      !name.trim() ||
      !location.trim() ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      ((!existing || password.length > 0) && password.length < 8)
    )
      throw Error('Name, location, valid email and an 8-character password are required.');
    this.commit((d) => {
      const conflict = d.users.find((u) => key(u.email) === key(email) && u.entityId !== id);
      if (conflict) throw Error('This email is already registered.');
      const i = d.universities.findIndex((u) => u.id === id);
      if (i < 0) {
        d.universities.push({ id, name, location });
        d.users.push({
          id: this.id('uu'),
          name,
          email,
          password,
          role: 'university',
          entityId: id,
        });
      } else {
        d.universities[i] = { id, name, location };
        const user = d.users.find((u) => u.entityId === id)!;
        Object.assign(user, { name, email, ...(password ? { password } : {}) });
      }
    });
    this.notify('University account saved.');
  }

  log(d: DemoState, action: string) {
    (d.audit ??= []).unshift({ actor: this.user()?.email ?? 'system', action, date: new Date().toISOString() });
  }
  requestAffiliation(studentId: string, email: string) {
    const c = this.candidate();
    if (this.user()?.role !== 'candidate' || !c.universityId || !studentId.trim() || !/^\S+@\S+\.\S+$/.test(email)) throw Error('Enter a student ID and university email.');
    if (c.affiliation?.status === 'Verified') throw Error('Affiliation already verified.');
    this.commit(d => {
      const target = d.candidates.find(x => x.id === c.id)!;
      target.affiliation = { studentId: studentId.trim(), email: email.trim(), status:'Pending', date:new Date().toISOString() };
      this.log(d,'University verification requested');
      this.addNotice(d,c.universityId,'New student verification request: '+c.name);
    });
  }
  importRegistry(csv:string) {
    const u=this.user();if(u?.role!=='university')throw Error('University access required.');
    const rows=csv.trim().split(/\r?\n/).filter(Boolean).filter((r,i)=>!(i===0 && /^studentId,email$/i.test(r.trim()))).map(row=>{const [studentId,email,...extra]=row.split(',').map(v=>v.trim());if(!studentId||!email||extra.length||!/^\S+@\S+\.\S+$/.test(email))throw Error('Each line must be studentId,email.');return {universityId:u.entityId,studentId,email:email.toLowerCase()};});
    if(!rows.length||new Set(rows.map(r=>r.studentId)).size!==rows.length)throw Error('Enter unique student IDs.');
    this.commit(d=>{d.studentRegistry=[...(d.studentRegistry??[]).filter(r=>r.universityId!==u.entityId),...rows];this.log(d,'Registry imported: '+rows.length+' records');});
    this.notify('University registry saved.');
  }
  reviewAffiliation(id: string, status: 'Verified'|'Rejected'|'Revoked', reason: string) {
    if (this.user()?.role !== 'university' || !reason.trim()) throw Error('University review and reason are required.');
    this.commit(d => {
      const c = d.candidates.find(x => x.id === id && x.universityId === this.user()?.entityId);
      if (!c?.affiliation) throw Error('Student request not found.');
      if(status === 'Verified' && d.candidates.some(x => x.id !== id && x.universityId === c.universityId && x.affiliation?.status === 'Verified' && x.affiliation.studentId === c.affiliation!.studentId)) throw Error('Student ID is already assigned.');
      c.affiliation = {...c.affiliation,status,reason,date:new Date().toISOString()};
      if(status !== 'Verified') d.registrations = d.registrations.filter(r => r.candidateId !== id);
      this.log(d,'Affiliation '+status+' · '+id);
      this.addNotice(d,id,'University affiliation: '+status+' · '+reason);
    });
  }
  checkIn(fairId: string, payload: string) {
    if(this.user()?.role !== 'university' || !this.state().fairs.some(f => f.id === fairId && f.universityId === this.user()?.entityId)) throw Error('Not authorized for this event.');
    this.commit(d => {
      const r = d.registrations.find(r => r.fairId === fairId && payload.trim() === 'skill2work:fair-ticket:'+fairId+':'+r.ticketToken);
      if(!r || d.candidates.find(c => c.id === r.candidateId)?.affiliation?.status !== 'Verified') throw Error('Invalid ticket for this event.');
      if(r.checkedInAt) throw Error('Ticket already used. Access denied.');
      r.checkedInAt = new Date().toISOString(); this.log(d,'Fair check-in · '+r.id);
    });
  }
  startAttempt(skill: string) {
    const c=this.candidate(); if(this.user()?.role !== 'candidate' || !c.skills.some(s => s.name===skill)) throw Error('Select a claimed skill.');
    const past=(this.state().attempts??[]).filter(a=>a.candidateId===c.id && key(a.skill)===key(skill));
    const latest=c.skills.find(s=>key(s.name)===key(skill))?.date;
    if (past.some(a=>Date.now()-Date.parse(a.date)<7*86400000) || (latest && Date.now()-Date.parse(latest)<7*86400000)) throw Error('Wait seven days before starting another attempt.');
    if(past.filter(a=>Date.now()-Date.parse(a.date)<30*86400000).length>=3) throw Error('Three attempts per rolling 30 days.');
    if(this.state().results.some(r=>r.candidateId===c.id && key(r.skill)===key(skill) && r.review==='Pending')) throw Error('Your assessment is awaiting human review.');
    const id=this.id('attempt');
    this.commit(d=>{(d.attempts??=[]).push({id,candidateId:c.id,skill,date:new Date().toISOString(),status:'Started'});this.log(d,'Assessment started: '+skill);});
    return id;
  }
  abandonAttempt(id?: string) {
    this.commit(d=>{const a=d.attempts?.find(a=>a.id===id && a.candidateId===this.user()?.entityId);if(a && a.status==='Started') a.status='Abandoned';});
  }
  reviewAssessment(id:string, verdict:'Approved'|'Invalidated', note:string) {
    if(this.user()?.role!=='admin' || !note.trim()) throw Error('Admin review and a reason are required.');
    this.commit(d=>{const r=d.results.find(r=>r.id===id && r.review==='Pending');if(!r) throw Error('Review not found.');
      r.review=verdict;r.reviewNote=note;
      if(verdict==='Approved'){const skill=d.candidates.find(c=>c.id===r.candidateId)?.skills.find(s=>s.name===r.skill);if(skill) Object.assign(skill,{score:r.score,date:r.date,summary:r.strengths,simulated:true,review:'Approved'});}
      this.log(d,'Assessment '+verdict+' · '+id);this.addNotice(d,r.candidateId,'Assessment review: '+verdict+' · '+note);
    });
  }
  saveHumanReview(id:string,scores:Record<string,number>,notes:string) {
    this.commit(d=>{const a=d.applications.find(a=>a.id===id);if(!a || this.user()?.role!=='company' || this.job(a.jobId)?.companyId!==this.user()?.entityId || a.status!=='Interview' || a.interview?.response!=='Accepted') throw Error('An accepted interview is required.');
      if(Object.keys(scores).length!==7 || Object.values(scores).some(v=>!Number.isInteger(v)||v<0||v>5) || !notes.trim() || !Object.values(scores).some(v=>v>0)) throw Error('Complete all seven criteria and write interview notes.');
      a.humanReview={scores:{...scores},notes,reviewer:this.user()!.name,date:new Date().toISOString()};this.log(d,'Human interview review · '+id);
    });this.notify('Human scorecard saved.');
  }
  respondOffer(id:string,response:'Accepted'|'Declined') {
    this.commit(d=>{const a=d.applications.find(a=>a.id===id);if(!a || a.candidateId!==this.user()?.entityId || a.status!=='Offer'||a.offerResponse) throw Error('Offer unavailable.');a.offerResponse=response;this.addNotice(d,this.job(a.jobId)!.companyId,'Offer '+response);});
  }
}
