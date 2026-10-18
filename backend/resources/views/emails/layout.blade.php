<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>{{ $subject ?? 'كَنزين | KNZiN' }}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: 'Tajawal', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0F172A; direction: rtl; text-align: right; -webkit-font-smoothing: antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; padding: 32px 16px;">
        <tr>
            <td align="center">
                <!-- Hybrid Executive Reading Card (#FFFFFF inside #F8FAFC outer frame) -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(10, 13, 20, 0.06);">
                    <!-- Obsidian Dark Brand Header Banner (#0a0d14 + #f5b301 Gold Emblem) -->
                    <tr>
                        <td style="background-color: #0a0d14; padding: 24px 32px; border-bottom: 2px solid #f5b301; text-align: right;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td style="text-align: right;">
                                        <span style="display: inline-block; font-size: 22px; font-weight: 800; color: #f5b301; letter-spacing: 0.02em;">كَنزين | KNZiN</span>
                                        <div style="font-size: 12px; color: #94A3B8; margin-top: 4px; font-weight: 500;">
                                            {{ $headerSubtitle ?? 'حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي' }}
                                        </div>
                                    </td>
                                    @if(!empty($badgeLabel))
                                    <td style="text-align: left;" dir="ltr">
                                        <span style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700; color: #f5b301; letter-spacing: 0.05em;">
                                            {{ $badgeLabel }}
                                        </span>
                                    </td>
                                    @endif
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 32px; text-align: right; color: #0F172A; font-size: 16px; line-height: 1.75;">
                            @if(!empty($greeting))
                                <h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 800; color: #0a0d14;">
                                    {{ $greeting }}
                                </h1>
                            @endif

                            @if(!empty($introLines) && is_array($introLines))
                                @foreach($introLines as $line)
                                    <p style="margin: 0 0 14px 0; color: #1E293B; font-size: 15px; line-height: 1.75;">
                                        {{ $line }}
                                    </p>
                                @endforeach
                            @endif

                            <!-- Financial & Serial Callout Box (#FFFBEB / #F59E0B) -->
                            @if(!empty($calloutValue) || !empty($calloutLabel) || (!empty($serialBadges) && is_array($serialBadges)))
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0; background-color: #FFFBEB; border: 1px solid #F59E0B; border-radius: 12px;">
                                    <tr>
                                        <td style="padding: 18px 20px; text-align: right;">
                                            @if(!empty($calloutLabel))
                                                <div style="font-size: 12px; font-weight: 700; color: #92400E; margin-bottom: 6px;">
                                                    {{ $calloutLabel }}
                                                </div>
                                            @endif
                                            @if(!empty($calloutValue))
                                                <div dir="ltr" style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 20px; font-weight: 800; color: #0a0d14; letter-spacing: 0.02em;">
                                                    {{ $calloutValue }}
                                                </div>
                                            @endif
                                            @if(!empty($calloutMeta))
                                                <div style="font-size: 13px; color: #78350F; margin-top: 6px;">
                                                    {{ $calloutMeta }}
                                                </div>
                                            @endif
                                            @if(!empty($serialBadges) && is_array($serialBadges))
                                                <div style="margin-top: 10px;">
                                                    @foreach($serialBadges as $serial)
                                                        <span dir="ltr" style="display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: #0a0d14; background-color: #FEF3C7; border: 1px solid #F59E0B; border-radius: 6px; padding: 4px 10px; margin: 3px 0 3px 6px;">
                                                            {{ $serial }}
                                                        </span>
                                                    @endforeach
                                                </div>
                                            @endif
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            <!-- Primary Royal Blue Action CTA (#1877f2, min-height 44px) -->
                            @if(!empty($actionText) && !empty($actionUrl))
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0;">
                                    <tr>
                                        <td align="center">
                                            <a href="{{ $actionUrl }}" target="_blank" rel="noopener noreferrer" style="display: inline-block; min-height: 44px; line-height: 44px; padding: 0 28px; background-color: #1877f2; color: #FFFFFF; font-size: 15px; font-weight: 800; text-decoration: none; border-radius: 9999px; text-align: center;">
                                                {{ $actionText }}
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            @if(!empty($outroLines) && is_array($outroLines))
                                @foreach($outroLines as $line)
                                    <p style="margin: 0 0 12px 0; color: #334155; font-size: 14px; line-height: 1.7;">
                                        {{ $line }}
                                    </p>
                                @endforeach
                            @endif
                        </td>
                    </tr>

                    <!-- Executive Footer & 1-Click Unsubscribe -->
                    <tr>
                        <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 20px 32px; text-align: right; font-size: 12px; color: #64748B;">
                            <div style="font-weight: 700; color: #0F172A; margin-bottom: 4px;">
                                منصة كَنزين التعليمية | KNZiN Platform
                            </div>
                            <div style="margin-bottom: 8px;">
                                المهارة ورأس المال معاً — جميع التعاملات والجوائز معتمدة بالدولار الأمريكي (<span dir="ltr" style="font-family: 'JetBrains Mono', monospace;">$ USD</span>).
                            </div>
                            @if(!empty($unsubscribeUrl))
                                <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #CBD5E1;">
                                    لإلغاء الاشتراك من الرسائل الترويجية بنقرة واحدة:
                                    <a href="{{ $unsubscribeUrl }}" style="color: #1877f2; text-decoration: underline; font-weight: 700;">
                                        إلغاء الاشتراك / Unsubscribe
                                    </a>
                                </div>
                            @endif
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
