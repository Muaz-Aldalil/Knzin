<!DOCTYPE html>
<html lang="ar" dir="rtl" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>{{ $subject ?? 'كنزين | KNZiN' }}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');

        *, *::before, *::after {
            box-sizing: border-box;
        }

        html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
        }

        table, td {
            mso-table-lspace: 0pt !important;
            mso-table-rspace: 0pt !important;
        }

        .rounded-table {
            border-collapse: separate !important;
            border-spacing: 0 !important;
        }

        @media only screen and (min-width: 600px) {
            .email-shell {
                padding: 36px 20px !important;
            }
            .email-header {
                padding: 24px 32px !important;
            }
            .email-body {
                padding: 32px !important;
            }
            .email-footer {
                padding: 20px 32px !important;
            }
        }

        @media (prefers-color-scheme: dark) {
            .email-bg {
                background-color: #000000 !important;
            }
            .email-card {
                background-color: #0a0d14 !important;
                border-color: #18202d !important;
            }
            .email-header {
                background-color: #0a0d14 !important;
                border-bottom-color: #18202d !important;
            }
            .email-heading {
                color: #F8FAFC !important;
            }
            .email-text {
                color: #CBD5E1 !important;
            }
            .email-muted {
                color: #94A3B8 !important;
            }
            .email-callout {
                background-color: #121622 !important;
                border-color: #f5b301 !important;
            }
            .email-callout-label {
                color: #FBBF24 !important;
            }
            .email-callout-value {
                color: #F8FAFC !important;
            }
            .email-callout-meta {
                color: #CBD5E1 !important;
            }
            .email-serial-chip {
                background-color: #161c28 !important;
                border-color: #f5b301 !important;
                color: #FDE68A !important;
            }
            .email-footer {
                background-color: #07090f !important;
                border-top-color: #18202d !important;
            }
        }
    </style>
