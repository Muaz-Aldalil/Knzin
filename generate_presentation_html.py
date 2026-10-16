import os

slides = [
    {
        "id": "01",
        "badge": "رؤية المنصة وتجربة الزائر الأول",
        "title": "منصة كَنزين: دمج التدريب المهني بالجوائز الترويجية",
        "subtitle": "تجربة رقمية عراقية أصيلة صُممت لتمكين الشباب عبر التدريب التطبيقي وتحفيزهم بالجوائز الكبرى.",
        "cards": [
            {
                "icon": "✨",
                "title": "الجولة التعريفية التفاعلية (Spotlight Onboarding)",
                "desc": "ترحيب استكشافي فوري مكون من 4 خطوات يشرح للزائر لأول مرة آلية شراء الأجزاء ($2) وربح التذاكر الترويجية بدون أي تعقيد."
            },
            {
                "icon": "🏛️",
                "title": "الهوية البصرية العراقية (Mesopotamian Prestige)",
                "desc": "تصميم داكن عصري مستوحى من التراث العراقي مع دعم كامل لاتجاه RTL وخط Tajawal وتدرجات ذهب الرافدين والأوبسيديان."
            },
            {
                "icon": "⚡",
                "title": "الشريط التفاعلي وشبكة الثقة (Realtime HUD & Trust)",
                "desc": "شريط إخباري يبث إحصائيات حية (أكثر من 1,200 ساعة مكتملة) مع إبراز بوابات الدفع الوطنية (زين كاش، آسيا حوالة، كي كارد)."
            }
        ],
        "kpis": [
            {"val": "4 خطوات", "lbl": "جولة تعريفية تفاعلية"},
            {"val": "1,200+ ساعة", "lbl": "تدريب مهني مكتمل"},
            {"val": "100% RTL", "lbl": "تجربة عربية سلسة"}
        ],
        "screenshot": "/slides_assets/01_hero.png",
        "url": "knzin.iq/ar",
        "callouts": [
            {"top": "24%", "right": "8%", "text": "🎯 نافذة الجولة التعريفية المباشرة (Step 1 of 4)"},
            {"bottom": "18%", "left": "10%", "text": "🛡️ شريط الثقة وبوابات الدفع العراقية المعتمدة"}
        ]
    },
    {
        "id": "02",
        "badge": "المناهج المهنية وسوق العمل العراقي",
        "title": "هندسة المناهج: مهارات تطبيقية للعمل الحر الفوري",
        "subtitle": "مسارات مهنية مطلوبة واقعياً تفتح أبواب الدخل المستقل بأسعار مرنة تبدأ من 2 دولار فقط.",
        "cards": [
            {
                "icon": "🧩",
                "title": "نموذج شراء الأجزاء المبتكر ($2 / Part)",
                "desc": "إتاحة شراء أجزاء تعليمية مستقلة بـ 2$ فقط لكسر حاجز التكلفة، أو شراء الحقيبة الكاملة بـ 10$ مع خصم وتذاكر مضاعفة."
            },
            {
                "icon": "🔧",
                "title": "دورات متوافقة مع متطلبات السوق العراقي",
                "desc": "نانو سيراميك وتلميع السيارات، صيانة الهواتف واللحام الدقيق، منظومات الطاقة الشمسية والإنفرترات، التكييف، وكاميرات المراقبة."
            },
            {
                "icon": "🎟️",
                "title": "تذاكر سحب مجانية مدمجة مع كل اشتراك",
                "desc": "كل جزء تدريبي يمنح تذاكر سحب حقيقية تلقائياً، والحقيبة الشاملة تمنح حتى 30 تذكرة ترويجية دون أي قمار أو تكلفة إضافية."
            }
        ],
        "kpis": [
            {"val": "$2 فقط", "lbl": "سعر الجزء المهني"},
            {"val": "6 إلى 8", "lbl": "أجزاء تدريبية لكل مسار"},
            {"val": "15-30 تذكرة", "lbl": "مجانية مع كل حقيبة"}
        ],
        "screenshot": "/slides_assets/02_courses.png",
        "url": "knzin.iq/ar/courses",
        "callouts": [
            {"top": "15%", "right": "12%", "text": "💼 دورات مهنية تطبيقية في سوق العمل العراقي"},
            {"bottom": "22%", "left": "8%", "text": "💰 تسعير مزدوج معتمد (بالدولار والدينار العراقي)"}
        ]
    },
    {
        "id": "03",
        "badge": "ساحة السحوبات ونزاهة البث المباشر",
        "title": "ساحة السحوبات المباشرة: إثارة ترويجية بنزاهة رقمية",
        "subtitle": "نظام سحوبات متعدد المستويات يبث علنياً على يوتيوب ويستند إلى إثباتات رياضية غير قابلة للتلاعب.",
        "cards": [
            {
                "icon": "🏆",
                "title": "سحوبات ثلاثية المستويات (ساعي، يومي، شهري)",
                "desc": "سحب ساعي ($100 كاش فوري)، سحب يومي ذهبي (iPhone 16 Pro بقيمة $1,400)، والجائزة الشهرية الكبرى (سيارة Chery Tiggo 8 بقيمة $35,000)."
            },
            {
                "icon": "⏱️",
                "title": "عد تنازلي لحظي وبثوث مباشرة (Live HUD)",
                "desc": "ساعات عد تنازلي نشطة بدقة الثواني تربط المستخدم مباشرة بمواعيد البث المباشر على YouTube لتوثيق الفائز أمام الجمهور."
            },
            {
                "icon": "🇮🇶",
                "title": "معادلة تسعير رسمية بالدينار العراقي (IQD Rates)",
                "desc": "عرض قيمة الجوائز بالدينار العراقي (45,850,000 د.ع للسيارة، 1,834,000 د.ع للهاتف) لترسيخ الواقعية لدى المشتركين."
            }
        ],
        "kpis": [
            {"val": "$35,000", "lbl": "قيمة الجائزة الكبرى (سيارة)"},
            {"val": "3 مستويات", "lbl": "ساعي، يومي، شهري"},
            {"val": "YouTube Live", "lbl": "بث مباشر علني موثق"}
        ],
        "screenshot": "/slides_assets/03_draws.png",
        "url": "knzin.iq/ar/draws",
        "callouts": [
            {"top": "16%", "right": "10%", "text": "🔴 بث مباشر رسمي على يوتيوب بنزاهة معلنة"},
            {"bottom": "18%", "left": "12%", "text": "⏳ ساعات العد التنازلي الحية بدقة الثواني"}
        ]
    },
    {
        "id": "04",
        "badge": "سجل الفائزين والإثبات الجغرافي",
        "title": "سجل الشفافية والنزاهة: فائزون حقيقيون وتوثيق رسمي",
        "subtitle": "إثبات واقعي وميداني لشفافية المنصة عبر توثيق أرقام التذاكر الفائزة والمحافظات ومحاضر الاستلام.",
        "cards": [
            {
                "icon": "📍",
                "title": "تغطية جغرافية شاملة لمحافظات العراق",
                "desc": "سجل علني يوثق فائزين حقيقيين من مختلف المحافظات (أربيل، بغداد الكرخ، البصرة)، مما يبني مصداقية وطنية مطلقة لدى المستخدمين."
            },
            {
                "icon": "🔐",
                "title": "تشفير التذاكر والنزاهة الرقمية (#KNZ-Hashes)",
                "desc": "أرقام تذاكر فريدة ومشفرة (#KNZ-M01-0023، #KNZ-D04-1049) تضمن استحالة التدخل اليدوي في اختيار الفائز."
            },
            {
                "icon": "📹",
                "title": "توثيق استلام الجوائز وروابط البث (Official Delivery)",
                "desc": "شارات خضراء معتمدة ('تم استلام الجائزة رسمياً') مع روابط مباشرة لمشاهدة فيديو القرعة على يوتيوب."
            }
        ],
        "kpis": [
            {"val": "100% شفافية", "lbl": "أرقام تذاكر منشورة"},
            {"val": "كل المحافظات", "lbl": "بغداد، أربيل، البصرة"},
            {"val": "تم التسليم", "lbl": "محاضر رسمية وتوثيق فيديو"}
        ],
        "screenshot": "/slides_assets/04_hall_of_fame.png",
        "url": "knzin.iq/ar/draws#hall-of-fame",
        "callouts": [
            {"top": "20%", "right": "8%", "text": "🎫 أرقام تذاكر مشفرة فريدة لكل فائز"},
            {"bottom": "16%", "left": "10%", "text": "✅ شارة الاستلام الرسمي مع روابط التوثيق"}
        ]
    },
    {
        "id": "05",
        "badge": "منظومة الدفع والجاهزية الهندسية",
        "title": "منظومة الدفع الوطنية والدرع القانوني الصارم",
        "subtitle": "تكامل كامل مع بوابات الدفع العراقية الأكثر انتشاراً مع درع قانوني صارم واختبارات معمارية مثبتة.",
        "cards": [
            {
                "icon": "📱",
                "title": "تكامل بوابات الدفع الوطنية (Local Wallets)",
                "desc": "دعم مباشر لمحفظة زين كاش (ZainCash)، آسيا حوالة (AsiaHawala)، كي كارد (Qi Card)، وفاست باي (FastPay) بالإضافة إلى Visa/Mastercard."
            },
            {
                "icon": "🛡️",
                "title": "الدرع القانوني واستبيان حماية المحتوى (Legal Shield)",
                "desc": "استبيان تخصيص رقمي إلزامي قبل الدفع مع إقرار قانوني يفصل بين قيمة التعليم المهني والتذاكر الترويجية المجانية لحماية المنصة."
            },
            {
                "icon": "🧪",
                "title": "جودة هندسية مثبتة بالأرقام (Empirical Quality)",
                "desc": "388 اختباراً مؤتمتاً في الباك إند (Laravel Pest) + 249 اختباراً في الفرونت إند بنسبة نجاح 100% وحماية كاملة ضد سباقات التزامن."
            }
        ],
        "kpis": [
            {"val": "4 محافظ عراقية", "lbl": "زين كاش، آسيا، كي، فاست باي"},
            {"val": "388 + 249", "lbl": "اختبار مؤتمت ناجح 100%"},
            {"val": "درع قانوني", "lbl": "مطابق لقوانين المستهلك"}
        ],
        "screenshot": "/slides_assets/05_checkout.png",
        "url": "knzin.iq/ar/checkout",
        "callouts": [
            {"top": "22%", "right": "10%", "text": "💳 بوابات زين كاش وآسيا حوالة بالدينار العراقي"},
            {"bottom": "20%", "left": "8%", "text": "📋 استبيان التخصيص الإلزامي وحماية المحتوى"}
        ]
    }
]

