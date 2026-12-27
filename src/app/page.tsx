import Link from "next/link";
import Robot3D from "@/components/Robot3D";

export default function Home() {
  return (
    <main className="flex flex-col flex-1 items-center justify-center relative overflow-hidden px-6 py-16 bg-white">
      {/* ===== Orange Floating Orbs (Background) ===== */}
      <div className="absolute top-20 left-20 w-72 h-72 rounded-full bg-orange-200/40 blur-3xl animate-float pointer-events-none" />
      <div
        className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-orange-100/50 blur-3xl animate-float pointer-events-none"
        style={{ animationDelay: "3s" }}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-orange-50/60 blur-3xl animate-spin-slow pointer-events-none" />

      {/* ===== Header ===== */}
      <div className="relative z-10 w-full max-w-6xl flex items-center justify-between mb-10">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🤖</span>
          <div>
            <h1 className="text-2xl font-bold text-black">
              Neural<span className="text-orange-500">Chat</span>
            </h1>
            <p className="text-xs text-gray-500">AI Content Generator</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="#pricing"
            className="hidden sm:block text-sm font-medium text-gray-600 hover:text-orange-500 transition-colors"
          >
            Pricing
          </a>
          <Link
            href="/login"
            className="hidden sm:block text-sm font-medium text-gray-600 hover:text-orange-500 transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-xl font-semibold text-white bg-orange-500 hover:bg-orange-600 transition-all hover:shadow-[0_0_20px_rgba(255,107,0,0.4)]"
          >
            Get Started 🚀
          </Link>
        </div>
      </div>

      {/* ===== Hero Content ===== */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl">
        {/* Badge */}
        <div className="glass rounded-full px-5 py-2 mb-6 neon-border-soft animate-pulse-glow">
          <span className="text-sm font-medium text-orange-500">
            ✨ AI-Powered Content Generator
          </span>
        </div>

        {/* Title */}
        <h2 className="text-4xl sm:text-6xl font-bold leading-tight tracking-tight text-black">
          Create <span className="text-orange-500">Stunning</span>
          <br />
          Social Media <span className="text-orange-500">Content</span>
        </h2>

        {/* Subtitle */}
        <p className="mt-5 text-lg text-gray-600 max-w-2xl leading-relaxed">
          Upload an image — our AI asks the right questions, then generates
          perfect captions, hashtags & SEO keywords in{" "}
          <span className="text-orange-500 font-semibold">any language</span>,
          for <span className="text-orange-500 font-semibold">any platform</span>.
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <Link
            href="/generate"
            className="px-8 py-4 rounded-xl font-semibold text-white bg-orange-500 hover:bg-orange-600 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,107,0,0.5)]"
          >
            🚀 Start Generating — Free
          </Link>
          <Link
            href="/generate"
            className="px-8 py-4 rounded-xl font-semibold text-black bg-white border-2 border-orange-200 hover:border-orange-400 transition-all duration-300 hover:scale-105"
          >
            ✨ See How It Works
          </Link>
        </div>
      </div>

      {/* ===== BIG Center Robot ===== */}
      <div className="relative z-10 mt-8 w-full max-w-2xl">
        <Robot3D />
        <p className="text-center text-sm text-gray-400 mt-2">
          🖱️ Move your mouse — the robot follows you!
        </p>
      </div>

      {/* ===== Feature Cards ===== */}
      <div className="relative z-10 mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl w-full">
        {[
          {
            icon: "📸",
            title: "Image → Content",
            desc: "Upload any image, AI analyzes it and asks what you need.",
          },
          {
            icon: "🌍",
            title: "10+ Languages",
            desc: "English, Urdu, Arabic, Hindi, Chinese & more.",
          },
          {
            icon: "🎨",
            title: "10 Styles",
            desc: "Funny, Professional, Story, Sales, Hype & more.",
          },
        ].map((feature, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-6 text-center border border-orange-100 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-100 transition-all duration-300 cursor-default hover:scale-105"
          >
            <div className="text-4xl mb-3">{feature.icon}</div>
            <h3 className="text-lg font-bold mb-2 text-black">
              {feature.title}
            </h3>
            <p className="text-sm text-gray-500">{feature.desc}</p>
          </div>
        ))}
      </div>

      {/* ===== 3D Pricing Cards (display-only) ===== */}
      <div id="pricing" className="relative z-10 mt-20 w-full max-w-5xl scroll-mt-24">
        <div className="text-center mb-10">
          <span className="glass rounded-full px-5 py-2 neon-border-soft inline-block mb-4">
            <span className="text-sm font-medium text-orange-500">💎 Simple Pricing</span>
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-black">
            Pick Your <span className="text-orange-500">Plan</span>
          </h2>
          <p className="mt-3 text-gray-500">
            Start free — upgrade anytime. Prices in PKR.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {/* Monthly */}
          <div className="price-card-3d">
            <div className="price-card-face bg-white border-2 border-orange-100">
              <h3 className="text-lg font-bold text-black">Monthly</h3>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-4xl font-extrabold text-black">Rs 999</span>
                <span className="text-gray-400 font-medium mb-1">/mo</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-gray-600 text-left">
                <li>✅ 20 AI posts / month</li>
                <li>✅ Image → content</li>
                <li>✅ 10+ languages</li>
                <li>✅ Chat history</li>
                <li>❌ Brand Kit</li>
              </ul>
              <button className="mt-7 w-full py-3 rounded-xl font-semibold border-2 border-orange-300 text-orange-600 hover:bg-orange-50 transition-all cursor-not-allowed">
                Coming Soon
              </button>
            </div>
          </div>

          {/* Yearly — highlighted */}
          <div className="price-card-3d price-card-featured">
            <div className="price-card-face bg-black border-2 border-orange-500">
              <span className="inline-block px-3 py-1 rounded-full bg-orange-500 text-white text-[11px] font-bold tracking-wide">
                MOST POPULAR
              </span>
              <h3 className="mt-3 text-lg font-bold text-white">Yearly</h3>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-4xl font-extrabold text-orange-400">
                  Rs 7,999
                </span>
                <span className="text-gray-400 font-medium mb-1">/yr</span>
              </div>
              <p className="text-xs text-orange-300 font-semibold mt-1">
                Save 33% vs Monthly
              </p>
              <ul className="mt-6 space-y-3 text-sm text-gray-300 text-left">
                <li>✅ 240 AI posts / year</li>
                <li>✅ Image → content</li>
                <li>✅ 10+ languages</li>
                <li>✅ Chat history</li>
                <li>✅ Brand Kit included</li>
              </ul>
              <button className="mt-7 w-full py-3 rounded-xl font-bold bg-orange-500 hover:bg-orange-600 text-white transition-all cursor-not-allowed">
                Coming Soon
              </button>
            </div>
          </div>

          {/* Lifetime — launch offer */}
          <div className="price-card-3d">
            <div className="price-card-face bg-white border-2 border-orange-100 relative">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-orange-500 text-white text-[11px] font-bold whitespace-nowrap shadow-lg">
                🚀 LAUNCH — FIRST 50 USERS
              </span>
              <h3 className="text-lg font-bold text-black">Lifetime</h3>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-4xl font-extrabold text-black">Rs 2,999</span>
                <span className="text-gray-400 font-medium mb-1">once</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-gray-600 text-left">
                <li>✅ Unlimited AI posts</li>
                <li>✅ Image → content</li>
                <li>✅ 10+ languages</li>
                <li>✅ Chat history</li>
                <li>✅ Brand Kit included</li>
                <li>✅ All future updates</li>
              </ul>
              <button className="mt-7 w-full py-3 rounded-xl font-semibold border-2 border-orange-300 text-orange-600 hover:bg-orange-50 transition-all cursor-not-allowed">
                Coming Soon
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          * Display preview — billing launches soon. Free plan: 20 posts every month.
        </p>
      </div>

      {/* ===== Footer ===== */}
      <p className="relative z-10 mt-14 text-sm text-gray-400">
        💜 Built with Next.js + Three.js + Gemini AI • 100% Free
      </p>
    </main>
  );
}
