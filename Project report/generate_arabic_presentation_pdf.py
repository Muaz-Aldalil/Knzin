import os
import base64
import subprocess
import shutil
import re

def get_base64_image(image_path):
    with open(image_path, "rb") as img_file:
        return "data:image/png;base64," + base64.b64encode(img_file.read()).decode('utf-8')

img1 = get_base64_image('frontend/public/slides_assets/01_hero.png')
img2 = get_base64_image('frontend/public/slides_assets/02_courses.png')
img3 = get_base64_image('frontend/public/slides_assets/03_draws.png')
img4 = get_base64_image('frontend/public/slides_assets/04_hall_of_fame.png')
img5 = get_base64_image('frontend/public/slides_assets/05_checkout.png')

slides_data = [
    {
        "num": "1",
        "badge": "رؤية المنصة وتجربة الزائر الأول",
        "title": "منصة كَنزين: دمج التدريب المهني بالجوائز الترويجية",
        "subtitle": "تجربة رقمية عراقية أصيلة صُممت لتمكين الشباب عبر التدريب التطبيقي وتحفيزهم بالجوائز الكبرى.",
        "cards": [
            {
                "icon": "✨",
                "title": "الجولة التعريفية التفاعلية المباشرة",
                "desc": "مسار استكشافي فوري مكون من 4 خطوات يشرح للزائر لأول مرة آلية شراء الأجزاء ($2) وربح التذاكر الترويجية بدون أي تعقيد."
            },
            {
                "icon": "🏛️",
                "title": "الهوية البصرية والخصوصية العراقية",
                "desc": "تصميم داكن عصري مستوحى من التراث العراقي مع دعم كامل للغة العربية والاتجاه من اليمين لليسار وخط تجوال الرصين."
            },
            {
                "icon": "⚡",
                "title": "شريط النشاط الحي وشبكة الثقة الوطنية",
                "desc": "شريط إخباري يبث إحصائيات حية (أكثر من 1,200 ساعة مكتملة) مع إبراز بوابات الدفع الوطنية (زين كاش، آسيا حوالة، كي كارد)."
            }
        ],
        "kpis": [
            {"val": "4 خطوات", "lbl": "جولة تعريفية تفاعلية"},
            {"val": "1,200+ ساعة", "lbl": "تدريب مهني مكتمل أسبوعياً"},
            {"val": "100% عربي", "lbl": "واجهة عربية أصيلة سلسة"}
        ],
        "img": img1,
        "url": "منصة كَنزين / الصفحة الرئيسية",
        "callouts": [
            {"top": "24%", "right": "6%", "text": "🎯 نافذة الجولة التعريفية المباشرة (الخطوة 1 من 4)"},
            {"bottom": "18%", "left": "8%", "text": "🛡️ شريط الثقة وبوابات الدفع العراقية المعتمدة"}
        ]
    },
    {
        "num": "2",
        "badge": "المناهج المهنية وسوق العمل العراقي",
        "title": "هندسة المناهج: مهارات تطبيقية للعمل الحر الفوري",
        "subtitle": "مسارات مهنية مطلوبة واقعياً تفتح أبواب الدخل المستقل بأسعار مرنة تبدأ من 2 دولار فقط.",
        "cards": [
            {
                "icon": "🧩",
                "title": "نموذج شراء الأجزاء المبتكر (2$ لكل جزء)",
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
            {"val": "2$ فقط", "lbl": "سعر الجزء التدريبي المستقل"},
            {"val": "6 إلى 8", "lbl": "أجزاء تدريبية لكل مسار مهني"},
            {"val": "15 إلى 30", "lbl": "تذكرة مجانية مع كل حقيبة"}
        ],
        "img": img2,
        "url": "منصة كَنزين / دليل الدورات المهنية",
        "callouts": [
            {"top": "15%", "right": "10%", "text": "💼 دورات مهنية تطبيقية في سوق العمل العراقي"},
            {"bottom": "20%", "left": "8%", "text": "💰 تسعير مزدوج معتمد (بالدولار والدينار العراقي)"}
        ]
    },
    {
        "num": "3",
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
                "title": "عد تنازلي لحظي وبثوث مباشرة علنية",
                "desc": "ساعات عد تنازلي نشطة بدقة الثواني تربط المستخدم مباشرة بمواعيد البث المباشر على يوتيوب لتوثيق الفائز أمام الجمهور."
            },
            {
                "icon": "🇮🇶",
                "title": "معادلة تسعير رسمية بالدينار العراقي",
                "desc": "عرض قيمة الجوائز بالدينار العراقي (45,850,000 د.ع للسيارة، 1,834,000 د.ع للهاتف) لترسيخ الواقعية لدى المشتركين."
            }
        ],
        "kpis": [
            {"val": "35,000$", "lbl": "قيمة الجائزة الكبرى (سيارة عائلية)"},
            {"val": "3 مستويات", "lbl": "سحب ساعي، يومي، وشهري"},
            {"val": "بث مباشر", "lbl": "سحب علني موثق بالفيديو"}
        ],
        "img": img3,
        "url": "منصة كَنزين / ساحة السحوبات المباشرة",
        "callouts": [
            {"top": "16%", "right": "10%", "text": "🔴 بث مباشر رسمي على يوتيوب بنزاهة معلنة"},
            {"bottom": "18%", "left": "12%", "text": "⏳ ساعات العد التنازلي الحية بدقة الثواني"}
        ]
    },
    {
        "num": "4",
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
                "title": "تشفير التذاكر والنزاهة الرقمية الموثقة",
                "desc": "أرقام تذاكر فريدة ومشفرة تضمن استحالة التدخل اليدوي في اختيار الفائز وتتيح لأي طالب التحقق من صحة السحب."
            },
            {
                "icon": "📹",
                "title": "توثيق استلام الجوائز وروابط البث الرسمية",
                "desc": "شارات خضراء معتمدة ('تم استلام الجائزة رسمياً') مع روابط مباشرة لمشاهدة فيديو القرعة ومحاضر التسليم."
            }
        ],
        "kpis": [
            {"val": "100% شفافية", "lbl": "أرقام تذاكر منشورة علناً"},
            {"val": "كل المحافظات", "lbl": "فائزون من بغداد وأربيل والبصرة"},
            {"val": "تسليم رسمي", "lbl": "محاضر تسليم موثقة بالفيديو"}
        ],
        "img": img4,
        "url": "منصة كَنزين / سجل الفائزين الموثق",
        "callouts": [
            {"top": "20%", "right": "8%", "text": "🎫 أرقام تذاكر مشفرة فريدة لكل فائز"},
            {"bottom": "16%", "left": "10%", "text": "✅ شارة الاستلام الرسمي مع روابط التوثيق"}
        ]
    },
    {
        "num": "5",
        "badge": "منظومة الدفع والجاهزية الهندسية",
        "title": "منظومة الدفع الوطنية والدرع القانوني الصارم",
        "subtitle": "تكامل كامل مع بوابات الدفع العراقية الأكثر انتشاراً مع درع قانوني صارم واختبارات معمارية مثبتة.",
        "cards": [
            {
                "icon": "📱",
                "title": "تكامل بوابات الدفع الوطنية العراقية",
                "desc": "دعم مباشر لمحفظة زين كاش (ZainCash)، آسيا حوالة (AsiaHawala)، كي كارد (Qi Card)، وفاست باي (FastPay) بالإضافة إلى بطاقات الدفع العالمية."
            },
            {
                "icon": "🛡️",
                "title": "الدرع القانوني واستبيان حماية المحتوى الرقمي",
                "desc": "استبيان تخصيص رقمي إلزامي قبل الدفع مع إقرار قانوني يفصل بين قيمة التعليم المهني والتذاكر الترويجية المجانية لحماية المنصة."
            },
            {
                "icon": "🧪",
                "title": "جودة هندسية مثبتة بالأرقام والنتائج",
                "desc": "388 اختباراً مؤتمتاً في الباك إند + 249 اختباراً في الفرونت إند بنسبة نجاح 100% وحماية كاملة ضد سباقات التزامن وحسابات الأمان."
            }
        ],
        "kpis": [
            {"val": "4 محافظ عراقية", "lbl": "زين كاش، آسيا حوالة، كي كارد، فاست باي"},
            {"val": "637 اختباراً", "lbl": "اختبار مؤتمت بنسبة نجاح 100%"},
            {"val": "درع قانوني", "lbl": "مطابق لضوابط حماية المستهلك"}
        ],
        "img": img5,
        "url": "منصة كَنزين / نافذة إتمام الشراء الآمن",
        "callouts": [
            {"top": "22%", "right": "10%", "text": "💳 بوابات زين كاش وآسيا حوالة بالدينار العراقي"},
            {"bottom": "20%", "left": "8%", "text": "📋 استبيان التخصيص الإلزامي وحماية المحتوى"}
        ]
    }
]