template = """<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>KNZiN Slide {id}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        body {{
            width: 1920px;
            height: 1080px;
            background-color: #06090F;
            background-image: 
                radial-gradient(circle at 15% 15%, rgba(245, 158, 11, 0.07) 0%, transparent 45%),
                radial-gradient(circle at 85% 85%, rgba(37, 99, 235, 0.08) 0%, transparent 45%),
                linear-gradient(180deg, #070B12 0%, #04060A 100%);
            color: #F8FAFC;
            font-family: 'Tajawal', sans-serif;
            overflow: hidden;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 40px 60px 30px 60px;
        }}

        /* Subtle grid background overlay */
        body::before {{
            content: '';
            position: absolute;
            inset: 0;
            background-image: 
                linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
            background-size: 60px 60px;
            pointer-events: none;
            z-index: 1;
        }}

        /* Top Header */
        header {{
            position: relative;
            z-index: 10;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            padding-bottom: 24px;
        }}

        .brand-container {{
            display: flex;
            align-items: center;
            gap: 16px;
        }}

        .brand-logo-box {{
            width: 50px;
            height: 50px;
            background: linear-gradient(135deg, #2563EB, #1D4ED8);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 26px;
            font-weight: 900;
            color: #FFFFFF;
            box-shadow: 0 4px 20px rgba(37, 99, 235, 0.4);
        }}

        .brand-text h1 {{
            font-size: 24px;
            font-weight: 800;
            letter-spacing: -0.5px;
            color: #FFFFFF;
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .brand-text span {{
            font-family: 'Plus Jakarta Sans', sans-serif;
            font-size: 14px;
            font-weight: 600;
            color: #94A3B8;
        }}

        .header-center-tag {{
            background: rgba(255, 255, 255, 0.04);
            border: 1px solid rgba(255, 255, 255, 0.08);
            padding: 8px 24px;
            border-radius: 9999px;
            font-size: 14px;
            font-weight: 600;
            color: #CBD5E1;
            display: flex;
            align-items: center;
            gap: 10px;
        }}

        .header-center-tag .dot {{
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #10B981;
            box-shadow: 0 0 10px #10B981;
        }}

        .header-left {{
            display: flex;
            align-items: center;
            gap: 16px;
        }}

        .slide-num-pill {{
            font-family: 'Plus Jakarta Sans', sans-serif;
            font-size: 15px;
            font-weight: 700;
            background: rgba(245, 158, 11, 0.12);
            color: #F59E0B;
            border: 1px solid rgba(245, 158, 11, 0.3);
            padding: 8px 18px;
            border-radius: 8px;
            letter-spacing: 0.5px;
        }}

        /* Main Workspace: 2-Column Grid */
        main {{
            position: relative;
            z-index: 10;
            display: grid;
            grid-template-columns: 44% 56%;
            gap: 50px;
            align-items: center;
            flex: 1;
            padding: 30px 0;
        }}

        /* Column A: Narrative */
        .narrative-col {{
            display: flex;
            flex-direction: column;
            gap: 22px;
        }}

        .category-eyebrow {{
            align-self: flex-start;
            background: linear-gradient(90deg, rgba(245, 158, 11, 0.15), rgba(245, 158, 11, 0.05));
            border: 1px solid rgba(245, 158, 11, 0.35);
            color: #FBBF24;
            padding: 6px 16px;
            border-radius: 9999px;
            font-size: 14px;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .main-headline {{
            font-size: 38px;
            font-weight: 900;
            line-height: 1.25;
            color: #FFFFFF;
            letter-spacing: -0.5px;
        }}

        .sub-headline {{
            font-size: 18px;
            line-height: 1.55;
            color: #94A3B8;
            font-weight: 500;
        }}

        .feature-cards {{
            display: flex;
            flex-direction: column;
            gap: 14px;
            margin-top: 4px;
        }}

        .feature-card {{
            background: rgba(15, 23, 42, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 14px;
            padding: 16px 20px;
            display: flex;
            align-items: flex-start;
            gap: 16px;
            backdrop-filter: blur(10px);
            transition: all 0.2s ease;
        }}

        .feature-card:hover {{
            border-color: rgba(245, 158, 11, 0.3);
            background: rgba(15, 23, 42, 0.8);
        }}

        .card-icon-box {{
            width: 44px;
            height: 44px;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 22px;
            flex-shrink: 0;
        }}

        .card-content h3 {{
            font-size: 17px;
            font-weight: 800;
            color: #F1F5F9;
            margin-bottom: 4px;
        }}

        .card-content p {{
            font-size: 14px;
            line-height: 1.5;
            color: #94A3B8;
        }}

        .kpi-row {{
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 14px;
            margin-top: 8px;
        }}

        .kpi-card {{
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.06);
            border-radius: 12px;
            padding: 12px 16px;
            text-align: center;
        }}

        .kpi-value {{
            font-family: 'Plus Jakarta Sans', 'Tajawal', sans-serif;
            font-size: 22px;
            font-weight: 800;
            color: #F59E0B;
            margin-bottom: 2px;
        }}

        .kpi-label {{
            font-size: 12px;
            color: #94A3B8;
            font-weight: 600;
        }}

        /* Column B: Showcase Window */
        .showcase-col {{
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
        }}

        .browser-mockup {{
            width: 100%;
            background: #0B0F19;
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 
                0 25px 60px -15px rgba(0, 0, 0, 0.8),
                0 0 40px -10px rgba(37, 99, 235, 0.25);
            position: relative;
        }}

        .browser-top-bar {{
            height: 42px;
            background: #111827;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            display: flex;
            align-items: center;
            padding: 0 16px;
            gap: 14px;
            direction: ltr;
        }}

        .window-dots {{
            display: flex;
            gap: 6px;
        }}

        .window-dot {{
            width: 11px;
            height: 11px;
            border-radius: 50%;
        }}
        .dot-red {{ background: #EF4444; }}
        .dot-yellow {{ background: #F59E0B; }}
        .dot-green {{ background: #10B981; }}

        .browser-url-bar {{
            flex: 1;
            height: 26px;
            background: #080D1A;
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 6px;
            display: flex;
            align-items: center;
            padding: 0 12px;
            font-family: 'Plus Jakarta Sans', monospace;
            font-size: 12px;
            color: #64748B;
            gap: 8px;
        }}

        .url-lock {{
            color: #10B981;
            font-size: 11px;
        }}

        .browser-screen-container {{
            width: 100%;
            height: 580px;
            background: #0B0F19;
            position: relative;
            overflow: hidden;
        }}

        .browser-screen-container img {{
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: top center;
            display: block;
        }}

        /* Floating Callout Badges */
        .callout-badge {{
            position: absolute;
            background: rgba(15, 23, 42, 0.88);
            border: 1px solid rgba(245, 158, 11, 0.4);
            color: #F8FAFC;
            padding: 10px 18px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 700;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6), 0 0 15px rgba(245, 158, 11, 0.3);
            backdrop-filter: blur(12px);
            z-index: 20;
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 8px;
            white-space: nowrap;
        }}

        /* Footer */
        footer {{
            position: relative;
            z-index: 10;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
            padding-top: 18px;
            font-size: 13px;
            color: #64748B;
        }}

        .footer-left {{
            font-family: 'Plus Jakarta Sans', 'Tajawal', sans-serif;
            font-weight: 600;
            color: #94A3B8;
        }}
    </style>
</head>
<body>
    <header>
        <div class="brand-container">
            <div class="brand-logo-box">ك</div>
            <div class="brand-text">
                <h1>كَنزين <span>KNZiN Platform</span></h1>
            </div>
        </div>

        <div class="header-center-tag">
            <span class="dot"></span>
            عرض التسليم النهائي للمشروع | Client Final Delivery Presentation
        </div>

        <div class="header-left">
            <div class="slide-num-pill">SLIDE {id} / 05</div>
        </div>
    </header>

    <main>
        <div class="narrative-col">
            <div class="category-eyebrow">
                <span>✦</span>
                {badge}
            </div>

            <h2 class="main-headline">{title}</h2>
            <p class="sub-headline">{subtitle}</p>

            <div class="feature-cards">
                {cards_html}
            </div>

            <div class="kpi-row">
                {kpis_html}
            </div>
        </div>

        <div class="showcase-col">
            <div class="browser-mockup">
                <div class="browser-top-bar">
                    <div class="window-dots">
                        <div class="window-dot dot-red"></div>
                        <div class="window-dot dot-yellow"></div>
                        <div class="window-dot dot-green"></div>
                    </div>
                    <div class="browser-url-bar">
                        <span class="url-lock">🔒 https://</span>
                        <span>{url}</span>
                    </div>
                </div>
                <div class="browser-screen-container">
                    <img src="{screenshot}" alt="KNZiN Screen">
                </div>
            </div>

            {callouts_html}
        </div>
    </main>

    <footer>
        <div class="footer-right">
            وثيقة عرض واعتماد المنتج النهائي — مخصصة لاجتماع المالك والعميل
        </div>
        <div class="footer-left">
            KNZiN Educational Platform © 2026 | تطوير وتسليم شركة DigAge للحلول البرمجية
        </div>
    </footer>
</body>
</html>
"""

