import { DemoState, User } from './models';

export interface DirectMessage {
  id: string;
  candidateId: string;
  companyId: string;
  sender: 'candidate' | 'company';
  text: string;
  date: string;
  readAt?: string;
}
export const threadKey = (candidateId: string, companyId: string) => candidateId + ':' + companyId;
export function canAccessThread(d: DemoState, user: User | undefined, candidateId: string, companyId: string) {
  return !!user && !!d.candidates.find(c => c.id === candidateId) &&
    d.companies.some(c => c.id === companyId && c.status === 'Approved') &&
    (user.role === 'candidate' ? user.entityId === candidateId : user.role === 'company' && user.entityId === companyId);
}
export function canSend(d: DemoState, user: User | undefined, candidateId: string, companyId: string) {
  return canAccessThread(d,user,candidateId,companyId);
}
export function visibleMessages(d: DemoState, user: User | undefined) {
  return (d.messages ?? []).filter(m=>canAccessThread(d,user,m.candidateId,m.companyId));
}
export function unreadMessages(d: DemoState, user: User | undefined) {
  return visibleMessages(d,user).filter(m=>m.sender!==user?.role && !m.readAt).length;
}
