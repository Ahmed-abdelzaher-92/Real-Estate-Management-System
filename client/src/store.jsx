import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from './api';

const Store = createContext(null);

const STR = {
  en: {
    home: 'Home', search: 'Search', myRequests: 'My Requests', payments: 'Payments',
    login: 'Log in', signup: 'Sign up', logout: 'Log out',
    dashboard: 'Dashboard', myListings: 'My listings', requests: 'Requests', inquiries: 'Inquiries',
    registerProperty: 'Register property', transactions: 'Transactions', properties: 'Properties', reports: 'Reports',
    heroTitle: 'Find your next home, without the travel',
    heroSub: 'Photos, videos and real availability - before you visit',
    location: 'Location', type: 'Type', minPrice: 'Min price', maxPrice: 'Max price',
    locationPh: 'e.g. Tanta, Gharbia', searchBtn: 'Search', browseAll: 'Browse all properties',
    featured: 'Featured available properties', updatedToday: 'Updated today',
    beds: 'beds', baths: 'baths', area: 'm²', egp: 'EGP',
    available: 'Available', reserved: 'Reserved', sold: 'Sold', rented: 'Rented',
    pending: 'Pending', accepted: 'Accepted', declined: 'Declined', approved: 'Approved', rejected: 'Rejected',
    new_: 'New', contacted: 'Contacted',
    loginTitle: 'Welcome back', loginSub: 'Log in to continue to REMS',
    email: 'Email', password: 'Password', fullName: 'Full name', phone: 'Phone',
    nationalId: 'National ID', address: 'Address',
    needAccount: 'New here? Create an account', haveAccount: 'Already have an account? Log in',
    signupTitle: 'Create your account', signupSub: 'Search properties and send purchase requests',
    requestBtn: 'Request this property', requestTitle: 'Submit a purchase request',
    requestNote: 'Note to the agent (optional)', sendRequest: 'Send request', cancel: 'Cancel',
    requestSent: 'Request sent to the agent',
    details: 'Details', description: 'Description', gallery: 'Gallery', agentLabel: 'Listed by',
    resultsFor: 'results', noResults: 'No properties match your search.',
    allStatuses: 'All statuses', filters: 'Filters', apply: 'Apply',
    greeting: (n) => `Good day, ${n}`,
    statAvailable: 'Available', statReserved: 'Reserved', statRented: 'Rented', statSold: 'Sold',
    newRequests: 'New customer requests', viewAll: 'View all',
    client: 'Client', property: 'Property', offered: 'Offered', received: 'Received', status: 'Status', actions: '',
    review: 'Review', open: 'Open', accept: 'Accept', decline: 'Decline',
    acceptConfirm: 'Accept this request?', acceptExplain: 'A transaction will be created and sent to the Admin for approval, and the property becomes Reserved.',
    declineConfirm: 'Decline this request?', yesAccept: 'Yes, accept', yesDecline: 'Yes, decline', goBack: 'Go back',
    sentToAdmin: 'Request sent to Admin for approval',
    requestDeclined: 'Request declined',
    registerTitle: 'Register new property', save: 'Save', uploadImages: 'Photos (JPG, PNG, WebP up to 5 MB)',
    uploadVideos: 'Videos (MP4 up to 100 MB)', created: 'Property registered. It is now Available.',
    updated: 'Changes saved.',
    price: 'Price', title: 'Title',
    trxTitle: 'Transactions', trxDetail: 'Transaction',
    purchaseDetails: 'Purchase details', decision: 'Decision',
    askingPrice: 'Asking price', agreedPrice: 'Agreed price', agent: 'Agent',
    approveTrx: 'Approve transaction', reject: 'Reject',
    approveQ: 'Approve', approveExplain: 'The property becomes Sold. This cannot be undone without a new record.',
    yesApprove: 'Yes, approve',
    decisionExplain: 'Approving marks the property Sold and records the transaction. Rejecting returns the property to Available.',
    trxApproved: 'Transaction approved - property is now Sold',
    trxRejected: 'Transaction rejected - property is back to Available',
    reportsTitle: 'Reports', byStatus: 'Properties by status', byType: 'Properties by type',
    clientsReport: 'Clients and requests', paymentsReport: 'Payments by month',
    requestCount: 'Requests', approvedCount: 'Purchases', month: 'Month', count: 'Count', total: 'Total',
    installmentsTitle: 'Installments', dueDate: 'Due date', amount: 'Amount', paid: 'Paid',
    recordPayment: 'Record payment', receipt: 'Receipt no.',
    paymentsDue: 'due', paymentsPaid: 'paid', paymentsOverdue: 'overdue',
    welcomeToast: (n) => `Welcome back, ${n} - new listings in Tanta`,
    loginFirst: 'Please log in as a client to send a request.',
    askQuestion: 'Ask a question', send: 'Send', questionSent: 'Question sent to the agent',
    noData: 'Nothing here yet.',
    langBtn: 'عربي',
    demoTitle: 'Demo accounts',
  },
  ar: {
    home: 'الرئيسية', search: 'البحث', myRequests: 'طلباتي', payments: 'المدفوعات',
    login: 'تسجيل الدخول', signup: 'إنشاء حساب', logout: 'تسجيل الخروج',
    dashboard: 'لوحة التحكم', myListings: 'عقاراتي', requests: 'الطلبات', inquiries: 'الاستفسارات',
    registerProperty: 'تسجيل عقار', transactions: 'المعاملات', properties: 'العقارات', reports: 'التقارير',
    heroTitle: 'لاقي بيتك الجديد من غير مشاوير',
    heroSub: 'صور وفيديوهات وحالة توفر حقيقية - قبل ما تزور العقار',
    location: 'الموقع', type: 'النوع', minPrice: 'أقل سعر', maxPrice: 'أعلى سعر',
    locationPh: 'مثال: طنطا، الغربية', searchBtn: 'ابحث', browseAll: 'تصفح كل العقارات',
    featured: 'عقارات متاحة مميزة', updatedToday: 'محدثة اليوم',
    beds: 'غرف', baths: 'حمام', area: 'م²', egp: 'ج.م',
    available: 'متاح', reserved: 'محجوز', sold: 'مباع', rented: 'مؤجر',
    pending: 'قيد الانتظار', accepted: 'مقبول', declined: 'مرفوض', approved: 'تمت الموافقة', rejected: 'مرفوضة',
    new_: 'جديد', contacted: 'تم التواصل',
    loginTitle: 'أهلاً بعودتك', loginSub: 'سجّل دخولك للمتابعة إلى REMS',
    email: 'البريد الإلكتروني', password: 'كلمة المرور', fullName: 'الاسم بالكامل', phone: 'رقم الهاتف',
    nationalId: 'الرقم القومي', address: 'العنوان',
    needAccount: 'جديد هنا؟ أنشئ حساب', haveAccount: 'عندك حساب؟ سجّل دخولك',
    signupTitle: 'أنشئ حسابك', signupSub: 'ابحث عن العقارات وابعت طلبات الشراء',
    requestBtn: 'اطلب هذا العقار', requestTitle: 'إرسال طلب شراء',
    requestNote: 'ملاحظة للوكيل (اختياري)', sendRequest: 'إرسال الطلب', cancel: 'إلغاء',
    requestSent: 'تم إرسال الطلب للوكيل',
    details: 'التفاصيل', description: 'الوصف', gallery: 'الصور', agentLabel: 'بإعلان من',
    resultsFor: 'نتيجة', noResults: 'لا توجد عقارات مطابقة لبحثك.',
    allStatuses: 'كل الحالات', filters: 'الفلاتر', apply: 'تطبيق',
    greeting: (n) => `صباح الخير، ${n}`,
    statAvailable: 'متاح', statReserved: 'محجوز', statRented: 'مؤجر', statSold: 'مباع',
    newRequests: 'طلبات العملاء الجديدة', viewAll: 'عرض الكل',
    client: 'العميل', property: 'العقار', offered: 'السعر المعروض', received: 'منذ', status: 'الحالة', actions: '',
    review: 'مراجعة', open: 'فتح', accept: 'قبول', decline: 'رفض',
    acceptConfirm: 'قبول هذا الطلب؟', acceptExplain: 'سيتم إنشاء معاملة وإرسالها للمسؤول للموافقة، ويصبح العقار محجوزاً.',
    declineConfirm: 'رفض هذا الطلب؟', yesAccept: 'نعم، قبول', yesDecline: 'نعم، رفض', goBack: 'رجوع',
    sentToAdmin: 'تم إرسال الطلب للمسؤول للموافقة',
    requestDeclined: 'تم رفض الطلب',
    registerTitle: 'تسجيل عقار جديد', save: 'حفظ', uploadImages: 'صور (JPG أو PNG أو WebP حتى 5 ميجا)',
    uploadVideos: 'فيديوهات (MP4 حتى 100 ميجا)', created: 'تم تسجيل العقار وأصبح متاحاً.',
    updated: 'تم حفظ التعديلات.',
    price: 'السعر', title: 'العنوان',
    trxTitle: 'المعاملات', trxDetail: 'المعاملة',
    purchaseDetails: 'تفاصيل الشراء', decision: 'القرار',
    askingPrice: 'السعر المطلوب', agreedPrice: 'السعر المتفق عليه', agent: 'الوكيل',
    approveTrx: 'الموافقة على المعاملة', reject: 'رفض',
    approveQ: 'موافقة على', approveExplain: 'سيصبح العقار مباعاً. لا يمكن التراجع بدون سجل جديد.',
    yesApprove: 'نعم، موافقة',
    decisionExplain: 'الموافقة تجعل العقار مباعاً وتسجّل المعاملة. الرفض يعيد العقار إلى متاح.',
    trxApproved: 'تمت الموافقة على المعاملة - العقار أصبح مباعاً',
    trxRejected: 'تم رفض المعاملة - العقار عاد متاحاً',
    reportsTitle: 'التقارير', byStatus: 'العقارات حسب الحالة', byType: 'العقارات حسب النوع',
    clientsReport: 'العملاء والطلبات', paymentsReport: 'المدفوعات حسب الشهر',
    requestCount: 'الطلبات', approvedCount: 'المشتريات', month: 'الشهر', count: 'العدد', total: 'الإجمالي',
    installmentsTitle: 'الأقساط', dueDate: 'تاريخ الاستحقاق', amount: 'المبلغ', paid: 'المدفوع',
    recordPayment: 'تسجيل دفعة', receipt: 'رقم الإيصال',
    paymentsDue: 'مستحق', paymentsPaid: 'مدفوع', paymentsOverdue: 'متأخر',
    welcomeToast: (n) => `أهلاً بعودتك ${n} - عقارات جديدة في طنطا`,
    loginFirst: 'سجّل دخولك كعميل لإرسال طلب.',
    askQuestion: 'اسأل سؤالاً', send: 'إرسال', questionSent: 'تم إرسال السؤال للوكيل',
    noData: 'لا يوجد شيء هنا بعد.',
    langBtn: 'EN',
    demoTitle: 'حسابات تجريبية',
  },
};

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booted, setBooted] = useState(false);
  const [lang, setLang] = useState(() => localStorage.getItem('rems_lang') || 'en');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    (async () => {
      if (getToken()) {
        try { setUser(await api('/auth/me')); } catch { setToken(null); }
      }
      setBooted(true);
    })();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('rems_lang', lang);
  }, [lang]);

  const value = useMemo(() => ({
    user, setUser: (u, token) => { setToken(token || null); setUser(u); },
    logout: () => { setToken(null); setUser(null); },
    t: STR[lang], lang, setLang,
    toast, showToast: (msg) => { setToast(msg); setTimeout(() => setToast(null), 3500); },
    fmtEGP: (n) => `${lang === 'ar' ? 'ج.م' : 'EGP'} ${Number(n || 0).toLocaleString('en-US')}`,
    booted,
  }), [user, lang, toast, booted]);

  return <Store.Provider value={value}>{children}</Store.Provider>;
}

export const useStore = () => useContext(Store);
