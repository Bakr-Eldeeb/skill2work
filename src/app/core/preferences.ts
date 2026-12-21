import { Injectable, Pipe, PipeTransform, inject, signal } from '@angular/core';
import { AR as LEGACY_AR } from './translations';
import { V4_AR } from './translations-v4';
import { PASSPORT_AR } from './translations-passport';
const AR: Record<string, string> = {
  'Skill comparison': 'مقارنة المهارات',
  ...{
    'From skills to opportunities': 'من المهارات إلى فرص العمل',
    'Your skills deserve': 'مهاراتك تستحق',
    'to be seen.': 'أن يراها أصحاب العمل.',
    'Explore opportunities': 'اكتشف فرص العمل',
    'Fictional profile preview': 'معاينة لملف افتراضي',
    'Nour Adel': 'نور عادل',
    'Close evidence': 'إغلاق الدليل',
    'Explore skill evidence': 'استعرض دليل المهارة',
    'Related opportunity': 'فرصة ذات صلة',
    'Move forward in your career': 'تقدّم في مسيرتك المهنية',
    'Follow your application and respond to interview invitations.':
      'تابع طلب التوظيف وردّ على دعوات المقابلات.',
    'Fictional preview': 'مثال توضيحي',
    'Campus career fair': 'ملتقى التوظيف الجامعي',
    'Skill X-Ray': 'تحليل توافق المهارات',
    'Skill Demand Pulse': 'مؤشرات الطلب على المهارات',
    'Career story': 'مسيرتي المهنية',
    'Build your profile': 'أنشئ ملفك المهني',
    'Registration ticket': 'تذكرة التسجيل',
    'Practice assessment': 'تقييم تدريبي',
    'Frontend Developer': 'مطوّر واجهات أمامية',
  },
  ...LEGACY_AR,
  ...V4_AR,
  ...PASSPORT_AR,
  'Graduate registry':'سجل الخريجين',
  'Event check-in':'تسجيل الحضور',
  'My fair registration':'تسجيلي في الملتقى',
  'Entry method':'طريقة الدخول',
  'Digital ticket':'تذكرة رقمية',
  'Physical university card':'كارنيه الجامعة الأصلي',
  'University ID':'الرقم الجامعي',
  'Scan result / ticket payload':'نتيجة مسح التذكرة',
  'Full name on original identity document':'الاسم الكامل في إثبات الهوية',
  'Validate entry':'تأكيد الدخول',
  'Search registrations':'البحث في التسجيلات',
  'Cancel registration':'إلغاء التسجيل',
  'Scan QR image':'مسح صورة QR',
  'University verification': 'التحقق الجامعي',
  'Student verification': 'توثيق الطلاب',
  "Messages": "الرسائل",
  "Recruitment conversations": "محادثات التوظيف",
  "Inbox": "صندوق الرسائل",
  "No messages yet.": "لا توجد رسائل بعد.",
  "Recruitment conversation": "محادثة توظيف",
  "View profile": "عرض الملف الشخصي",
  "Start a conversation": "ابدأ المحادثة",
  "Introduce yourself and discuss an opportunity.": "عرّف بنفسك وناقش فرصة عمل.",
  "Write a message": "اكتب رسالة",
  "Send": "إرسال",
  "Sent": "تم الإرسال",
  "Read": "تمت القراءة",
  "Select a conversation": "اختر محادثة",
  "Start from a candidate profile or Talent Search.": "ابدأ من ملف مرشح أو البحث عن المواهب.",
  "Companies can contact you about opportunities here.": "يمكن للشركات التواصل معك هنا بشأن الفرص.",
  "Wait for the company to start the conversation.": "انتظر حتى تبدأ الشركة المحادثة.",
  "Demo messaging: messages stay in this browser. Do not send private information.": "الرسائل للتجربة وتظل في المتصفح. لا ترسل بيانات خاصة.",
  "Message candidate": "راسل المرشح",
  "Project archive": "معرض المشاريع",
  "Previous project": "المشروع السابق",
  "Next project": "المشروع التالي",
  "Select project": "اختر مشروعًا",
  "View project details": "عرض تفاصيل المشروع",
  'New conversation':'محادثة جديدة',
  'Choose company':'اختر الشركة',
  'Message company':'راسل الشركة',
  'Not specified':'غير محدد',
  'This conversation is unavailable.':'المحادثة غير متاحة.',
  'Choose an approved company to start a conversation.':'اختر شركة معتمدة لبدء محادثة.',
  'Trust & security': 'الثقة والأمان',
  'Not Verified': 'غير موثق',
  'Verified': 'موثق',
  'Pending review': 'قيد المراجعة',
  'Standardized skill assessment': 'تقييم مهارات موحّد',

};
@Injectable({ providedIn: 'root' })
export class Preferences {
  readonly language = signal(localStorage.getItem('s2w.language') === 'ar' ? 'ar' : 'en');
  readonly dark = signal(localStorage.getItem('s2w.theme') === 'dark');
  constructor() {
    this.apply();
  }
  toggleLanguage() {
    this.language.update((x) => (x === 'en' ? 'ar' : 'en'));
    this.apply();
  }
  toggleTheme() {
    this.dark.update((x) => !x);
    this.apply();
  }
  apply() {
    document.documentElement.lang = this.language();
    document.documentElement.dir = this.language() === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset['theme'] = this.dark() ? 'dark' : 'light';
    localStorage.setItem('s2w.language', this.language());
    localStorage.setItem('s2w.theme', this.dark() ? 'dark' : 'light');
  }
  text(s: string) {
    if (this.language() !== 'ar') return s;
    if (AR[s]) return AR[s];
    const prefix = Object.keys(AR).find((k) => k.endsWith(': ') && s.startsWith(k));
    if (prefix)
      return (
        AR[prefix] +
        s
          .slice(prefix.length)
          .split(' · ')
          .map((part) => AR[part] ?? part)
          .join(' · ')
      );
    return s
      .split(/(?<=\.)\s+/)
      .map((part) => AR[part] ?? part)
      .join(' ');
  }
}
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  p = inject(Preferences);
  transform(s: string | null | undefined) {
    return s ? this.p.text(s) : '';
  }
}
