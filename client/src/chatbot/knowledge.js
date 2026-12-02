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
    id: 'pay', words: ['قسط', 'اقساط', 'تقسيط', 'دفع', 'ادفع', 'هدفع', 'مدفوعات', 'سداد', 'اسدد', 'installment', 'installments', 'payment', 'payments', 'pay', 'paying'],
    ar: { text: 'الدفع في الموقع بيتم على أقساط: بعد ما المسؤول يوافق على الشراء بيتعمل جدول بـ 4 أقساط متساوية (قسط كل 3 شهور تقريباً). تقدر تتابع المستحق والمدفوع والمتأخر من صفحة "المدفوعات". مفيش دفع أونلاين بالكارت من الموقع، المسؤول هو اللي بيسجّل الدفعة ويطلع إيصال.', links: [{ to: '/payments', label: 'المدفوعات' }] },
    en: { text: 'Payment is by installments: once the admin approves a purchase, a plan of 4 equal installments is created (about one every 3 months). Follow what is due, paid and overdue on the Payments page. There is no online card payment on the site: the admin records each payment and issues a receipt.', links: [{ to: '/payments', label: 'Payments' }] },
  },
  {
    id: 'online_pay', words: ['كارت', 'فيزا', 'فودافون', 'كاش', 'انستاباي', 'بطاقه', 'تحويل', 'اونلاين', 'card', 'visa', 'mastercard', 'online', 'cash', 'transfer', 'bank'],
    ar: { text: 'الموقع مفيهوش دفع أونلاين (كارت أو محفظة أو تحويل). الدفعات بتتسجل من المسؤول بعد ما تدفع، وبتظهر عندك في "المدفوعات" برقم إيصال. اتفق على طريقة الدفع مع الوكيل أو المسؤول.', links: [{ to: '/payments', label: 'المدفوعات' }] },
    en: { text: 'The site has no online payment (card, wallet or transfer). Payments are recorded by the admin after you pay, and they show on your Payments page with a receipt number. Agree the payment method with the agent or the admin.', links: [{ to: '/payments', label: 'Payments' }] },
  },
  {
    id: 'plan', words: ['كام قسط', 'عدد الاقساط', 'قيمه القسط', 'موعد القسط', 'مواعيد', 'مقدم', 'فايده', 'فوايد', 'فوائد', 'how many installments', 'down payment', 'interest', 'due date', 'schedule'],
    ar: { text: 'الخطة الحالية: 4 أقساط متساوية، قيمة كل قسط = سعر العقار ÷ 4، وميعادهم كل 91 يوم تقريباً من تاريخ موافقة المسؤول. مفيش مقدم أو فوايد في النظام حالياً. لأي ترتيب مختلف اتكلم مع الوكيل.', links: [{ to: '/payments', label: 'المدفوعات' }] },
    en: { text: 'The current plan is 4 equal installments, each one a quarter of the property price, due about every 91 days after the admin approves. The system has no down payment or interest at the moment. For any different arrangement, talk to the agent.', links: [{ to: '/payments', label: 'Payments' }] },
  },
  {
    id: 'receipt', words: ['ايصال', 'وصل', 'فاتوره', 'اثبات', 'receipt', 'invoice', 'proof'],
    ar: { text: 'بعد ما المسؤول يسجّل دفعتك بيطلع لها رقم إيصال (RCPT-...) وبيظهر في صفحة "المدفوعات" جنب القسط، والقسط بيتحول لـ "مدفوع".', links: [{ to: '/payments', label: 'المدفوعات' }] },
    en: { text: 'When the admin records your payment, it gets a receipt number (RCPT-...) shown next to the installment on the Payments page, and the installment becomes "paid".', links: [{ to: '/payments', label: 'Payments' }] },
  },
  {
    id: 'overdue', words: ['متاخر', 'اتاخرت', 'تاخير', 'غرامه', 'فاتني', 'overdue', 'late', 'missed', 'penalty', 'fine'],
    ar: { text: 'القسط اللي عدّى ميعاده من غير سداد بيظهر "متأخر" في صفحة "المدفوعات". مفيش غرامات بتتحسب في النظام، فكلّم الوكيل أو المسؤول وسدّد في أقرب وقت.', links: [{ to: '/payments', label: 'المدفوعات' }] },
    en: { text: 'An installment past its due date without payment shows as "overdue" on the Payments page. The system does not calculate penalties, so contact the agent or the admin and pay as soon as you can.', links: [{ to: '/payments', label: 'Payments' }] },
  },
  {
    id: 'flow', words: ['حاله الطلب', 'طلبي', 'طلباتي', 'مراحل', 'خطوات', 'بعد الطلب', 'بيحصل ايه', 'بعد ما ابعت', 'بعد ما اطلب', 'وافق', 'اترفض', 'مرفوض', 'مقبول', 'قبل الطلب', 'رفض', 'ما حصل', 'steps', 'process', 'my request', 'my requests', 'approved', 'rejected', 'accepted', 'declined', 'pending', 'after i request'],
    ar: { text: 'مراحل الطلب: 1) تبعت "اطلب شراء" وتفضل "قيد الانتظار". 2) الوكيل يقبل أو يرفض؛ لو قبل، العقار بيتحوّل لـ "محجوز". 3) المسؤول يوافق أو يرفض الصفقة؛ لو وافق العقار بيبقى "مباع" ويتعمل عقد وجدول أقساط، ولو رفض العقار بيرجع "متاح". كل ده بتتابعه من "طلباتي".', links: [{ to: '/requests', label: 'طلباتي' }] },
    en: { text: 'Request steps: 1) You press "Request to buy" and it stays "pending". 2) The agent accepts or declines; if accepted, the property becomes "Reserved". 3) The admin approves or rejects the deal; if approved the property is "Sold" and a contract and installment plan are created, if rejected the property goes back to "Available". You follow all of it in "My Requests".', links: [{ to: '/requests', label: 'My requests' }] },
  },
  {
    id: 'contract', words: ['عقد', 'العقد', 'عقود', 'contract', 'contracts'],
    ar: { text: 'بعد موافقة المسؤول على الصفقة بيتعمل عقد بيع قياسي مع جدول الأقساط، وتفاصيل الصفقة بتظهر في "طلباتي" و"المدفوعات". لأي تعديل في شروط العقد اتكلم مع الوكيل.', links: [{ to: '/requests', label: 'طلباتي' }] },
    en: { text: 'After the admin approves the deal, a standard sale contract is created together with the installment plan. The deal details appear in "My Requests" and "Payments". For any change to the contract terms, talk to the agent.', links: [{ to: '/requests', label: 'My requests' }] },
  },
  {
    id: 'price', words: ['سعر', 'اسعار', 'الاسعار', 'تكلفه', 'بكام', 'كام سعر', 'تفاوض', 'خصم', 'اوفر', 'غالي', 'price', 'prices', 'cost', 'how much', 'negotiate', 'discount', 'offer'],
    ar: { text: 'سعر كل عقار مكتوب في صفحته بالجنيه المصري، وهو اللي بيتسجل في الصفقة. لو عايز تتفاوض أو تسأل عن خصم، استخدم "اسأل الوكيل" في صفحة العقار. وتقدر تفلتر بالسعر من صفحة البحث.', links: [{ to: '/search', label: 'افتح البحث' }] },
    en: { text: 'Each property page shows its price in Egyptian pounds, and that is the amount recorded in the deal. To negotiate or ask about a discount, use "Ask the agent" on the property page. You can also filter by price on the Search page.', links: [{ to: '/search', label: 'Open search' }] },
  },
  {
    id: 'visit', words: ['معاينه', 'زياره', 'اشوف العقار', 'موعد معاينه', 'ازور', 'اعاين', 'visit', 'viewing', 'tour', 'see the property', 'inspect'],
    ar: { text: 'الموقع مفيهوش حجز مواعيد معاينة. كلّم الوكيل من بيانات التواصل في صفحة العقار (الهاتف أو البريد) أو ابعتله سؤال من "اسأل الوكيل" واتفقوا على ميعاد.' },
    en: { text: 'The site has no viewing booking. Contact the agent using the phone or email on the property page, or send a message with "Ask the agent", and agree on a time.' },
  },
  {
    id: 'rent', words: ['ايجار', 'للايجار', 'استاجر', 'اجار', 'rent', 'rental', 'lease', 'for rent'],
    ar: { text: 'الطلبات في الموقع طلبات شراء بس. فيه حالة "مؤجر" للعقار، لكن لو عايز تستأجر اسأل الوكيل عن العقار من صفحته.' },
    en: { text: 'Requests on the site are purchase requests only. A property can have the "Rented" status, but to rent one, ask its agent from the property page.' },
  },
  {
    id: 'media', words: ['صور العقار', 'فيديو', 'معرض', 'gallery', 'video', 'pictures', 'images'],
    ar: { text: 'صفحة كل عقار فيها معرض صور وفيديو (لو الوكيل رفع) ومعلومات الغرف والمساحة والموقع وحالة العقار.' },
    en: { text: 'Each property page has a photo gallery and a video (if the agent uploaded one), plus rooms, area, location and status.' },
  },
  {
    id: 'password', words: ['باسورد', 'كلمه السر', 'كلمه المرور', 'نسيت', 'غير الباسورد', 'بروفايل', 'بياناتي', 'ملفي', 'password', 'forgot', 'profile', 'my details', 'change my'],
    ar: { text: 'من صفحة "ملفي الشخصي" تقدر تعدل بياناتك وتغيّر كلمة المرور (بعد تسجيل الدخول). لو نسيت كلمة المرور ومش قادر تدخل، كلّم المسؤول.', links: [{ to: '/profile', label: 'ملفي الشخصي' }] },
    en: { text: 'From the "Profile" page you can edit your details and change your password (after logging in). If you forgot your password and cannot log in, contact the admin.', links: [{ to: '/profile', label: 'Profile' }] },
  },
  {
    id: 'agent_work', words: ['اقبل طلب', 'ارفض طلب', 'طلبات العملاء', 'اغير الحاله', 'احدث الحاله', 'تعديل عقار', 'احذف عقار', 'استفسارات', 'accept a request', 'decline', 'customer requests', 'update status', 'edit property', 'delete property', 'inquiries'],
    ar: { text: 'لو إنت وكيل: من "الطلبات" تقبل أو ترفض طلبات الشراء على عقاراتك، ومن "الاستفسارات" ترد على أسئلة العملاء، ومن "إدارة العقارات" تعدّل العقار أو تغيّر حالته أو تحذفه.', links: [{ to: '/agent/requests', label: 'الطلبات' }, { to: '/agent/inquiries', label: 'الاستفسارات' }, { to: '/agent/properties', label: 'إدارة العقارات' }] },
    en: { text: 'If you are an agent: in "Requests" you accept or decline purchase requests on your properties, in "Inquiries" you answer client questions, and in "Manage properties" you edit a property, change its status or delete it.', links: [{ to: '/agent/requests', label: 'Requests' }, { to: '/agent/inquiries', label: 'Inquiries' }, { to: '/agent/properties', label: 'Manage properties' }] },
  },
  {
    id: 'admin_work', words: ['تقرير', 'تقارير', 'تصدير', 'المستخدمين', 'سجل النشاط', 'النشاط', 'اوافق على صفقه', 'الصفقات', 'report', 'reports', 'export', 'users', 'activity log', 'transactions', 'approve a deal'],
    ar: { text: 'لو إنت مسؤول: من "الصفقات" توافق أو ترفض الصفقة، ومن "المدفوعات" تسجّل الدفعات، ومن "التقارير" تصدّر تقرير Excel أو ملف العملاء CSV، ومن "المستخدمون" تفعّل أو توقف الحسابات وتغيّر الأدوار، و"سجل النشاط" بيسجل كل العمليات.', links: [{ to: '/admin/transactions', label: 'الصفقات' }, { to: '/admin/reports', label: 'التقارير' }, { to: '/admin/users', label: 'المستخدمون' }] },
    en: { text: 'If you are an admin: in "Transactions" you approve or reject deals, in "Payments" you record payments, in "Reports" you export the Excel report or the clients CSV, in "Users" you enable or disable accounts and change roles, and the "Activity log" records every action.', links: [{ to: '/admin/transactions', label: 'Transactions' }, { to: '/admin/reports', label: 'Reports' }, { to: '/admin/users', label: 'Users' }] },
  },
  {
    id: 'help', words: ['ايه اللي تقدر', 'تقدر تعمل', 'مساعده', 'ساعدني', 'help', 'what can you do', 'menu', 'options'],
    ar: { text: 'أقدر أشرحلك: البحث عن عقار، طلب الشراء ومراحله، الأقساط والدفع والإيصالات، العقد، المفضلة، التواصل مع الوكيل، الحساب وكلمة المرور، وشغل الوكيل والمسؤول. اكتب سؤالك أو اختار من تحت.' },
    en: { text: 'I can explain: searching, purchase requests and their steps, installments, payment and receipts, the contract, favorites, contacting the agent, your account and password, and the agent and admin tools. Type your question or pick one below.' },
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
  { id: 'pay', ar: 'الدفع بيتم ازاي؟', en: 'How does payment work?' },
  { id: 'flow', ar: 'مراحل الطلب', en: 'Request steps' },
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
      const hit = nw.length <= 3 ? new RegExp(`(^| )(ال|وال|بال|لل|و|ب|ل)?${nw}( |$)`).test(n.trim()) : n.includes(nw);
      if (hit && nw.length > bestLen) { best = it; bestLen = nw.length; }
    }
  }
  return { intent: best, place: findPlace(text) };
}