</head>
<body class="email-bg" style="margin: 0; padding: 0; width: 100% !important; background-color: #F4F6F9; font-family: 'Tajawal', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Tahoma, Arial, sans-serif; color: #0F172A; direction: rtl; text-align: right; -webkit-font-smoothing: antialiased;">
    <!-- Full-Width Outer Wrapper (ZERO horizontal padding on <table> to prevent RTL mobile overflow) -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-bg" style="width: 100%; margin: 0; padding: 0; border-collapse: collapse; background-color: #F4F6F9;">
        <tr>
            <td align="center" class="email-shell" style="padding: 20px 12px; vertical-align: top;">
                <!--[if mso]>
                <table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td>
                <![endif]-->

                <!-- Hybrid Executive Reading Card (#FFFFFF inside #F4F6F9 outer frame) -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-card rounded-table" style="width: 100%; max-width: 600px; margin: 0 auto; border-collapse: separate; border-spacing: 0; background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; overflow: hidden;">
                    <!-- Precision Brand Gold Crown Bar -->
                    <tr>
                        <td style="height: 3px; background-color: #f5b301; font-size: 0; line-height: 0; padding: 0;">&nbsp;</td>
                    </tr>

                    <!-- Obsidian Dark Brand Header Banner (#0a0d14 + #f5b301 Gold Emblem) -->
                    <tr>
                        <td class="email-header" style="background-color: #0a0d14; padding: 20px; border-bottom: 1px solid #18202d; text-align: right;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
                                <tr>
                                    <td align="right" valign="middle" style="text-align: right; vertical-align: middle;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="rounded-table" style="border-collapse: separate; border-spacing: 0; display: inline-table;">
                                            <tr>
                                                <td align="center" valign="middle" style="width: 32px; height: 32px; background-color: #161c28; border: 1px solid #f5b301; border-radius: 8px; color: #f5b301; font-family: 'Tajawal', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 16px; font-weight: 800; line-height: 30px; text-align: center;">
                                                    ك
                                                </td>
                                                <td style="width: 10px; font-size: 0; line-height: 0;">&nbsp;</td>
                                                <td valign="middle" style="vertical-align: middle; white-space: nowrap;">
                                                    <span style="font-size: 18px; font-weight: 800; color: #FFFFFF;">كنزين</span>
                                                    <span style="font-size: 14px; color: #475569; padding: 0 5px;">|</span>
                                                    <span dir="ltr" style="display: inline-block; font-size: 14px; font-weight: 800; color: #f5b301; letter-spacing: 0.08em;">KNZiN</span>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    @if(!empty($badgeLabel))
                                    <td align="left" valign="middle" dir="ltr" style="text-align: left; vertical-align: middle; padding-right: 10px;">
                                        <span style="display: inline-block; font-family: 'SF Mono', 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace; font-size: 9.5px; line-height: 1.35; font-weight: 700; color: #f5b301; letter-spacing: 0.06em; text-transform: uppercase;">
                                            {{ $badgeLabel }}
                                        </span>
                                    </td>
                                    @endif
                                </tr>
                                <tr>
                                    <td colspan="{{ !empty($badgeLabel) ? '2' : '1' }}" style="padding-top: 8px; font-size: 12px; line-height: 1.5; color: #94A3B8; font-weight: 500; text-align: right;">
                                        {{ $headerSubtitle ?? 'حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي' }}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td class="email-body" style="padding: 24px 20px; text-align: right; color: #0F172A; font-size: 15px; line-height: 1.75; word-break: break-word; overflow-wrap: break-word;">
                            @if(!empty($greeting))
                                <h1 class="email-heading" style="margin: 0 0 14px 0; font-size: 20px; line-height: 1.35; font-weight: 800; color: #0a0d14;">
                                    {{ $greeting }}
                                </h1>
                            @endif

                            @if(!empty($introLines) && is_array($introLines))
                                @foreach($introLines as $line)
                                    <p class="email-text" style="margin: 0 0 14px 0; color: #1E293B; font-size: 15px; line-height: 1.75;">
                                        {{ $line }}
                                    </p>
                                @endforeach
                            @endif

                            <!-- Financial & Serial Callout Box (#FFFBEB / #F59E0B) -->
                            @if(!empty($calloutValue) || !empty($calloutLabel) || (!empty($serialBadges) && is_array($serialBadges)))
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="rounded-table" style="width: 100%; border-collapse: separate; border-spacing: 0; margin: 20px 0;">
                                    <tr>
                                        <td class="email-callout" style="background-color: #FFFBEB; border: 1px solid #F59E0B; border-radius: 12px; padding: 16px 18px; text-align: right; word-break: break-word; overflow-wrap: break-word;">
                                            @if(!empty($calloutLabel))
                                                <div class="email-callout-label" style="font-size: 12px; font-weight: 700; color: #92400E; margin-bottom: 6px;">
                                                    {{ $calloutLabel }}
                                                </div>
                                            @endif
                                            @if(!empty($calloutValue))
                                                <div dir="ltr" class="email-callout-value" style="display: inline-block; font-family: 'SF Mono', 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace; font-size: 20px; font-weight: 800; color: #0a0d14; letter-spacing: 0.02em; word-break: break-word;">
                                                    {{ $calloutValue }}
                                                </div>
                                            @endif
                                            @if(!empty($calloutMeta))
                                                <div class="email-callout-meta" style="font-size: 13px; color: #78350F; margin-top: 6px; line-height: 1.6;">
                                                    {{ $calloutMeta }}
                                                </div>
                                            @endif
                                            @if(!empty($serialBadges) && is_array($serialBadges))
                                                <div style="margin-top: 10px;">
                                                    @foreach($serialBadges as $serial)
                                                        <span dir="ltr" class="email-serial-chip" style="display: inline-block; font-family: 'SF Mono', 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace; font-size: 12px; font-weight: 700; color: #0a0d14; background-color: #FEF3C7; border: 1px solid #F59E0B; border-radius: 6px; padding: 4px 10px; margin: 3px 0 3px 6px; word-break: break-all;">
                                                            {{ $serial }}
                                                        </span>
                                                    @endforeach
                                                </div>
                                            @endif
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            <!-- Primary Royal Blue Action CTA (#1877f2, min-height 44px, mobile-safe wrapping) -->
                            @if(!empty($actionText) && !empty($actionUrl))
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; margin: 24px 0;">
                                    <tr>
                                        <td align="center" style="text-align: center;">
                                            <a href="{{ $actionUrl }}" target="_blank" rel="noopener noreferrer" style="display: inline-block; max-width: 100%; padding: 13px 26px; background-color: #1877f2; color: #FFFFFF; font-size: 14.5px; line-height: 1.4; font-weight: 800; text-decoration: none; border-radius: 12px; text-align: center;">
                                                {{ $actionText }}
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            @if(!empty($outroLines) && is_array($outroLines))
                                @foreach($outroLines as $line)
                                    <p class="email-text" style="margin: 0 0 12px 0; color: #334155; font-size: 14px; line-height: 1.7;">
                                        {{ $line }}
                                    </p>
                                @endforeach
                            @endif
                        </td>
                    </tr>

                    <!-- Executive Footer & 1-Click Unsubscribe -->
                    <tr>
                        <td class="email-footer" style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 18px 20px; text-align: right; font-size: 12px; color: #64748B;">
                            <div class="email-heading" style="font-weight: 700; color: #0F172A; margin-bottom: 4px;">
                                منصة كنزين التعليمية | KNZiN Platform
                            </div>
                            <div class="email-muted" style="margin-bottom: 6px; line-height: 1.6;">
                                المهارة ورأس المال معاً — جميع التعاملات والجوائز معتمدة بالدولار الأمريكي (<bdi dir="ltr" style="font-family: 'SF Mono', 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace;">USD $</bdi>).
                            </div>
                            @if(!empty($unsubscribeUrl))
                                <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #E2E8F0; line-height: 1.6;">
                                    لإلغاء الاشتراك من الرسائل الترويجية بنقرة واحدة:
                                    <a href="{{ $unsubscribeUrl }}" style="color: #1877f2; text-decoration: underline; font-weight: 700;">
                                        إلغاء الاشتراك / Unsubscribe
                                    </a>
                                </div>
                            @endif
                        </td>
                    </tr>
                </table>

                <!--[if mso]>
                </td></tr></table>
                <![endif]-->
            </td>
        </tr>
    </table>
</body>
</html>
