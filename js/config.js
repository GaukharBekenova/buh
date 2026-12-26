/**
 * Конфигурация сайта — редактируйте этот файл.
 * Пустые поля ("" / null) скрываются в интерфейсе и не показываются как факты.
 */
window.SITE_CONFIG = {
  // ——— Основное ———
  fullName: "Бекенова Гаухар Забкеновна",
  shortName: "Гаухар Бекенова",
  role: "Бухгалтер для ИП и ТОО | Налоговый консультант",
  tagline: "Прозрачный учёт и налоговая поддержка для бизнеса в Астане и по Казахстану",

  // ——— Контакты ———
  phone: "+77021644984",
  whatsapp: "+77021644984",
  email: "Gaukhar8453@gmail.com",
  instagram: "gaukharzabkenkyzy",
  tiktok: "zabkenkyzygaukhar",
  city: "Астана",
  officeAddress: "ул. Куйши Дина, дом 17, офис 614",
  mapUrl:
    "https://2gis.kz/astana/geo/70000001116021370?inv_by=4f9f99d3a2a14dd4bf4c561e67a96393&inv_ts=1796458168",
  // Реквизиты ИП (для документов / политики)
  legalName: "ИП Бекенова Гаухар Забкеновна",
  address: "Астана, пр. Шәкәрім Құдайбердіұлы, дом 24/1, кв/офис 144",
  iin: "840713450350",
  bank: 'АО "Kaspi Bank"',
  kbe: "19",
  bik: "CASPKZKA",
  account: "KZ59722S000054742670",
  privacyPdf: "assets/docs/politika-konfidencialnosti.pdf",

  // ——— О специалисте ———
  about: {
    bio: [
      "Меня зовут Гаухар Бекенова. Я профессиональный бухгалтер Республики Казахстан с опытом работы главным бухгалтером более 15 лет.",
      "В работе важны точность и понятное общение. Если нахожу расхождение в учёте, показываю, где оно возникло, как влияет на отчётность и что нужно исправить."
    ],
    facts: [
      "Главный бухгалтер — более 15 лет",
      "ИП и ТОО, в том числе с НДС",
      "1С, зарплата, налоги, отчётность",
      "IT, сельское хозяйство, образование, ЧСИ, Astana Hub"
    ]
  },

  // ——— SEO / публикация ———
  // После публикации обновите siteUrl на фактический адрес
  siteUrl: "https://gaukharbekenova.github.io/buh/",
  sitePath: "/buh/",
  ogImage: "assets/images/hero.jpg",

  // ——— Новости (последние посты Instagram; обновляет GitHub Actions) ———
  news: [
    {
      id: "DhZc_iwOR1f",
      url: "https://www.instagram.com/p/DhZc_iwOR1f/",
      date: "2026-12-26",
      image: "assets/images/news/DhZc_iwOR1f",
      caption:
        "С 23 декабря изменились правила входа в кабинет налогоплательщика ИСНА. Теперь авторизация проходит в два этапа: вход через ЭЦП или Digital ID, затем подтверждение через SMS-код либо логин и пароль.",
      captionEn:
        "From 23 December the rules for logging in to the ISNA taxpayer account changed. Authorization now takes two steps: log in with an EDS or Digital ID, then confirm with an SMS code or a login and password.",
      captionKk:
        "23 желтоқсаннан бастап ИСНА салық төлеуші кабинетіне кіру ережелері өзгерді. Енді авторизация екі кезеңнен тұрады: ЭЦҚ немесе Digital ID арқылы кіру, содан кейін SMS-код не логин мен құпиясөз арқылы растау."
    },
    {
      id: "DhYi5buItKE",
      url: "https://www.instagram.com/p/DhYi5buItKE/",
      date: "2026-12-26",
      image: "assets/images/news/DhYi5buItKE",
      caption:
        "Не закрывайте 2026 год, пока не проверите свою 1С. Минус в кассе, задвоенные проводки, НДС не сходится с формой 300.00: такие ошибки могут всплыть уже при сдаче годовой отчётности.",
      captionEn:
        "Do not close 2026 until you check your 1C. A cash shortfall, duplicated entries, VAT that does not match form 300.00: such errors can surface when annual reports are filed.",
      captionKk:
        "2026 жылды 1С базаңызды тексермей жаппаңыз. Кассадағы минус, қайталанған өткізбелер, ҚҚС 300.00 нысанымен сәйкес келмейді: мұндай қателер жылдық есептілікті тапсырғанда шығуы мүмкін."
    },
    {
      id: "DhTZjoSojym",
      url: "https://www.instagram.com/p/DhTZjoSojym/",
      date: "2026-12-24",
      image: "assets/images/news/DhTZjoSojym",
      caption:
        "Заработали больше, чем думали? Можно получить штраф 20%. Если КПН за год выше начисленных авансов больше чем на 20%, штраф составит 20% от суммы превышения.",
      captionEn:
        "Earned more than you expected? You may receive a 20% fine. If corporate income tax for the year is more than 20% above the accrued advances, the fine is 20% of the excess amount.",
      captionKk:
        "Ойлағаннан көп таптыңыз ба? 20% айыппұл алуға болады. Егер жылдық корпоративтік табыс салығы есептелген аванстардан 20%-дан астам жоғары болса, айыппұл асып кету сомасының 20%-ын құрайды."
    }
  ],

  // ——— Подвал ———
  copyrightOrg: 'ТОО "iStep KZ"',
  year: new Date().getFullYear()
};