slides_html = ""
for s in slides_data:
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

    slide_block = f"""
    <div class="slide-page">
        <header>
            <div class="brand-container">
                <div class="brand-logo-box">ك</div>
                <div class="brand-text">
                    <h1>كَنزين</h1>
                    <span>منصة التدريب المهني والجوائز الترويجية</span>
                </div>
            </div>

            <div class="header-center-tag">
                <span class="dot"></span>
                عرض التسليم النهائي للمشروع والاعتماد الرسمي
            </div>

            <div class="header-left">
                <div class="slide-num-pill">الشريحة {s['num']} من 5</div>
            </div>
        </header>

        <main>
            <div class="narrative-col">
                <div class="category-eyebrow">
                    <span>✦</span>
                    {s['badge']}
                </div>

                <h2 class="main-headline">{s['title']}</h2>
                <p class="sub-headline">{s['subtitle']}</p>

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
                            <span class="url-lock">🔒</span>
                            <span>{s['url']}</span>
                        </div>
                    </div>
                    <div class="browser-screen-container">
                        <img src="{s['img']}" alt="شاشة كَنزين الحقيقية">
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
                منصة كَنزين التعليمية © 2026 | تطوير وتسليم شركة DigAge للحلول البرمجية
            </div>
        </footer>
    </div>
    """
    slides_html += slide_block

