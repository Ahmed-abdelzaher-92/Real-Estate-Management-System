// Rule-based FAQ for the site assistant. No API key, no network call (except one live count of available properties).
// Every answer describes something the site really does. Keywords are matched after Arabic normalisation.
export const norm = (s) => String(s || '').toLowerCase()
  .replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^a-z0-9\u0600-\u06FF\s]/g, ' ').replace(/\s+/g, ' ').trim();

// Places that exist in the listings. The search matches the English text of the location field.
const PLACES = [
  { words: ['طنطا', 'tanta'], q: 'Tanta' },
  { words: ['المنصوره', 'mansoura'], q: 'Mansoura' },
  { words: ['كفر الزيات', 'kafr el zayat', 'kafr elzayat'], q: 'Kafr El-Zayat' },
];
export const findPlace = (text) => {
  const n = norm(text);
  return PLACES.find((p) => p.words.some((w) => n.includes(norm(w))));
};

export const INTENTS = [
  {
    id: 'greet', words: ['مرحبا', 'اهلا', 'السلام', 'هاي', 'ازيك', 'hello', 'hi', 'hey', 'good morning'],
    ar: { text: 'أهلاً بيك! أقدر أساعدك في البحث عن عقار، وطلب الشراء، والمفضلة، والأقساط. اختار سؤال من تحت أو اكتب سؤالك.' },
    en: { text: 'Hello! I can help with searching for a property, purchase requests, favorites and installments. Pick a question below or type your own.' },
  },
  {
    id: 'search', words: ['ابحث', 'بحث', 'اعثر', 'ادور', 'دور', 'لاقي', 'عقار', 'شقه', 'search', 'find', 'looking', 'browse', 'filter', 'bedroom', 'bedrooms', 'apartment', 'house', 'home', 'flat', 'tanta', 'mansoura', 'property', 'properties', 'فلتر'],
    ar: { text: 'من صفحة "البحث" تقدر تفلتر بالموقع أو الاسم، والنوع، والسعر (من وإلى)، وعدد الغرف، وحالة العقار، وترتب النتائج بالأحدث أو بالسعر.', links: [{ to: '/search', label: 'افتح البحث' }] },
    en: { text: 'On the Search page you can filter by location or name, type, price range, bedrooms and status, and sort by newest or price.', links: [{ to: '/search', label: 'Open search' }] },
  },
  {
    id: 'request', words: ['اطلب', 'طلب شراء', 'اشتري', 'شراء', 'احجز', 'حجز', 'buy', 'purchase', 'request', 'reserve', 'book'],
    ar: { text: 'افتح صفحة العقار واضغط "اطلب شراء" (محتاج حساب عميل). الطلب بيروح للوكيل، لو قبله بيراجعه المسؤول، وتقدر تتابع كل خطوة من "طلباتي".', links: [{ to: '/requests', label: 'طلباتي' }, { to: '/search', label: 'اختار عقار' }] },
    en: { text: 'Open the property page and press "Request to buy" (you need a client account). The agent gets the request, and if accepted the admin reviews it. You can follow every step in "My Requests".', links: [{ to: '/requests', label: 'My requests' }, { to: '/search', label: 'Pick a property' }] },
  },
  {
    id: 'ask', words: ['اسال', 'سؤال', 'استفسار', 'تواصل', 'اتصل', 'رقم الوكيل', 'وكيل', 'ask', 'question', 'contact', 'agent', 'phone', 'call'],
    ar: { text: 'في صفحة كل عقار هتلاقي بيانات الوكيل (الهاتف والبريد) وحقل "اسأل الوكيل سؤال". السؤال بيوصله ويرد عليك.' },
    en: { text: 'Every property page shows the agent\'s phone and email and an "Ask the agent a question" box. Your question goes straight to the agent.' },
  },
  {
    id: 'fav', words: ['مفضله', 'المفضله', 'قلب', 'احفظ', 'favorite', 'favourite', 'favorites', 'save', 'wishlist', 'heart'],
    ar: { text: 'اضغط على القلب في أي عقار لحفظه في المفضلة (بعد تسجيل الدخول كعميل). كل المحفوظ بيظهر في صفحة "المفضلة".', links: [{ to: '/favorites', label: 'المفضلة' }] },
    en: { text: 'Press the heart on any property to save it (after logging in as a client). Everything you saved is on the Favorites page.', links: [{ to: '/favorites', label: 'Favorites' }] },
  },
  {
    id: 'pay', words: ['قسط', 'اقساط', 'دفع', 'مدفوعات', 'سداد', 'installment', 'installments', 'payment', 'payments', 'pay', 'receipt'],
    ar: { text: 'بعد ما المسؤول يوافق على الشراء بيتعمل جدول أقساط. تقدر تشوفه في صفحة "المدفوعات": المستحق والمدفوع والمتأخر. تسجيل الدفعات بيتم من المسؤول.', links: [{ to: '/payments', label: 'المدفوعات' }] },
    en: { text: 'After the admin approves a purchase, an installment plan is created. See it on the Payments page: due, paid and overdue. Payments are recorded by the admin.', links: [{ to: '/payments', label: 'Payments' }] },
  },
  {
    id: 'types', words: ['نوع', 'انواع', 'دوبلكس', 'استوديو', 'فيلا', 'type', 'types', 'duplex', 'studio', 'villa'],
    ar: { text: 'الأنواع المتاحة في الموقع: شقة، دوبلكس، استوديو، فيلا.' },
    en: { text: 'The property types on the site are: apartment, duplex, studio and villa.' },
  },
  {
    id: 'status', words: ['حاله', 'متاح', 'محجوز', 'مباع', 'مؤجر', 'status', 'available', 'reserved', 'sold', 'rented'],
    ar: { text: 'حالة العقار: متاح (تقدر تطلبه)، محجوز، مباع، أو مؤجر. الوكيل هو اللي بيحدّث الحالة.' },
    en: { text: 'A property is Available (you can request it), Reserved, Sold or Rented. The agent keeps the status up to date.' },
  },
  {
    id: 'account', words: ['حساب', 'تسجيل', 'سجل', 'دخول', 'دور', 'ادمن', 'account', 'sign up', 'signup', 'register', 'login', 'log in', 'role', 'admin'],
    ar: { text: 'تقدر تتصفح وتبحث من غير حساب. لإرسال طلب أو حفظ مفضلة سجّل كعميل. في الموقع 3 أدوار: عميل ووكيل ومسؤول.', links: [{ to: '/register', label: 'إنشاء حساب' }, { to: '/login', label: 'تسجيل الدخول' }] },
    en: { text: 'You can browse and search without an account. To send a request or save favorites, sign up as a client. The site has 3 roles: client, agent and admin.', links: [{ to: '/register', label: 'Sign up' }, { to: '/login', label: 'Log in' }] },
  },
  {
    id: 'lang', words: ['لغه', 'عربي', 'انجليزي', 'language', 'arabic', 'english', 'translate'],
    ar: { text: 'زرار تغيير اللغة (EN) في الشريط العلوي بيبدل الموقع بين العربي والإنجليزي.' },
    en: { text: 'The language button (عربي) in the top bar switches the whole site between English and Arabic.' },
  },
  {
    id: 'list', words: ['سجل عقار', 'اضيف عقار', 'اضافه عقار', 'نشر', 'اعلان', 'صور', 'استيراد', 'اكسل', 'excel', 'import', 'list my', 'add property', 'upload', 'photos', 'xlsx'],
    ar: { text: 'لو إنت وكيل: سجّل دخولك واختار "تسجيل عقار" (صور JPG/PNG/WebP حتى 5 ميجا، وفيديو MP4 حتى 100 ميجا). وتقدر كمان تستورد عقارات كتير من ملف Excel من صفحة "إدارة العقارات".', links: [{ to: '/agent/new', label: 'تسجيل عقار' }, { to: '/agent/properties', label: 'إدارة العقارات' }] },
    en: { text: 'If you are an agent: log in and choose "Register property" (JPG/PNG/WebP photos up to 5 MB, MP4 video up to 100 MB). You can also import many properties from an Excel file on the "Manage properties" page.', links: [{ to: '/agent/new', label: 'Register property' }, { to: '/agent/properties', label: 'Manage properties' }] },
  },
  {
    id: 'count', words: ['كام عقار', 'عدد العقارات', 'كم عقار', 'how many', 'number of properties', 'count'],
    dynamic: 'count',
  },
  {
    id: 'thanks', words: ['شكرا', 'تسلم', 'ممتاز', 'thanks', 'thank you', 'great', 'bye', 'مع السلامه'],
    ar: { text: 'العفو! لو احتجت أي حاجة تانية أنا موجود.' },
    en: { text: 'You are welcome! I am here if you need anything else.' },
  },
];

