/* SITE: listings, articles and website texts taken from the TAM Real Estate website. The sample data (js/sample-data.js) is built from it. */
"use strict";
var SITE = {
  "listings": [
    {
      "id": "ww-villas",
      "types": ["villa","compound"],
      "loc": "wakra",
      "img": "promenade",
      "excl": true,
      "beds": [5,6],
      "units": 159,
      "amen": ["pool","gym","parking","security","play","sports","retail"],
      "name": {"en":"Al Wukair Walk Villas","ar":"فلل الوكير ووك"},
      "area": {"en":"Al Wukair, Al Wakra","ar":"الوكير، الوكرة"},
      "unitLabel": {"en":"159 villas","ar":"159 فيلا"},
      "desc": {
        "en": "Spacious 5 and 6 bedroom villas in Al Wukair Walk, an integrated community in Doha South that TAM Real Estate manages and markets exclusively. Shops, cafés, healthcare and sports facilities are on your doorstep, with a private club for residents.",
        "ar": "فلل واسعة من 5 و6 غرف نوم في الوكير ووك، المجتمع المتكامل جنوب الدوحة الذي تديره وتسوّق له حصريًا شركة تم العقارية. المتاجر والمقاهي والرعاية الصحية والمرافق الرياضية على بُعد خطوات، مع نادٍ خاص للسكان."
      },
      "feats": [
        {"i":"bed","en":"5 and 6 bedroom villas","ar":"فلل من 5 و6 غرف نوم"},
        {
          "i": "wave",
          "en": "Private club with swimming pool, indoor and outdoor gyms, a library and a children's cinema room",
          "ar": "نادٍ خاص يضم مسبحًا وصالات رياضية داخلية وخارجية ومكتبة وقاعة سينما للأطفال"
        },
        {
          "i": "ball",
          "en": "Football, basketball, tennis and padel courts, plus golf and karting",
          "ar": "ملاعب لكرة القدم وكرة السلة والتنس والبادل، إلى جانب الغولف والكارتينغ"
        },
        {
          "i": "bag",
          "en": "Shops, cafés, restaurants, pharmacies and clinics within the community",
          "ar": "متاجر ومقاهٍ ومطاعم وصيدليات وعيادات داخل المجتمع"
        },
        {
          "i": "car",
          "en": "Free resident app for transport and delivery, golf carts and electric scooters",
          "ar": "تطبيق مجاني للسكان للتنقل والتوصيل، وعربات غولف وسكوترات كهربائية"
        },
        {
          "i": "shield",
          "en": "24/7 security and full internet coverage",
          "ar": "أمن على مدار الساعة وتغطية كاملة بالإنترنت"
        }
      ],
      "gallery": ["promenade","family","sports","wellness","cafes"],
      "purposes": ["rent","buy"],
      "price": {"rent":20000,"buy":3200000}
    },
    {
      "id": "ww-apts",
      "types": ["apartment"],
      "loc": "wakra",
      "img": "cafes",
      "excl": true,
      "beds": null,
      "units": 64,
      "amen": ["pool","gym","parking","security","play","sports","retail"],
      "name": {"en":"Al Wukair Walk Apartments","ar":"شقق الوكير ووك"},
      "area": {"en":"Al Wukair, Al Wakra","ar":"الوكير، الوكرة"},
      "unitLabel": {"en":"64 apartments","ar":"64 شقة"},
      "desc": {
        "en": "Apartments within Al Wukair Walk, sharing the community's full set of facilities: shopping and dining, healthcare, banking, sports and a private residents' club.",
        "ar": "شقق داخل الوكير ووك تتمتع بجميع مرافق المجتمع: التسوق والمطاعم والرعاية الصحية والخدمات المصرفية والرياضة ونادٍ خاص للسكان."
      },
      "feats": [
        {"i":"bldg","en":"64 apartments within the community","ar":"64 شقة داخل المجتمع"},
        {
          "i": "wave",
          "en": "Private club with swimming pool, gyms, a library and a children's cinema room",
          "ar": "نادٍ خاص يضم مسبحًا وصالات رياضية ومكتبة وقاعة سينما للأطفال"
        },
        {
          "i": "bag",
          "en": "Shops, cafés, restaurants, healthcare and banking on site",
          "ar": "متاجر ومقاهٍ ومطاعم ورعاية صحية وخدمات مصرفية في الموقع"
        },
        {
          "i": "ball",
          "en": "Sports courts for football, basketball, tennis and padel",
          "ar": "ملاعب لكرة القدم وكرة السلة والتنس والبادل"
        },
        {
          "i": "car",
          "en": "Free resident app for transport and delivery",
          "ar": "تطبيق مجاني للسكان للتنقل والتوصيل"
        },
        {
          "i": "shield",
          "en": "24/7 security and full internet coverage",
          "ar": "أمن على مدار الساعة وتغطية كاملة بالإنترنت"
        }
      ],
      "gallery": ["cafes","wellness","family","sports","promenade"],
      "purposes": ["rent","buy"],
      "price": {"rent":7500,"buy":950000}
    },
    {
      "id": "ww-retail",
      "types": ["commercial"],
      "loc": "wakra",
      "img": "retail",
      "excl": true,
      "beds": null,
      "units": null,
      "amen": ["parking","security"],
      "name": {"en":"Al Wukair Walk Retail & F&B Units","ar":"وحدات التجزئة والمطاعم في الوكير ووك"},
      "area": {"en":"Al Wukair, Al Wakra","ar":"الوكير، الوكرة"},
      "size": {"en":"From 50 sqm","ar":"من 50 م²"},
      "desc": {
        "en": "Shop units on Al Wukair Walk's commercial promenade, suited to cafés, restaurants and retail brands. Standard units are 50 sqm and can be combined into larger spaces, serving a community of 159 villas and 64 apartments.",
        "ar": "محلات على الممشى التجاري في الوكير ووك، مناسبة للمقاهي والمطاعم والعلامات التجارية. مساحة الوحدة القياسية 50 م² ويمكن دمج الوحدات لمساحات أكبر، لخدمة مجتمع يضم 159 فيلا و64 شقة."
      },
      "feats": [
        {
          "i": "ruler",
          "en": "Standard units of 50 sqm, combinable into 100 sqm, 200 sqm or larger",
          "ar": "وحدات قياسية بمساحة 50 م² يمكن دمجها إلى 100 م² أو 200 م² أو أكثر"
        },
        {"i":"height","en":"5.5 m ground-floor clear height","ar":"ارتفاع صافٍ للطابق الأرضي 5.5 م"},
        {"i":"layers","en":"Mezzanine level available","ar":"طابق ميزانين متاح"},
        {"i":"fan","en":"Outdoor cooled seating area","ar":"منطقة جلوس خارجية مكيّفة"},
        {
          "i": "users",
          "en": "Serves a community of 159 villas and 64 apartments",
          "ar": "تخدم مجتمعًا يضم 159 فيلا و64 شقة"
        }
      ],
      "gallery": ["retail","cafes","promenade","wellness"],
      "purposes": ["rent"],
      "price": {"rent":22000},
      "priceNote": {"en":"per standard 50 sqm unit","ar":"للوحدة القياسية 50 م²"}
    },
    {
      "id": "vb26",
      "types": ["apartment"],
      "loc": "doha",
      "img": "int1",
      "excl": false,
      "beds": null,
      "units": 276,
      "amen": [],
      "name": {"en":"Viva Bahriya 26","ar":"فيفا بحرية 26"},
      "sub": {"en":"Regency Pearl 6","ar":"ريجنسي بيرل 6"},
      "area": {"en":"The Pearl, Doha","ar":"اللؤلؤة، الدوحة"},
      "unitLabel": {"en":"276 units","ar":"276 وحدة"},
      "desc": {
        "en": "Residential units at Viva Bahriya 26 (Regency Pearl 6) on The Pearl, available to rent or buy through TAM Real Estate. Contact our team for current availability.",
        "ar": "وحدات سكنية في فيفا بحرية 26 (ريجنسي بيرل 6) في اللؤلؤة، متاحة للإيجار أو الشراء عبر تم العقارية. تواصل مع فريقنا لمعرفة الوحدات المتاحة حاليًا."
      },
      "feats": [
        {"i":"bldg","en":"276 residential units","ar":"276 وحدة سكنية"},
        {"i":"pin","en":"Located on The Pearl","ar":"في جزيرة اللؤلؤة"},
        {
          "i": "key",
          "en": "Lettings and sales managed by TAM Real Estate",
          "ar": "تتولى تم العقارية إدارة التأجير والبيع"
        },
        {"i":"phone","en":"Contact us for current availability","ar":"تواصل معنا لمعرفة الوحدات المتاحة"}
      ],
      "gallery": ["int1","int2"],
      "purposes": ["rent","buy"],
      "price": {"rent":9000,"buy":1250000}
    }
  ],
  "posts": [
    {
      "id": "b1",
      "img": "promenade",
      "cat": "projects",
      "title": {"en":"Al Wukair Walk: A Complete Lifestyle Destination","ar":"الوكير ووك: وجهة حياة متكاملة"},
      "ex": {
        "en": "Retail, healthcare, banking, sports and a private club, all within one integrated community managed and marketed by TAM Real Estate.",
        "ar": "متاجر ورعاية صحية وخدمات مصرفية ومرافق رياضية ونادٍ خاص، جميعها ضمن مجتمع متكامل تديره وتسوّق له تم العقارية."
      },
      "read": 3,
      "body": {
        "en": "Al Wukair Walk is one of the key projects exclusively managed and marketed by TAM Real Estate, the project’s exclusive partner and a subsidiary of TAM Holding Group. It brings everything a family needs together in one integrated community.\n\n## Shopping, dining and everyday services\n\nA contemporary commercial destination offers a diverse selection of retail stores, cafés and highly rated restaurants. Healthcare is close at hand, with pharmacies, private clinics and diagnostic facilities, and financial services are covered by exchange offices, bank branches and ATMs.\n\n## Getting around\n\nResidents have a dedicated free app for transportation and delivery, along with golf carts and electric scooters for moving around the project.\n\n## Family, sport and leisure\n\nIndoor and outdoor play areas are designed for children, while sports facilities cover football, basketball, tennis and padel, as well as golf and karting. A private club offers a library, swimming pool, indoor and outdoor gyms and a dedicated cinema room for children.\n\n## Built on complete infrastructure\n\nEvery amenity is supported by 24/7 security, comprehensive telecommunications networks and full internet coverage throughout the project.\n\nTo learn more about the opportunities at Al Wukair Walk, contact the TAM Real Estate team.",
        "ar": "يُعد مشروع الوكير ووك أحد أبرز المشاريع التي تديرها وتسوّق لها حصريًا شركة تم العقارية، الشريك الحصري للمشروع وإحدى الشركات التابعة لمجموعة تم القابضة. ويجمع المشروع كل ما تحتاجه العائلة في مجتمع واحد متكامل.\n\n## التسوق والمطاعم والخدمات اليومية\n\nيضم المشروع وجهة تجارية عصرية تشمل تشكيلة متنوعة من المتاجر والمقاهي والمطاعم ذات التقييمات العالية. وتتوفر الرعاية الصحية على مقربة من السكان من خلال الصيدليات والعيادات الخاصة ومرافق التشخيص، إلى جانب الخدمات المالية عبر مكاتب الصرافة وفروع البنوك وأجهزة الصراف الآلي.\n\n## التنقل بسهولة\n\nيحصل السكان على تطبيق مجاني مخصص للتنقل والتوصيل، بالإضافة إلى عربات الغولف والسكوترات الكهربائية للتنقل داخل المشروع.\n\n## العائلة والرياضة والترفيه\n\nصُمّمت مناطق لعب داخلية وخارجية للأطفال، فيما تشمل المرافق الرياضية ملاعب لكرة القدم وكرة السلة والتنس والبادل، إلى جانب الغولف والكارتينغ. كما يوفّر النادي الخاص مكتبة ومسبحًا وصالات رياضية داخلية وخارجية وقاعة سينما مخصصة للأطفال.\n\n## بنية تحتية متكاملة\n\nتدعم جميع المرافق بنية تحتية تشمل الأمن على مدار الساعة، وشبكات اتصالات شاملة، وتغطية كاملة بالإنترنت في جميع أرجاء المشروع.\n\nلمعرفة المزيد عن الفرص المتاحة في الوكير ووك، تواصل مع فريق تم العقارية."
      }
    },
    {
      "id": "b2",
      "img": "retail",
      "cat": "management",
      "title": {
        "en": "How Professional Property Management Protects Your Investment",
        "ar": "كيف تحمي الإدارة الاحترافية للأملاك استثمارك"
      },
      "ex": {
        "en": "Tenants, contracts, rent collection and reporting, plus maintenance and digital services from across TAM Holding Group.",
        "ar": "المستأجرون والعقود وتحصيل الإيجارات والتقارير، إلى جانب خدمات الصيانة والحلول الرقمية من شركات مجموعة تم القابضة."
      },
      "read": 2,
      "body": {
        "en": "Owning a property is only the first step. Keeping it occupied, well maintained and profitable takes daily attention, and that is the work TAM Real Estate takes on for property owners.\n\n## What we handle for owners\n\nOur property management service covers tenants, contracts, rent collection, financial follow-up and periodic reporting, so owners always know how their asset is performing.\n\n## Preserving value, improving returns\n\nEvery decision follows two goals: preserving the value of the property and achieving the best possible return from it.\n\n## One group, complete services\n\nOur services go beyond conventional property management. Through the subsidiaries of TAM Holding Group, owners also receive facilities management and maintenance services from Cleany, and technology solutions and digital services in collaboration with Saynd Tech.\n\nIf you own a residential or commercial property and want it managed professionally, our team is ready to help.",
        "ar": "امتلاك العقار هو الخطوة الأولى فقط؛ فالحفاظ على إشغاله وصيانته وتحقيق عائد منه يتطلب متابعة يومية، وهذا ما تتولاه تم العقارية نيابةً عن الملاك.\n\n## ما نتولاه نيابةً عن الملاك\n\nتشمل خدمة إدارة الأملاك لدينا المستأجرين، والعقود، وتحصيل الإيجارات، والمتابعة المالية، وإعداد التقارير الدورية، ليبقى المالك على اطلاع دائم بأداء عقاره.\n\n## الحفاظ على القيمة وتحسين العائد\n\nنعمل وفق هدفين واضحين: الحفاظ على قيمة العقار، وتحقيق أفضل عائد ممكن منه.\n\n## مجموعة واحدة وخدمات متكاملة\n\nلا تقتصر خدماتنا على الإدارة العقارية، بل تمتد عبر الشركات التابعة لمجموعة تم القابضة لتشمل خدمات المرافق والصيانة من خلال شركة كليني، والحلول والخدمات التقنية بالتعاون مع شركة سايند تك.\n\nإذا كنت تملك عقارًا سكنيًا أو تجاريًا وتبحث عن إدارة احترافية له، ففريقنا جاهز لمساعدتك."
      }
    },
    {
      "id": "b3",
      "img": "cafes",
      "cat": "marketing",
      "title": {"en":"How We Market Properties to the Right Audience","ar":"كيف نسوّق العقارات للجمهور المناسب"},
      "ex": {
        "en": "A strong network, an integrated promotional strategy and market analysis that guides every decision.",
        "ar": "شبكة واسعة، واستراتيجية ترويجية متكاملة، وتحليل للسوق يوجّه كل قرار."
      },
      "read": 3,
      "body": {
        "en": "A well-presented property reaches the right buyer or tenant faster. At TAM Real Estate, marketing starts with relationships, not only listings.\n\n## A network built for real estate\n\nWe work with an extensive network of property owners, investors and real estate marketers with a strong interest in the sector. That network gives every property direct access to its target audience.\n\n## An integrated promotional strategy\n\nWe extend that reach with professional content creation, leading real estate platforms, social media channels and targeted advertising campaigns across multiple platforms.\n\n## Decisions backed by analysis\n\nOur consulting team studies property prices, locations, market trends and investment opportunities, so investors and owners can make well-informed, strategic decisions.\n\n## From listing to signed deal\n\nAs a trusted intermediary for sales, purchases and leasing, we handle negotiations and oversee every step of the transaction with professionalism and efficiency.\n\nThinking of selling, leasing or investing? Talk to our team.",
        "ar": "العقار المعروض بشكل احترافي يصل إلى المشتري أو المستأجر المناسب بشكل أسرع. وفي تم العقارية، يبدأ التسويق بالعلاقات قبل الإعلانات.\n\n## شبكة مبنية للقطاع العقاري\n\nنعمل مع شبكة واسعة من الملاك والمستثمرين والمسوقين المهتمين بالقطاع العقاري، ما يمنح كل عقار وصولًا مباشرًا إلى جمهوره المستهدف.\n\n## استراتيجية ترويجية متكاملة\n\nنعزز هذا الوصول بالمحتوى الاحترافي، والمنصات العقارية الرائدة، ووسائل التواصل الاجتماعي، والحملات الإعلانية الموجّهة عبر منصات متعددة.\n\n## قرارات مبنية على التحليل\n\nيدرس فريق الاستشارات لدينا أسعار العقارات والمواقع واتجاهات السوق والفرص الاستثمارية، لمساعدة المستثمرين والملاك على اتخاذ قرارات مدروسة.\n\n## من العرض حتى إتمام الصفقة\n\nبصفتنا وسيطًا عقاريًا موثوقًا في البيع والشراء والتأجير، نتولى التفاوض ونتابع كل خطوة من إجراءات الصفقة باحترافية وكفاءة.\n\nهل تفكر في البيع أو التأجير أو الاستثمار؟ تحدّث مع فريقنا."
      }
    }
  ],
  "site": {
    "phone": "+974 3133 3472",
    "whatsapp": "97431333472",
    "email": "info@tam.com.qa",
    "office": {"en":"Lusail, Doha, Qatar","ar":"لوسيل، قطر"},
    "hours": {"en":"Sat - Thu","ar":"السبت - الخميس"},
    "social": {
      "instagram": "https://www.instagram.com/tamreastate",
      "tiktok": "https://www.tiktok.com/@tam_real_estate",
      "snapchat": "https://www.snapchat.com/add/tam_realestate",
      "facebook": "https://www.facebook.com/share/1d8BzzW4qn/",
      "youtube": "https://youtube.com/@tamrealestate-r7x",
      "links": "https://tam.com.qa/links/"
    },
    "stats": [
      {"prefix":"","value":500,"label":{"en":"Properties","ar":"العقارات"}},
      {"prefix":"+","value":2000,"label":{"en":"Clients","ar":"العملاء"}},
      {"prefix":"","value":15,"label":{"en":"Years of Experience","ar":"سنوات الخبرة"}}
    ]
  },
  "text": {
    "about.eyebrow": {"en":"About Us","ar":"عن الشركة"},
    "about.title": {"en":"TAM Real Estate","ar":"تم العقارية"},
    "about.motto": {"en":"Building Trust. Creating Value.","ar":"نبني الثقة. ونصنع القيمة."},
    "about.p1": {
      "en": "TAM Real Estate was established in 2026 in Lusail, Qatar, under the sponsorship of Zayam Investment and TAM Holding Group, as a distinctive addition to the real estate and investment sector and a strategic player in Qatar’s property market. TAM Real Estate provides a comprehensive range of real estate services, including the sale and purchase of residential and commercial properties, real estate project development, property management, and investment consultancy for investors seeking to enter and explore opportunities within the real estate market. The company is committed to delivering its services with a strong focus on quality, transparency, and professional standards.",
      "ar": "تأسست شركة تم العقارية سنة 2026 بلوسيل، قطر، برعاية شركة زيام للاستثمار ومجموعة تم القابضة، لتكون إضافة نوعية إلى قطاع العقارات والاستثمار في السوق العقاري. تُعد شركة تم العقارية واحدة من الشركات الرائدة في مجال العقارات، وقد حققت نجاحًا ملحوظًا خلال مسيرتها بفضل التزامها بالجودة والشفافية في التعامل مع العملاء. تقدم الشركة مجموعة متكاملة من الخدمات العقارية تشمل بيع وشراء العقارات السكنية والتجارية، وتطوير المشاريع العقارية، وإدارة الأملاك، بالإضافة إلى الاستشارات الاستثمارية للمستثمرين الراغبين في دخول السوق العقاري."
    },
    "about.p2": {
      "en": "The company is supported by a team of highly qualified experts and specialists with in-depth knowledge of the local real estate market and its evolving trends. This enables TAM Real Estate to develop innovative property solutions that respond to the diverse needs of clients and investors. The company has also successfully developed and acquired exclusive residential and commercial properties, earning the trust of a growing client base through its commitment to quality, timely delivery, and professional service. TAM Real Estate’s success is driven by a clear vision centered on continuous innovation, the adoption of modern technologies in real estate marketing, and the development of long-term relationships with clients and strategic partners. The company also seeks to contribute to the urban development of the communities in which it operates through contemporary designs that address community needs while respecting the surrounding environment. TAM Real Estate continues to pursue sustainable growth and strengthen its position in the real estate market by introducing new projects that align with clients’ expectations and respond to evolving market requirements. Through its integrated services, market expertise, and commitment to quality and transparency, the company aims to provide reliable real estate opportunities and create sustainable value for its clients, investors, and partners.",
      "ar": "يعمل في الشركة فريق من الخبراء والمختصين ذوي الكفاءة العالية، الذين يمتلكون معرفة عميقة بالسوق المحلي واتجاهاته، مما يمكّن الشركة من تقديم حلول عقارية مبتكرة تلبي احتياجات العملاء المختلفة. وقد نجحت الشركة في تملّك مشاريع سكنية وتجارية حصرية، وحصلت على ثقة آلاف العملاء بفضل التزامها بالمواعيد وجودة التسليم. ويُعزى نجاح الشركة إلى رؤيتها الواضحة القائمة على الابتكار المستمر، واستخدام أحدث التقنيات في التسويق العقاري، والحرص على بناء علاقات طويلة الأمد مع العملاء والشركاء. كما تحرص الشركة على المساهمة في التنمية العمرانية للمناطق التي تعمل بها من خلال تصاميم عصرية تراعي احتياجات المجتمع وتحافظ على البيئة المحيطة. وتسعى تم العقارية باستمرار إلى التوسع وتعزيز مكانتها في السوق العقاري من خلال طرح مشاريع جديدة تواكب تطلعات العملاء وتلبي متطلبات السوق المتغيرة، مما يجعلها خيارًا موثوقًا لكل من يبحث عن استثمار عقاري آمن ومربح."
    },
    "est.place": {"en":"Lusail, Qatar","ar":"لوسيل، قطر"},
    "v1.t": {"en":"Reliability","ar":"الموثوقية"},
    "v1.d": {"en":"Trusted relationships with clients and partners","ar":"ثقة مستمرة مع العملاء والشركاء"},
    "v2.t": {"en":"Quality","ar":"الجودة"},
    "v2.d": {"en":"High standards in every project","ar":"معايير عالية في كل مشروع"},
    "v3.t": {"en":"Long-Term Value","ar":"القيمة طويلة الأمد"},
    "v3.d": {"en":"Investing in a better tomorrow","ar":"استثمار في مستقبل أفضل"},
    "srv.eyebrow": {"en":"Our Services","ar":"خدماتنا"},
    "srv.title": {"en":"Comprehensive Real Estate Solutions","ar":"حلول عقارية متكاملة"},
    "srv.lead": {
      "en": "From marketing and brokerage to property management and consulting, every service is delivered with quality, transparency and professional standards.",
      "ar": "من التسويق والوساطة إلى إدارة الأملاك والاستشارات، نقدّم كل خدمة بأعلى معايير الجودة والشفافية والاحترافية."
    },
    "s1.t": {"en":"Property Marketing","ar":"التسويق العقاري"},
    "s1.d": {
      "en": "At TAM Real Estate, we adopt an advanced approach to real estate marketing, built on a strong foundation of an extensive network and a broad community of property owners, investors, and real estate marketers with a strong interest in the sector. This network provides properties with direct access to their target audiences. We further strengthen this reach through an integrated promotional strategy that combines professional content creation, leading real estate platforms, social media channels, and targeted advertising campaigns across multiple platforms.",
      "ar": "نعتمد في تم العقارية على مفهوم متقدم للتسويق العقاري يبدأ من قاعدة قوية، حيث نمتلك شبكة وشريحة واسعة من الملاك والمستثمرين والمسوقين المهتمين بالقطاع العقاري، مما يمنح العقار وصولًا مباشرًا إلى الفئات المستهدفة. ثم نعزز ذلك باستراتيجية ترويجية متكاملة تشمل المحتوى الاحترافي، والمنصات العقارية، ووسائل التواصل الاجتماعي، والحملات الإعلانية المختلفة."
    },
    "s2.t": {"en":"Real Estate Brokerage","ar":"الوساطة العقارية"},
    "s2.d": {
      "en": "To be a trusted real estate intermediary for the sale, purchase, and leasing of properties, while handling negotiations and overseeing the procedures of real estate transactions with professionalism and efficiency.",
      "ar": "أن نكون الوسيط العقاري الموثوق في بيع وشراء العقارات أو تأجيرها، والتفاوض ومتابعة إجراءات الصفقات العقارية باحترافية."
    },
    "s3.t": {"en":"Property Management","ar":"إدارة الأملاك"},
    "s3.d": {
      "en": "TAM Real Estate provides comprehensive property management services on behalf of property owners, covering tenant management, contracts, rent collection, financial follow-up, and periodic reporting. Our approach is designed to preserve the value of each property while maximizing its potential returns. Our services extend beyond conventional property management to encompass an integrated range of operational and technical solutions through the subsidiaries of TAM Holding Group. These include facilities management and maintenance services through Cleany, as well as technology solutions and digital services in collaboration with Saynd Tech.",
      "ar": "تقدم تم العقارية خدمات متكاملة لإدارة العقارات نيابةً عن الملاك، تشمل المستأجرين، والعقود، وتحصيل الإيجارات، والمتابعة المالية، وإعداد التقارير الدورية، بما يضمن الحفاظ على قيمة العقار وتحقيق أفضل عائد ممكن له. ولا تقتصر خدماتنا على الإدارة العقارية فقط، بل تمتد لتشمل منظومة متكاملة من الخدمات التشغيلية والفنية من خلال الشركات التابعة لمجموعة تم القابضة، وتشمل: خدمات المرافق والصيانة من خلال شركة كليني، والحلول والخدمات التقنية بالتعاون مع شركة سايند تك."
    },
    "s4.t": {"en":"Real Estate Consulting & Analysis","ar":"الاستشارات والتحليل العقاري"},
    "s4.d": {
      "en": "We provide market studies and analysis covering property prices, locations, market trends, and investment opportunities, helping investors and property owners make well-informed and strategic real estate decisions.",
      "ar": "دراسة السوق والأسعار والمواقع والفرص لمساعدة المستثمر أو المالك على اتخاذ قرار أفضل."
    },
    "pt.cleany": {"en":"Cleany","ar":"كليني"},
    "pt.saynd": {"en":"Saynd Tech","ar":"سايند تك"},
    "gl.eyebrow": {"en":"Gallery","ar":"معرض الصور"},
    "gl.title": {"en":"Explore the Project","ar":"استكشف المشروع"},
    "gl.hint": {"en":"Select any image to view it full screen.","ar":"اختر أي صورة لعرضها بملء الشاشة."},
    "cap.promenade": {"en":"The Promenade","ar":"الممشى"},
    "cap.cafes": {"en":"Cafés & Dining","ar":"المقاهي والمطاعم"},
    "cap.retail": {"en":"Retail, Banking & Exchange","ar":"التسوق والبنوك والصرافة"},
    "cap.family": {"en":"Family Play Zone","ar":"منطقة ألعاب العائلة"},
    "cap.wellness": {"en":"Wellness & Medical District","ar":"المنطقة الصحية والطبية"},
    "cap.sports": {"en":"Sports Courts","ar":"الملاعب الرياضية"},
    "cp.eyebrow": {"en":"TAM Real Estate","ar":"تم العقارية"},
    "cp.title": {"en":"Company Profile","ar":"الملف التعريفي"},
    "cp.lead": {
      "en": "Discover TAM Real Estate. Choose a document and enter your contact details to download it.",
      "ar": "تعرّف على تم العقارية. اختر مستندًا وأدخل بيانات التواصل لتحميله."
    },
    "d1.title": {"en":"Company Profile – TAM Real Estate","ar":"الملف التعريفي – تم العقارية"},
    "d1.desc": {
      "en": "Who we are, our vision and core values, our services and our flagship project, Al Wukair Walk.",
      "ar": "من نحن، ورؤيتنا وقيمنا، وخدماتنا، ومشروعنا الرئيسي الوكير ووك."
    },
    "d2.title": {"en":"Property Catalogue 2026 (Trial)","ar":"كتالوج العقارات 2026 (تجريبي)"},
    "d2.desc": {"en":"A trial version of our 2026 property catalogue.","ar":"نسخة تجريبية من كتالوج العقارات 2026."},
    "int.invest": {"en":"Investing","ar":"الاستثمار"},
    "int.buy": {"en":"Buying","ar":"الشراء"},
    "int.lease": {"en":"Leasing","ar":"الإيجار"},
    "int.manage": {"en":"Property Management","ar":"إدارة الأملاك"},
    "int.wukair": {"en":"Al Wukair Walk","ar":"الوكير ووك"},
    "int.other": {"en":"Other","ar":"أخرى"},
    "hero.eyebrow": {"en":"Real Estate Investment in Qatar","ar":"الاستثمار العقاري في قطر"},
    "hero.title": {"en":"More Than Properties…A Better Future","ar":"أكثر من مجرد عقارات… نبني قيمة للمستقبل"},
    "hero.lead": {
      "en": "At TAM Real Estate, we create opportunities, build value, and turn visions into real destinations.",
      "ar": "في تم العقارية، نصنع الفرص، ونبني القيمة، ونحوّل الرؤى إلى وجهات حقيقية."
    },
    "ft.tagline": {"en":"More Than Properties... A Better Future","ar":"أكثر من مجرد عقارات... مستقبل أفضل"},
    "nav.home": {"en":"Home","ar":"الرئيسية"},
    "nav.about": {"en":"About","ar":"عن الشركة"},
    "nav.project": {"en":"Our Project","ar":"المشروع"},
    "nav.properties": {"en":"Properties","ar":"العقارات"},
    "nav.services": {"en":"Services","ar":"الخدمات"},
    "nav.blog": {"en":"Blog","ar":"المدونة"},
    "nav.profile": {"en":"Company Profile","ar":"الملف التعريفي"},
    "nav.contact": {"en":"Contact","ar":"تواصل معنا"},
    "dd.rent": {"en":"Properties for rent","ar":"عقارات للإيجار"},
    "dd.buy": {"en":"Properties for sale","ar":"عقارات للبيع"},
    "ft.gallery": {"en":"Gallery","ar":"الصور"},
    "ct.hoursV": {"en":"Sat - Thu","ar":"السبت - الخميس"},
    "ct.officeV": {"en":"Lusail, Doha, Qatar","ar":"لوسيل، قطر"},
    "meta.desc": {
      "en": "TAM Real Estate: real estate investment, brokerage, property management and consulting in Lusail, Qatar. Exclusive partner of Al Wukair Walk.",
      "ar": "تم العقارية: الاستثمار العقاري والوساطة وإدارة الأملاك والاستشارات في لوسيل، قطر. الشريك الحصري لمشروع الوكير ووك."
    }
  }
};
