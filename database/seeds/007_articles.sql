-- The blog's articles from the website (16th draft), so the dashboard starts with what the website shows.
-- Only when there are no articles yet: the dashboard edits them after that.
INSERT INTO articles (slug, category, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, read_minutes, cover, is_featured, published_at)
SELECT * FROM (VALUES
  ('al-wukair-walk', 'projects', 'Al Wukair Walk: A Complete Lifestyle Destination', 'الوكير ووك: وجهة حياة متكاملة', 'Retail, healthcare, banking, sports and a private club, all within one integrated community managed and marketed by TAM Real Estate.', 'متاجر ورعاية صحية وخدمات مصرفية ومرافق رياضية ونادٍ خاص، جميعها ضمن مجتمع متكامل تديره وتسوّق له تم العقارية.', 'Al Wukair Walk is one of the key projects exclusively managed and marketed by TAM Real Estate, the project’s exclusive partner and a subsidiary of TAM Holding Group. It brings everything a family needs together in one integrated community.

## Shopping, dining and everyday services

A contemporary commercial destination offers a diverse selection of retail stores, cafés and highly rated restaurants. Healthcare is close at hand, with pharmacies, private clinics and diagnostic facilities, and financial services are covered by exchange offices, bank branches and ATMs.

## Getting around

Residents have a dedicated free app for transportation and delivery, along with golf carts and electric scooters for moving around the project.

## Family, sport and leisure

Indoor and outdoor play areas are designed for children, while sports facilities cover football, basketball, tennis and padel, as well as golf and karting. A private club offers a library, swimming pool, indoor and outdoor gyms and a dedicated cinema room for children.

## Built on complete infrastructure

Every amenity is supported by 24/7 security, comprehensive telecommunications networks and full internet coverage throughout the project.

To learn more about the opportunities at Al Wukair Walk, contact the TAM Real Estate team.', 'يُعد مشروع الوكير ووك أحد أبرز المشاريع التي تديرها وتسوّق لها حصريًا شركة تم العقارية، الشريك الحصري للمشروع وإحدى الشركات التابعة لمجموعة تم القابضة. ويجمع المشروع كل ما تحتاجه العائلة في مجتمع واحد متكامل.

## التسوق والمطاعم والخدمات اليومية

يضم المشروع وجهة تجارية عصرية تشمل تشكيلة متنوعة من المتاجر والمقاهي والمطاعم ذات التقييمات العالية. وتتوفر الرعاية الصحية على مقربة من السكان من خلال الصيدليات والعيادات الخاصة ومرافق التشخيص، إلى جانب الخدمات المالية عبر مكاتب الصرافة وفروع البنوك وأجهزة الصراف الآلي.

## التنقل بسهولة

يحصل السكان على تطبيق مجاني مخصص للتنقل والتوصيل، بالإضافة إلى عربات الغولف والسكوترات الكهربائية للتنقل داخل المشروع.

## العائلة والرياضة والترفيه

صُمّمت مناطق لعب داخلية وخارجية للأطفال، فيما تشمل المرافق الرياضية ملاعب لكرة القدم وكرة السلة والتنس والبادل، إلى جانب الغولف والكارتينغ. كما يوفّر النادي الخاص مكتبة ومسبحًا وصالات رياضية داخلية وخارجية وقاعة سينما مخصصة للأطفال.

## بنية تحتية متكاملة

تدعم جميع المرافق بنية تحتية تشمل الأمن على مدار الساعة، وشبكات اتصالات شاملة، وتغطية كاملة بالإنترنت في جميع أرجاء المشروع.

لمعرفة المزيد عن الفرص المتاحة في الوكير ووك، تواصل مع فريق تم العقارية.', 3, '/img/promenade.webp', true, now() - interval '9 days'),
  ('property-management', 'management', 'How Professional Property Management Protects Your Investment', 'كيف تحمي الإدارة الاحترافية للأملاك استثمارك', 'Tenants, contracts, rent collection and reporting, plus maintenance and digital services from across TAM Holding Group.', 'المستأجرون والعقود وتحصيل الإيجارات والتقارير، إلى جانب خدمات الصيانة والحلول الرقمية من شركات مجموعة تم القابضة.', 'Owning a property is only the first step. Keeping it occupied, well maintained and profitable takes daily attention, and that is the work TAM Real Estate takes on for property owners.

## What we handle for owners

Our property management service covers tenants, contracts, rent collection, financial follow-up and periodic reporting, so owners always know how their asset is performing.

## Preserving value, improving returns

Every decision follows two goals: preserving the value of the property and achieving the best possible return from it.

## One group, complete services

Our services go beyond conventional property management. Through the subsidiaries of TAM Holding Group, owners also receive facilities management and maintenance services from Cleany, and technology solutions and digital services in collaboration with Saynd Tech.

If you own a residential or commercial property and want it managed professionally, our team is ready to help.', 'امتلاك العقار هو الخطوة الأولى فقط؛ فالحفاظ على إشغاله وصيانته وتحقيق عائد منه يتطلب متابعة يومية، وهذا ما تتولاه تم العقارية نيابةً عن الملاك.

## ما نتولاه نيابةً عن الملاك

تشمل خدمة إدارة الأملاك لدينا المستأجرين، والعقود، وتحصيل الإيجارات، والمتابعة المالية، وإعداد التقارير الدورية، ليبقى المالك على اطلاع دائم بأداء عقاره.

## الحفاظ على القيمة وتحسين العائد

نعمل وفق هدفين واضحين: الحفاظ على قيمة العقار، وتحقيق أفضل عائد ممكن منه.

## مجموعة واحدة وخدمات متكاملة

لا تقتصر خدماتنا على الإدارة العقارية، بل تمتد عبر الشركات التابعة لمجموعة تم القابضة لتشمل خدمات المرافق والصيانة من خلال شركة كليني، والحلول والخدمات التقنية بالتعاون مع شركة سايند تك.

إذا كنت تملك عقارًا سكنيًا أو تجاريًا وتبحث عن إدارة احترافية له، ففريقنا جاهز لمساعدتك.', 2, '/img/retail.webp', false, now() - interval '18 days'),
  ('marketing-properties', 'marketing', 'How We Market Properties to the Right Audience', 'كيف نسوّق العقارات للجمهور المناسب', 'A strong network, an integrated promotional strategy and market analysis that guides every decision.', 'شبكة واسعة، واستراتيجية ترويجية متكاملة، وتحليل للسوق يوجّه كل قرار.', 'A well-presented property reaches the right buyer or tenant faster. At TAM Real Estate, marketing starts with relationships, not only listings.

## A network built for real estate

We work with an extensive network of property owners, investors and real estate marketers with a strong interest in the sector. That network gives every property direct access to its target audience.

## An integrated promotional strategy

We extend that reach with professional content creation, leading real estate platforms, social media channels and targeted advertising campaigns across multiple platforms.

## Decisions backed by analysis

Our consulting team studies property prices, locations, market trends and investment opportunities, so investors and owners can make well-informed, strategic decisions.

## From listing to signed deal

As a trusted intermediary for sales, purchases and leasing, we handle negotiations and oversee every step of the transaction with professionalism and efficiency.

Thinking of selling, leasing or investing? Talk to our team.', 'العقار المعروض بشكل احترافي يصل إلى المشتري أو المستأجر المناسب بشكل أسرع. وفي تم العقارية، يبدأ التسويق بالعلاقات قبل الإعلانات.

## شبكة مبنية للقطاع العقاري

نعمل مع شبكة واسعة من الملاك والمستثمرين والمسوقين المهتمين بالقطاع العقاري، ما يمنح كل عقار وصولًا مباشرًا إلى جمهوره المستهدف.

## استراتيجية ترويجية متكاملة

نعزز هذا الوصول بالمحتوى الاحترافي، والمنصات العقارية الرائدة، ووسائل التواصل الاجتماعي، والحملات الإعلانية الموجّهة عبر منصات متعددة.

## قرارات مبنية على التحليل

يدرس فريق الاستشارات لدينا أسعار العقارات والمواقع واتجاهات السوق والفرص الاستثمارية، لمساعدة المستثمرين والملاك على اتخاذ قرارات مدروسة.

## من العرض حتى إتمام الصفقة

بصفتنا وسيطًا عقاريًا موثوقًا في البيع والشراء والتأجير، نتولى التفاوض ونتابع كل خطوة من إجراءات الصفقة باحترافية وكفاءة.

هل تفكر في البيع أو التأجير أو الاستثمار؟ تحدّث مع فريقنا.', 3, '/img/cafes.webp', false, now() - interval '27 days')
) AS v (slug, category, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, read_minutes, cover, is_featured, published_at)
WHERE NOT EXISTS (SELECT 1 FROM articles);
