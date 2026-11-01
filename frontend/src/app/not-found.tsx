import Link from 'next/link';

export default function GlobalNotFound() {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-slate-50 dark:bg-black flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full text-center space-y-4 bg-white dark:bg-surface border border-slate-200 dark:border-border-subtle p-8 rounded-2xl shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 dark:bg-[#121622] border border-slate-200 dark:border-[#18202d] flex items-center justify-center text-amber-500 text-2xl font-black">
            404
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            الصفحة غير موجودة | Page Not Found
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            الرابط الذي تحاول الوصول إليه غير موجود أو تم نقله. يرجى العودة إلى المنصة الرئيسية.
          </p>
          <div className="pt-2">
            <Link
              href="/ar"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors shadow-lg"
            >
              الذهاب إلى منصة كنزين الرئيسية
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