export const FALLBACK = {
  ar: { text: 'مش متأكد إني فهمت سؤالك. جرّب واحد من الأسئلة السريعة، أو اكتب كلمة زي: بحث، طلب شراء، مفضلة، أقساط. ولأي تفاصيل عن عقار معين، كلّم الوكيل من صفحة العقار.' },
  en: { text: 'I am not sure I understood. Try one of the quick questions, or type a word like: search, purchase request, favorites, installments. For details about a specific property, contact its agent from the property page.' },
};

export const QUICK = [
  { id: 'search', ar: 'إزاي أبحث عن عقار؟', en: 'How do I search?' },
  { id: 'request', ar: 'إزاي أطلب شراء؟', en: 'How do I request to buy?' },
  { id: 'pay', ar: 'إزاي أتابع الأقساط؟', en: 'How do I follow installments?' },
  { id: 'fav', ar: 'المفضلة', en: 'Favorites' },
  { id: 'list', ar: 'أنا وكيل: إزاي أضيف عقارات؟', en: 'I am an agent: how do I add properties?' },
];

/** Returns { intent, place } for a user message. Score = longest matching keyword wins. */
export function match(text) {
  const n = ` ${norm(text)} `;
  let best = null; let bestLen = 0;
  for (const it of INTENTS) {
    for (const w of it.words) {
      const nw = norm(w);
      if (!nw) continue;
      const hit = nw.length <= 3 ? n.includes(` ${nw} `) : n.includes(nw);
      if (hit && nw.length > bestLen) { best = it; bestLen = nw.length; }
    }
  }
  return { intent: best, place: findPlace(text) };
}