os.makedirs('frontend/public', exist_ok=True)

for s in slides:
    cards_html = ""
    for c in s['cards']:
        cards_html += f"""
        <div class="feature-card">
            <div class="card-icon-box">{c['icon']}</div>
            <div class="card-content">
                <h3>{c['title']}</h3>
                <p>{c['desc']}</p>
            </div>
        </div>
        """
    
    kpis_html = ""
    for k in s['kpis']:
        kpis_html += f"""
        <div class="kpi-card">
            <div class="kpi-value">{k['val']}</div>
            <div class="kpi-label">{k['lbl']}</div>
        </div>
        """
        
    callouts_html = ""
    for co in s['callouts']:
        style_bits = []
        for prop in ['top', 'bottom', 'left', 'right']:
            if prop in co:
                style_bits.append(f"{prop}: {co[prop]};")
        style_str = " ".join(style_bits)
        callouts_html += f"""
        <div class="callout-badge" style="{style_str}">
            {co['text']}
        </div>
        """

    rendered = template.format(
        id=s['id'],
        badge=s['badge'],
        title=s['title'],
        subtitle=s['subtitle'],
        cards_html=cards_html,
        kpis_html=kpis_html,
        screenshot=s['screenshot'],
        url=s['url'],
        callouts_html=callouts_html
    )
    
    file_path = f"frontend/public/slide{int(s['id'])}.html"
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(rendered)
    print(f"Generated {file_path}")
