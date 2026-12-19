import { unreadMessages } from '../core/messaging';
import { BRAND } from '../core/brand';
import { Component, inject } from '@angular/core';
import { isActive, Router, RouterLink, RouterOutlet } from '@angular/router';
import { DemoRepository } from '../core/store';
import { Preferences, TranslatePipe } from '../core/preferences';

import { MOBILE_NAV, NAV, SECONDARY_NAV } from '../core/navigation';
@Component({
  selector: 's2w-shell',
  imports: [RouterLink, RouterOutlet, TranslatePipe],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class AppShell {
  readonly brand = BRAND;
  s = inject(DemoRepository);
  p = inject(Preferences);
  r = inject(Router);
  readonly jobsDirectory = isActive('/candidate/jobs', this.r, {
    paths: 'exact',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  });
  more = false;
  icons:Record<string,string>={
 dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 jobs:'M3 7h18v13H3z M8 7V4h8v3 M3 12q9 4 18 0 M12 13v3',
 skills:'M5 3h14v18H5z M9 17h6 M8 10a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M8 10h8 M12 6q-3 4 0 8q3-4 0-8',
 applications:'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3',
 messages:'M3 4h18v14H8l-5 4z M7 9h10 M7 13h6',
 fairs:'M3 5h18v16H3z M7 3v5 M17 3v5 M3 10h18 M8 15h2 M14 15h2',
 verification:'M12 2l9 4v6q-1 6-9 10Q4 18 3 12V6z M8 12l3 3 5-6',
 talent:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M15 15l6 6',
 applicants:'M5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M2 21q1-7 7-7t7 7 M16 10l2 2 4-5',
 analytics:'M3 3v18h18 M8 17v-6 M13 17V5 M18 17V9',
 profile:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M4 21q0-7 8-7t8 7',
 universities:'M2 9l10-6 10 6z M5 12v6 M12 12v6 M19 12v6 M2 21h20',
 companies:'M4 21V3h11v18 M15 10h5v11 M8 7h3 M8 11h3 M8 15h3 M2 21h20',
 trust:'M12 2l9 4v6q-1 6-9 10Q4 18 3 12V6z M8 12l3 3 5-6',
 settings:'M3 7h4m4 0h10 M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M3 17h10m4 0h4 M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 notifications:'M4 18h16l-2-4V9a6 6 0 1 0-12 0v5z M10 21h4'
 };
  readonly role = this.s.user()?.role ?? 'candidate';
  get allowed() {
    const u = this.s.user();
    return (
      !!u &&
      u.role === this.role &&
      (u.role !== 'company' || this.s.company(u.entityId)?.status === 'Approved')
    );
  }
  get nav() {
    return NAV[this.role];
  }
  get secondaryNav() {
    return SECONDARY_NAV[this.role];
  }
  get mobileNav() {
    return MOBILE_NAV[this.role];
  }
  get moreNav() {
    const primary = new Set(this.mobileNav.map((n) => n.path));
    return [...this.nav, ...this.secondaryNav].filter((n) => !primary.has(n.path));
  }
  get base() {
    return '/' + this.role;
  }
  get currentLabel() {
    const segment = this.r.url.split('?')[0].split('/').filter(Boolean)[1] ?? 'dashboard';
    const canonical: Record<string, string> = {
      passport: 'skills',
      recommendations: 'talent',
      pipeline: 'applicants',
      candidates: 'talent',
    };
    return (
      [...this.nav, ...this.secondaryNav].find((n) => n.path === (canonical[segment] ?? segment))
        ?.label ?? 'Details'
    );
  }
  isActive(path: string) {
    const segment = this.r.url.split('?')[0].split('/')[2];
    const map: Record<string, string> = {
      passport: 'skills',
      results: 'skills',
      assessments: 'skills',
      recommendations: 'talent',
      candidates: 'talent',
      pipeline: 'applicants',
      registrations: 'fairs',
    };
    return (map[segment] ?? segment) === path;
  }
  focusContent(event: Event) {
    event.preventDefault();
    document.getElementById('content')?.focus();
  }
  logout() {
    this.s.logout();
    this.r.navigateByUrl('/sign-in');
  }
  unreadInbox() { return unreadMessages(this.s.state(),this.s.user()); }
  unread() {
    return this.s.state().notifications.filter((n) => n.userId === this.s.user()?.id && !n.read)
      .length;
  }
}