full_html = f"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>عرض التسليم النهائي لمنصة كَنزين</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
    <style>
        @page {{
            size: A4 landscape;
            margin: 0;
        }}
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }}
        body {{
            font-family: 'Tajawal', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background-color: #06090F;
            color: #F8FAFC;
        }}

        .slide-page {{
            width: 297mm;
            height: 210mm;
            max-height: 210mm;
            overflow: hidden;
            page-break-after: always;
            page-break-inside: avoid;
            background-color: #06090F;
            background-image: 
                radial-gradient(circle at 15% 15%, rgba(245, 158, 11, 0.08) 0%, transparent 45%),
                radial-gradient(circle at 85% 85%, rgba(37, 99, 235, 0.09) 0%, transparent 45%),
                linear-gradient(180deg, #070B12 0%, #04060A 100%);
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 9mm 13mm 8mm 13mm;
            position: relative;
        }}

        .slide-page:last-child {{
            page-break-after: avoid;
        }}

        /* Subtle grid background overlay */
        .slide-page::before {{
            content: '';
            position: absolute;
            inset: 0;
            background-image: 
                linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
            background-size: 15mm 15mm;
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
            padding-bottom: 3.5mm;
            height: 14mm;
        }}

        .brand-container {{
            display: flex;
            align-items: center;
            gap: 3.5mm;
        }}

        .brand-logo-box {{
            width: 9.5mm;
            height: 9.5mm;
            background: linear-gradient(135deg, #2563EB, #1D4ED8);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 2.5mm;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 5mm;
            font-weight: 900;
            color: #FFFFFF;
            box-shadow: 0 1mm 4mm rgba(37, 99, 235, 0.4);
        }}

        .brand-text h1 {{
            font-size: 4.8mm;
            font-weight: 800;
            color: #FFFFFF;
            line-height: 1.1;
        }}

        .brand-text span {{
            font-size: 2.8mm;
            font-weight: 600;
            color: #94A3B8;
        }}

        .header-center-tag {{
            background: rgba(255, 255, 255, 0.04);
            border: 1px solid rgba(255, 255, 255, 0.08);
            padding: 1.6mm 4.5mm;
            border-radius: 9999px;
            font-size: 3mm;
            font-weight: 600;
            color: #CBD5E1;
            display: flex;
            align-items: center;
            gap: 2.5mm;
        }}

        .header-center-tag .dot {{
            width: 2mm;
            height: 2mm;
            border-radius: 50%;
            background: #10B981;
            box-shadow: 0 0 2mm #10B981;
        }}

        .header-left {{
            display: flex;
            align-items: center;
            gap: 3mm;
        }}

        .slide-num-pill {{
            font-size: 3.2mm;
            font-weight: 800;
            background: rgba(245, 158, 11, 0.12);
            color: #F59E0B;
            border: 1px solid rgba(245, 158, 11, 0.35);
            padding: 1.5mm 3.8mm;
            border-radius: 2mm;
            letter-spacing: 0.2mm;
        }}

        /* Main Workspace: 2-Column Grid */
        main {{
            position: relative;
            z-index: 10;
            display: grid;
            grid-template-columns: 46% 54%;
            gap: 7mm;
            align-items: center;
            flex: 1;
            padding: 4mm 0;
            height: 168mm;
        }}

        /* Column A: Narrative */
        .narrative-col {{
            display: flex;
            flex-direction: column;
            gap: 3.2mm;
            justify-content: center;
        }}

        .category-eyebrow {{
            align-self: flex-start;
            background: linear-gradient(90deg, rgba(245, 158, 11, 0.15), rgba(245, 158, 11, 0.05));
            border: 1px solid rgba(245, 158, 11, 0.35);
            color: #FBBF24;
            padding: 1.2mm 3.5mm;
            border-radius: 9999px;
            font-size: 3mm;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 1.8mm;
        }}

        .main-headline {{
            font-size: 6.8mm;
            font-weight: 900;
            line-height: 1.22;
            color: #FFFFFF;
            letter-spacing: -0.2mm;
        }}

        .sub-headline {{
            font-size: 3.6mm;
            line-height: 1.45;
            color: #94A3B8;
            font-weight: 500;
        }}

        .feature-cards {{
            display: flex;
            flex-direction: column;
            gap: 2.6mm;
            margin-top: 1mm;
        }}

        .feature-card {{
            background: rgba(15, 23, 42, 0.65);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 3mm;
            padding: 2.8mm 3.8mm;
            display: flex;
            align-items: flex-start;
            gap: 3mm;
        }}

        .card-icon-box {{
            width: 7.5mm;
            height: 7.5mm;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 2mm;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 4.2mm;
            flex-shrink: 0;
        }}

        .card-content h3 {{
            font-size: 3.6mm;
            font-weight: 800;
            color: #F1F5F9;
            margin-bottom: 0.8mm;
        }}

        .card-content p {{
            font-size: 2.9mm;
            line-height: 1.42;
            color: #94A3B8;
        }}

        .kpi-row {{
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 2.6mm;
            margin-top: 1.5mm;
        }}

        .kpi-card {{
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.06);
            border-radius: 2.5mm;
            padding: 2.2mm 2.8mm;
            text-align: center;
        }}

        .kpi-value {{
            font-size: 4.6mm;
            font-weight: 800;
            color: #F59E0B;
            margin-bottom: 0.5mm;
        }}

        .kpi-label {{
            font-size: 2.5mm;
            color: #94A3B8;
            font-weight: 600;
        }}

        /* Column B: Showcase Window */
        .showcase-col {{
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%;
        }}

        .browser-mockup {{
            width: 100%;
            height: 146mm;
            background: #0B0F19;
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 3.5mm;
            overflow: hidden;
            box-shadow: 
                0 4mm 12mm rgba(0, 0, 0, 0.8),
                0 0 8mm rgba(37, 99, 235, 0.2);
            position: relative;
            display: flex;
            flex-direction: column;
        }}

        .browser-top-bar {{
            height: 8.5mm;
            background: #111827;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            display: flex;
            align-items: center;
            padding: 0 3.5mm;
            gap: 3mm;
            direction: ltr;
        }}

        .window-dots {{
            display: flex;
            gap: 1.5mm;
        }}

        .window-dot {{
            width: 2.4mm;
            height: 2.4mm;
            border-radius: 50%;
        }}
        .dot-red {{ background: #EF4444; }}
        .dot-yellow {{ background: #F59E0B; }}
        .dot-green {{ background: #10B981; }}

        .browser-url-bar {{
            flex: 1;
            height: 5.5mm;
            background: #080D1A;
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 1.5mm;
            display: flex;
            align-items: center;
            padding: 0 2.5mm;
            font-size: 2.6mm;
            color: #94A3B8;
            gap: 1.8mm;
            direction: rtl;
        }}

        .url-lock {{
            color: #10B981;
            font-size: 2.6mm;
        }}

        .browser-screen-container {{
            width: 100%;
            flex: 1;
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
            background: rgba(15, 23, 42, 0.92);
            border: 1px solid rgba(245, 158, 11, 0.45);
            color: #F8FAFC;
            padding: 2mm 3.8mm;
            border-radius: 2.5mm;
            font-size: 2.8mm;
            font-weight: 700;
            box-shadow: 0 2mm 5mm rgba(0, 0, 0, 0.7), 0 0 3mm rgba(245, 158, 11, 0.25);
            z-index: 20;
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 1.8mm;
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
            padding-top: 3mm;
            height: 10mm;
            font-size: 2.8mm;
            color: #64748B;
        }}

        .footer-left {{
            font-weight: 600;
            color: #94A3B8;
        }}
    </style>
</head>
<body>
{slides_html}
</body>
</html>
"""

html_out_path = "Project report/KNZiN_Presentation_Arabic.html"
with open(html_out_path, "w", encoding="utf-8") as f:
    f.write(full_html)
print(f"Written HTML presentation: {html_out_path}")

pdf_out_path = "Project report/KNZiN_Client_Presentation_AR.pdf"
downloads_pdf_path = "C:/Users/HP/Downloads/KNZiN_Client_Presentation_AR.pdf"

edge_path = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
abs_html = os.path.abspath(html_out_path)
abs_pdf = os.path.abspath(pdf_out_path)

cmd = [
    edge_path,
    "--headless=new",
    "--disable-gpu",
    "--run-all-compositor-stages-before-draw",
    "--no-pdf-header-footer",
    f"--print-to-pdf={abs_pdf}",
    f"file:///{abs_html.replace(os.sep, '/')}"
]

print("Compiling landscape presentation PDF via Edge...")
res = subprocess.run(cmd, capture_output=True, text=True)
print(f"Edge exit code: {res.returncode}")

if os.path.exists(abs_pdf):
    size = os.path.getsize(abs_pdf)
    print(f"Generated PDF: {abs_pdf} ({size} bytes)")
    shutil.copyfile(abs_pdf, downloads_pdf_path)
    print(f"Copied to downloads: {downloads_pdf_path}")
    
    with open(abs_pdf, "rb") as f:
        pdf_bytes = f.read()
    pages = re.findall(rb'/Type\s*/Page(?![a-zA-Z])', pdf_bytes)
    print(f"Total Pages in PDF: {len(pages)}")
else:
    print("Failed to generate PDF")
