/**
 * Dev Software Chatbot — Knowledge Base v2
 * Supports: text variance (texts[]), link cards, rich responses.
 * Each entry: { texts (array, picked randomly), quickReplies, cards?, links? }
 */

import { getPlan, OPEN_WEIGHT_MODELS, STARTER_BILLING_OPTIONS } from "../server/subscription-plans";

const starterPricing = STARTER_BILLING_OPTIONS.map(({ label, amountINR }) => `₹${amountINR.toLocaleString("en-IN")} / ${label}`).join(" or ");
const cloudPrice = (amount) => `₹${amount.toLocaleString("en-IN")}`;
const pro = getPlan("medium");
const enterprise = getPlan("highest");
const proAnnual = getPlan("medium", "annual");
const enterpriseAnnual = getPlan("highest", "annual");


// Helper: pick random from array
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getText(entry) {
  if (!entry) return "";
  if (entry.texts) return pick(entry.texts);
  if (entry.text) return entry.text;
  return "";
}

export const KNOWLEDGE = {
  // ── Greetings & Social ──────────────────────────────────────────

  greeting: {
    texts: [
      "Tell me the outcome you want. I can jump to exact sections, guide Cloud plans and account management, collect a project brief, or send a team message after you confirm the action.",
    ],
    quickReplies: ["Manage my subscription", "Compare Cloud plans", "Submit a project brief", "Message the team"],
  },

  farewell: {
    texts: [
      "All set. Your current conversation context is saved for this session.",
    ],
    quickReplies: [],
  },

  thanks: {
    texts: [
      "You can continue with a concrete action whenever you're ready — manage Cloud, submit a project brief, or message the team.",
    ],
    quickReplies: ["Manage my subscription", "Submit a project brief", "Message the team"],
  },

  // ── Services ───────────────────────────────────────────────────

  service_web: {
    texts: [
      "We build modern web applications using React & Next.js. Here's what we cover:\n\n• **Progressive Web Apps** — fast, installable, offline-capable\n• **E-commerce Platforms** — payments, inventory, analytics\n• **Real-time Apps** — live dashboards, collaboration tools\n• **API Integration** — connect any third-party service\n• **Landing Pages** — high-conversion, brand-aligned\n\nAll our web apps are responsive, SEO-optimized, and built for scale.",
    ],
    quickReplies: ["Mobile Apps", "AI Solutions", "Start a Project"],
  },

  service_mobile: {
    texts: [
      "We develop native and cross-platform mobile apps:\n\n• **iOS & Android** — native performance\n• **React Native** — one codebase, both platforms\n• **Flutter** — beautiful, natively compiled apps\n• **App Store Optimization** — visibility & downloads\n• **Push Notifications & Analytics** — engagement tracking\n\nWe handle the full lifecycle from design to App Store/Play Store deployment.",
    ],
    quickReplies: ["Web Development", "Start a Project", "Get a Quote"],
  },

  service_ai: {
    texts: [
      "Our AI solutions team builds intelligent systems:\n\n• **Machine Learning Models** — custom trained for your data\n• **NLP** — text analysis, chatbots, sentiment analysis\n• **Computer Vision** — image recognition, object detection\n• **Predictive Analytics** — forecasting, recommendations\n• **AI Assistants** — custom chatbots and automation\n\nWe also offer AI model access through our Dev Software Cloud platform (OpenAI, Gemini, Claude and open-weight models).",
    ],
    quickReplies: ["Cloud AI Access", "Start a Project", "Our Services"],
  },

  service_saas: {
    texts: [
      "We architect and build full SaaS platforms:\n\n• **Multi-tenant Architecture** — isolated data per tenant\n• **Subscription Management** — billing cycles, plan tiers\n• **Auth & RBAC** — secure role-based access control\n• **Cloud Infrastructure** — scalable, auto-provisioning\n• **Auto Scaling** — handles traffic spikes automatically\n\nWe've built production SaaS products end-to-end.",
    ],
    quickReplies: ["Start a Project", "Custom Software", "Contact Us"],
  },

  service_custom: {
    texts: [
      "Our custom software solutions include:\n\n• **Process Automation** — eliminate repetitive work\n• **Internal Dashboards** — real-time business metrics\n• **Legacy Modernization** — upgrade old systems\n• **System Integrations** — connect your tools together\n• **Custom CRM/ERP** — tailored to your workflows\n\nEvery solution is built from scratch for your specific needs.",
    ],
    quickReplies: ["Start a Project", "Database & Backend", "Get a Quote"],
  },

  service_database: {
    texts: [
      "We handle the full backend and data layer:\n\n• **Database Design** — relational, NoSQL, or hybrid\n• **REST & GraphQL APIs** — fast, documented, versioned\n• **Microservices** — decoupled, independently deployable\n• **Real-time Data** — WebSockets, live sync\n• **Cloud DB Management** — backups, optimization, scaling\n\nWe choose the right database for your use case — PostgreSQL, MongoDB, Firebase, or others.",
    ],
    quickReplies: ["Start a Project", "Security & Compliance", "Our Services"],
  },

  service_security: {
    texts: [
      "Security is baked into every project we build:\n\n• **Security Audits** — identify vulnerabilities\n• **OWASP Compliance** — follow industry standards\n• **Data Encryption** — at rest and in transit\n• **Access Control** — auth, RBAC, least privilege\n• **GDPR & HIPAA** — regulatory compliance\n\nWe don't treat security as an afterthought — it's part of our architecture from day one.",
    ],
    quickReplies: ["Start a Project", "Contact Us", "Our Services"],
  },

  service_uiux: {
    texts: [
      "Our design process covers the full UX spectrum:\n\n• **User Research** — understand your audience\n• **Wireframes & Prototypes** — test before building\n• **Design Systems** — consistent, scalable components\n• **Responsive Design** — works on every screen size\n• **Developer Handoff** — pixel-perfect implementation\n\nWe design interfaces that are both beautiful and functional.",
    ],
    quickReplies: ["Start a Project", "Web Development", "Mobile Apps"],
  },

  // ── NEW: Process & Methodology ───────────────────────────────────

  process: {
    texts: [
      "Our development process follows a structured but flexible approach:\n\n• **1. Discovery** — understand your goals, users, and constraints\n• **2. Planning** — architecture, tech stack, milestones, and timeline\n• **3. Design** — wireframes, UI/UX, and prototype validation\n• **4. Development** — agile sprints with regular demos\n• **5. Testing** — QA, performance, security, and UAT\n• **6. Launch & Support** — deployment, monitoring, and iterations\n\nWe keep you in the loop at every stage.",
    ],
    quickReplies: ["Start a Project", "Our Team", "Pricing"],
  },

  tech_stack: {
    texts: [
      "We pick the right tools for each project. Here's our core stack:\n\n• **Frontend:** React, Next.js, Vue.js, Tailwind CSS, Framer Motion\n• **Mobile:** React Native, Flutter, Swift, Kotlin\n• **Backend:** Node.js, Python, Go, Java\n• **Database:** PostgreSQL, MongoDB, Firebase, Redis\n• **Cloud:** AWS, Vercel, Netlify, Docker, Kubernetes\n• **AI/ML:** TensorFlow, PyTorch, OpenAI, LangChain\n\nWe're not locked into one stack — we choose what fits your project best.",
    ],
    quickReplies: ["Start a Project", "Our Services", "Cloud Plans"],
  },

  team: {
    texts: [
      "Dev Software is a lean, focused engineering team. We don't believe in bloated agencies.\n\n• **Core Engineers** — full-stack developers who own projects end-to-end\n• **Design Lead** — ensures every pixel has purpose\n• **Project Coordinator** — keeps things on track and you informed\n• **On-demand Specialists** — DevOps, AI/ML, security brought in when needed\n\nYou work directly with the people building your product — no account manager middlemen.",
    ],
    quickReplies: ["Our Portfolio", "Start a Project", "Contact Us"],
  },

  pricing: {
    texts: [
      "Our pricing is project-based and transparent:\n\n• **MVP/Prototype** — under ₹5,000 (quick validation)\n• **Full Production Build** — ₹5,000 - ₹20,000 (complete product)\n• **Enterprise Scale** — ₹20,000 - ₹50,000 (complex systems)\n• **Custom Ecosystem** — ₹50,000+ (multi-product platforms)\n\nEvery project gets a detailed quote upfront. No hidden fees, no surprises.\n\nWe also offer **Quick Start** for ₹99 — priority response within 48 hours.",
    ],
    quickReplies: ["Start a Project", "Quick Start", "Get a Quote"],
    cards: [
      { title: "Start a Project", desc: "Get a detailed quote for your idea", link: "/dev/request", cta: "Get Started" },
      { title: "Quick Start", desc: "Priority service — response under 48 hours", link: "/dev/quick-start", cta: "₹99 One-time" },
    ],
  },

  timeline_delivery: {
    texts: [
      "Delivery timelines depend on project scope:\n\n• **1-2 weeks** — MVPs, landing pages, small fixes\n• **2-4 weeks** — Full production apps, standard features\n• **4-8 weeks** — Complex apps with integrations\n• **8-12 weeks** — Enterprise platforms, SaaS products\n• **16+ weeks** — Multi-product ecosystems\n\nWe give you a realistic timeline upfront and stick to it. Rush delivery is available for urgent projects.",
    ],
    quickReplies: ["Start a Project", "Our Process", "Contact Us"],
  },

  testimonials: {
    texts: [
      `Here's what our clients say about working with us:\n\n• *"They delivered our fintech dashboard in record time. The real-time features are flawless."* — FinTech Startup\n\n• *"The mobile app exceeded our expectations. Smooth performance on both iOS and Android."* — HealthVote Team\n\n• *"Dev Software built our entire SaaS platform from scratch. It scales beautifully."* — Nexus CRM\n\n• *"Quick turnaround, clean code, and they actually listen to feedback."* — EduLearn\n\n**98% client satisfaction** across 50+ projects.`,
    ],
    quickReplies: ["Our Portfolio", "Start a Project", "Contact Us"],
  },

  refund_cancellation: {
    texts: [
      "Here's our policy on refunds and cancellations:\n\n• **Quick Start (₹99)** — Non-refundable once we begin processing\n• **Cloud Subscriptions** — Cancel anytime from your dashboard. You keep access until the current billing period ends. No partial refunds.\n• **Cloud Rentals** — Non-refundable upfront fee (₹1). You're billed only for compute hours used.\n• **Project Work** — We work in milestones. Each milestone is paid upon completion and approval.\n\nFor any concerns, reach out to us directly and we'll work it out.",
    ],
    quickReplies: ["Cloud Plans", "Contact Us", "Quick Start"],
  },

  competitors: {
    texts: [
      "What makes Dev Software different from typical agencies:\n\n• **No middlemen** — you talk directly to the engineers building your product\n• **Fixed pricing** — detailed quotes upfront, no hourly billing surprises\n• **Real technology** — we build production-grade systems, not WordPress templates\n• **Speed** — most projects start within 24-48 hours\n• **Own your code** — full source code ownership transferred to you\n• **Post-launch support** — we don't disappear after delivery\n\nWe're software builders, not slide-makers.",
    ],
    quickReplies: ["Our Services", "Our Portfolio", "Start a Project"],
  },

  location_office: {
    texts: [
      "Dev Software operates as a distributed team, which keeps our costs low and our talent global.\n\n• **Reach us anytime** via email\n• **Email:** devsoftwarestudios@gmail.com\n• **Response time:** within 24 hours\n\nWe serve clients across India and internationally.",
    ],
    quickReplies: ["Contact Us", "Start a Project", "Our Services"],
  },

  comparison_react_nextjs: {
    texts: [
      "Great question! Here's when to use each:\n\n• **React** — Best for SPAs (Single Page Apps), interactive dashboards, and when you need full client-side control. Think: internal tools, admin panels.\n\n• **Next.js** — Best for public-facing websites, SEO-critical pages, e-commerce, and when you need server-side rendering. Think: marketing sites, blogs, SaaS landing pages.\n\n**Our recommendation:** For most business products, we use **Next.js** because it gives you React + SSR + routing + API routes in one framework.\n\nWant to discuss what's right for your specific project?",
    ],
    quickReplies: ["Start a Project", "Our Tech Stack", "Contact Us"],
  },

  react_vs_flutter: {
    texts: [
      "Here's a quick comparison for mobile development:\n\n• **React Native** — JavaScript/TypeScript ecosystem, huge community, share code with web app, great for teams that already use React.\n\n• **Flutter** — Dart language, beautiful custom UI out of the box, excellent performance, single codebase for mobile + web + desktop.\n\n**Our take:** If you have a React web app, React Native is faster to ship. If you want the most polished, custom mobile UI, Flutter is excellent. Both deliver production-quality apps.\n\nWe can help you pick the right one for your project.",
    ],
    quickReplies: ["Start a Project", "Mobile Apps", "Contact Us"],
  },

  // ── Cloud Plans ────────────────────────────────────────────────

  cloud_plans: {
    texts: [
      `Starter offers ${starterPricing}. Pro costs ${cloudPrice(pro.monthlyAmountINR)} per month or ${cloudPrice(proAnnual.monthlyAmountINR)} annually. Enterprise costs ${cloudPrice(enterprise.monthlyAmountINR)} per month or ${cloudPrice(enterpriseAnnual.monthlyAmountINR)} annually. All plans include compute, open-weight LLMs and separate OpenAI, Gemini and Claude allowances.`,
    ],
    quickReplies: ["Starter Details", "Pro Plan", "Enterprise", "Rent Instead"],
    cards: [
      { title: "Starter", desc: starterPricing, link: "/dev/cloud#starter", cta: "View" },
      { title: "Pro", desc: "₹10,000/mo — 800 compute hours", link: "/dev/cloud#pro", cta: "View" },
      { title: "Enterprise", desc: "₹17,900/mo — 1000 hrs + GPU", link: "/dev/cloud#enterprise", cta: "View" },
    ],
  },

  cloud_pricing: {
    texts: [
      `Starter costs ${starterPricing} plus ₹100 setup. Pro is ₹10,000 per month or ₹1,08,000 per year, plus ₹954 setup. Enterprise is ₹17,900 per month or ₹1,93,320 per year, plus ₹1,200 setup. Annual terms are prepaid and refresh quotas monthly. Compute rentals cost ₹10 per actual usage hour with a ₹1 upfront charge.`,
    ],
    quickReplies: ["View Cloud Plans", "Rent Cloud", "Start a Project"],
  },

  cloud_starter: {
    texts: [
      `Starter is ${starterPricing} plus ₹100 setup. The 15-day option includes 300 compute hours, 150 per half. Monthly Starter has 650 hours, 325 for the first 15 days and 325 for the rest. Both include 100 hours each for OpenAI, Gemini and Claude per selected cycle.`,
    ],
    quickReplies: ["Upgrade to Pro", "Rent Instead", "Start a Project"],
    cards: [
      { title: "Get Starter Plan", desc: starterPricing, link: "/dev/cloud", cta: "Subscribe" },
    ],
  },

  cloud_pro: {
    texts: [
      `Pro includes 800 compute hours, 250 OpenAI hours, 300 Gemini hours, and 250 Claude hours per month. It costs ₹10,000 monthly or ₹1,08,000 prepaid annually, with a ₹954 setup fee.`,
    ],
    quickReplies: ["Enterprise Plan", "Subscribe Now", "Compare All Plans"],
    cards: [
      { title: "Get Pro Plan", desc: "₹10,000/mo — 800 compute hours", link: "/dev/cloud", cta: "Subscribe" },
    ],
  },

  cloud_enterprise: {
    texts: [
      `Enterprise includes 1,000 compute hours, 400 OpenAI hours, 400 Gemini hours, and 350 Claude hours per month, plus dedicated GPU access. It costs ₹17,900 monthly or ₹1,93,320 prepaid annually, with a ₹1,200 setup fee.`,
    ],
    quickReplies: ["Subscribe Now", "Pro Plan", "Contact Sales"],
    cards: [
      { title: "Get Enterprise", desc: "₹17,900/mo — full powerhouse", link: "/dev/cloud", cta: "Subscribe" },
      { title: "Contact Sales", desc: "Need a custom enterprise setup?", link: "/dev/contact", cta: "Talk to Us" },
    ],
  },

  cloud_rental: {
    texts: [
      "**Cloud Rent** — Pay only for what you use\n\n• **₹1 upfront** (non-refundable) to activate\n• **₹10 per actual compute hour**\n• ₹200/20 hours is reference pricing only — usage is not rounded up to 20 hours\n• 5 hours costs ₹50 and 12.5 hours costs ₹125\n• Choose duration: 1, 3, 7, 15, or 30 days\n• A Dev Software payment portal link is emailed after the rental ends; Razorpay SMS remains available as a secondary payment option\n• **One active rental per email** at a time\n\nPerfect for short-term projects, testing, or burst compute needs.",
    ],
    quickReplies: ["Rent Now", "Cloud Subscriptions", "Contact Us"],
    cards: [
      { title: "Rent Cloud", desc: "Pay-per-use compute starting at ₹1", link: "/dev/cloud", cta: "Rent Now" },
    ],
  },

  cloud_compare: {
    texts: [
      `Monthly compute and OpenAI / Gemini / Claude hours: Pro gives 800 and 250 / 300 / 250. Enterprise gives 1,000 and 400 / 400 / 350. Starter gives 300 compute hours over 15 days or 650 per month plus 100 hours for each AI provider per selected cycle.`,
    ],
    quickReplies: ["Subscribe Now", "Rent Instead", "Contact Sales"],
  },

  // ── Cloud FAQ ──────────────────────────────────────────────────

  cloud_faq_compute: {
    texts: [
      "Starter gives 300 compute hours per 15-day cycle or 650 per month. The 15-day option splits 150 + 150. Monthly Starter splits 325 + 325. Pro gives 800 and Enterprise gives 1,000 hours per month. Annual plans also refresh allowances monthly.",
    ],
    quickReplies: ["Pause Subscription", "AI Model Access", "View Plans"],
  },

  cloud_faq_pause: {
    texts: [
      "Manage pause and resume for eligible recurring plans from the Cloud Dashboard. Prepaid annual terms run to their end date. Contact support for help with an active annual term.",
    ],
    quickReplies: ["Upgrade Plan", "Cloud Plans", "Contact Support"],
  },

  cloud_faq_ai: {
    texts: [
      `The Cloud model lineup includes GPT-6 and GPT-6.2 Astra and Sol, Gemini 4 Hydrogen and Neon, Claude Opus and Sonnet 5.5, and open-weight models such as ${OPEN_WEIGHT_MODELS.join(", ")}. Provider allowances apply across that provider’s models. Contact support to confirm access for your account.`,
    ],
    quickReplies: ["Pro Plan", "Enterprise Plan", "Cloud Plans"],
  },

  cloud_faq_setup: {
    texts: [
      "The **one-time setup fee** covers your initial infrastructure provisioning:\n\n• Dedicated compute namespace isolation\n• Secure credential generation\n• VPC container configuration\n• Allocated rate-limit quotas\n\nThis is charged once when you first subscribe. Plan changes don't require a new setup fee.",
    ],
    quickReplies: ["Cloud Plans", "Contact Us"],
  },

  cloud_faq_upgrade: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["View Plans", "Cloud Dashboard", "Contact Us"],
  },

  // ── Quick Start ────────────────────────────────────────────────

  quick_start: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Start Quick Start", "Start a Project", "Cloud Plans"],
    cards: [
      { title: "Quick Start", desc: "₹99 one-time — priority response under 48 hours", link: "/dev/quick-start", cta: "Get Started" },
    ],
  },

  // ── Company ────────────────────────────────────────────────────

  about_company: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Our Services", "Portfolio", "Start a Project"],
  },

  portfolio: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Start a Project", "Our Services", "Contact Us"],
  },

  // ── Contact & Messaging ────────────────────────────────────────

  contact: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Send a Message", "Start a Project", "Cloud Plans"],
  },

  project_request: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Web Platform", "Mobile App", "Custom Software", "AI Solution"],
    action: "start_project_flow",
  },

  whatsapp: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Send a Message", "Start a Project", "Our Services"],
    cards: [
      { title: "Chat on WhatsApp", desc: "Message us directly for a quick response", link: "https://wa.me/919907958859?text=Hi%20DEV%20Infinity%2C%20I%27d%20like%20to%20discuss%20a%20project", cta: "Open WhatsApp", external: true },
    ],
  },

  support_help: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Cloud Dashboard", "Contact Us", "WhatsApp"],
  },

  // ── Legal ──────────────────────────────────────────────────────

  terms: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Read Full Terms", "Privacy Policy", "Contact Us"],
    links: { "Read Full Terms": "/dev/terms" },
  },

  privacy: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Read Privacy Policy", "Terms of Service", "Contact Us"],
    links: { "Read Privacy Policy": "/dev/privacy-policy", "Terms of Service": "/dev/terms" },
  },

  // ── Navigation ─────────────────────────────────────────────────

  navigation: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Services", "Cloud Plans", "About Us", "Contact"],
  },

  // ── Human handoff ──────────────────────────────────────────────

  human_handoff: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
    ],
    quickReplies: ["Send a Message", "WhatsApp", "Contact Page"],
    cards: [
      { title: "WhatsApp", desc: "Quick chat with our team", link: "https://wa.me/919907958859?text=Hi%2C%20I%20was%20chatting%20with%20your%20bot%20and%20would%20like%20to%20speak%20to%20someone", cta: "Open", external: true },
      { title: "Contact Form", desc: "Send a detailed message", link: "/dev/contact", cta: "Open" },
    ],
  },

  // ── Additional Services ───────────────────────────────────────

  service_ecommerce: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Our e-commerce development covers everything from storefront to checkout:\n\n• Custom storefronts with Next.js for SEO-optimized product pages\n• Secure payment integration (Razorpay, Stripe, UPI)\n• Real-time inventory tracking and order management\n• Admin dashboards with sales analytics\n• Mobile-responsive design that converts\n\nWe build on modern stacks: Next.js + Node.js + PostgreSQL, optimized for speed.",
      "Looking for an online store? We build end-to-end e-commerce platforms:\n\n• **Frontend:** Next.js or React with server-side rendering\n• **Backend:** Node.js or Python with REST/GraphQL APIs\n• **Database:** PostgreSQL for products/orders, Redis for sessions\n• **Payments:** Razorpay, Stripe, UPI, net banking\n• **Admin:** Full-featured dashboard for managing products, orders, and customers\n\nWant to discuss your e-commerce project?",
    ],
    quickReplies: ["Start a Project", "Pricing", "Our Portfolio"],
  },

  service_api: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Need APIs? We design and build robust API solutions:\n\n• RESTful and GraphQL APIs with full documentation\n• Authentication (JWT, OAuth 2.0, API keys)\n• Rate limiting, caching, and request validation\n• Database design and optimization for API performance\n• Third-party service integrations\n\nWhether you need a public API or internal microservices, we have got you covered.",
    ],
    quickReplies: ["Start a Project", "Our Tech Stack", "Contact Us"],
  },

  service_devops: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "DevOps is baked into every project we deliver:\n\n• Automated CI/CD with GitHub Actions or similar\n• Docker containerization for consistent deployments\n• Production and staging environments\n• SSL, domain configuration, and CDN setup\n• Monitoring and alerting for uptime\n\nWe handle the infrastructure so you can focus on your business.",
    ],
    quickReplies: ["Start a Project", "Our Process", "Cloud Plans"],
  },

  service_maintenance: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "We do not disappear after delivery. Our support model:\n\n• **30-day warranty** — Free bug fixes for any post-launch issues\n• **Documentation** — Full project docs, deployment guides, API references\n• **Code handover** — Clean, commented code you own 100%\n• **Ongoing support** — Available on retainer for continued maintenance\n\nMost of our clients continue working with us long after the initial delivery.",
    ],
    quickReplies: ["Start a Project", "Pricing", "Contact Us"],
  },

  service_dashboard: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "We create powerful, real-time dashboards:\n\n• Real-time data visualization with ECharts or Recharts\n• Responsive layouts that work on desktop and tablet\n• Role-based access control for different user types\n• Export to CSV/PDF functionality\n• Custom filters, date ranges, and drill-down views\n\nWhether it is internal tools or client-facing analytics, we deliver polished dashboards.",
    ],
    quickReplies: ["Start a Project", "Our Portfolio", "Contact Us"],
  },

  service_automation: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Looking to automate workflows? Here is what we can do:\n\n• Identify repetitive processes in your business\n• Design automated workflows with proper error handling\n• Integrate with your existing tools (email, CRM, spreadsheets)\n• Build dashboards to monitor automation performance\n\nTell us what you want to automate and we will suggest the best approach.",
    ],
    quickReplies: ["Start a Project", "Pricing", "Contact Us"],
  },

  service_web3: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "We have experience building decentralized applications:\n\n• Smart contracts in Solidity with full test coverage\n• React/Next.js frontends with Web3 wallet integration\n• NFT marketplaces and token-gated content\n• DeFi dashboards with real-time blockchain data\n\nWe can help you go from concept to deployed contract.",
    ],
    quickReplies: ["Start a Project", "Our Portfolio", "Contact Us"],
  },

  payment_methods: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Here is how you can pay for our services:\n\n• **UPI** — Google Pay, PhonePe, Paytm, or any UPI app\n• **Bank Transfer** — NEFT/IMPS to our account\n• **Razorpay** — Credit card, debit card, net banking via payment link\n• **International** — PayPal or Wise transfer\n\nFor cloud subscriptions, billing is handled automatically through Razorpay.",
    ],
    quickReplies: ["Start a Project", "Get a Quote", "Cloud Plans"],
  },

  revisions: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "We want you to be happy with the result. Here is how revisions work:\n\n• 2 rounds of revisions per milestone are included in the price\n• Minor tweaks and bug fixes are always free\n• Major scope changes may need a revised estimate\n• We share progress regularly so there are no surprises\n\nMost projects need very few revisions because we align on requirements upfront.",
    ],
    quickReplies: ["Start a Project", "Contact Us", "Pricing"],
  },

  communication: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "You will never be in the dark during your project. Here is how we stay in touch:\n\n• Progress updates every 2-3 days\n• Direct WhatsApp chat with your engineer\n• Video calls for demos and reviews\n• Shared project board for task tracking\n\nWe over-communicate rather than under-communicate.",
    ],
    quickReplies: ["Start a Project", "Our Process", "Contact Us"],
  },

  deployment_hosting: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Deployment and hosting are included. Here is our approach:\n\n• We set up the production environment as part of delivery\n• SSL, domain, and CDN configuration included\n• Automated CI/CD pipeline for future updates\n• Staging environment for testing before production\n\nHosting costs (AWS, Vercel, etc.) are typically $5-20/month depending on traffic.",
    ],
    quickReplies: ["Start a Project", "Cloud Plans", "Our Process"],
  },

  scalability: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "We build systems that grow with your business:\n\n• Modular architecture that allows adding features without rewrites\n• Database optimization for high read/write throughput\n• Caching layers (Redis, CDN) for fast response times\n• Microservices-ready design for complex systems\n\nWe plan for 10x growth from the start so you are not rebuilding in 6 months.",
    ],
    quickReplies: ["Start a Project", "Our Tech Stack", "Contact Us"],
  },

  uptime_sla: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Here is what we guarantee for uptime and reliability:\n\n• 99.9% uptime target for production applications\n• Automated health checks and error alerting\n• Daily database backups with point-in-time recovery\n• Proactive monitoring, not just reactive fixes\n\nWe set up monitoring before launch so we catch issues before you do.",
    ],
    quickReplies: ["Cloud Plans", "Contact Sales", "Start a Project"],
  },

  industries: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Our experience spans multiple sectors:\n\n• Fintech (dashboards, payment integrations)\n• Healthcare (mobile apps, patient management)\n• Education (online learning platforms)\n• SaaS (CRM, multi-tenant platforms)\n• E-commerce (marketplaces, D2C stores)\n• Logistics (tracking, fleet management)\n\nEach industry has unique requirements and we tailor our approach accordingly.",
    ],
    quickReplies: ["Start a Project", "Our Portfolio", "Contact Us"],
  },

  discounts: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Here is how you can get the most competitive pricing:\n\n• Start with Quick Start to get priority onboarding\n• Bundle multiple services (web + mobile + backend) for better rates\n• Long-term engagements get discounted monthly rates\n• Referral program: refer a client and both get 10% off\n\nThe best way to get an accurate price is to tell us about your project.",
    ],
    quickReplies: ["Start a Project", "Get a Quote", "Quick Start"],
  },

  internship: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Interested in joining Dev Software? Here is what you should know:\n\n• We are a small, focused team that works on real products\n• You will get hands-on experience with modern tech stacks\n• Remote-friendly with flexible hours\n• Send your resume and portfolio to devsoftwarestudios@gmail.com\n\nWe value skills and curiosity over degrees.",
    ],
    quickReplies: ["Contact Us", "Start a Project", "About Us"],
  },

  partnerships: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Looking to partner with us? Here is what that could look like:\n\n• White-label development: We build, you brand and deliver\n• Referral program: Earn a commission for every referred client\n• Co-development: Joint projects where we handle the tech\n\nReach out at devsoftwarestudios@gmail.com to discuss.",
    ],
    quickReplies: ["Contact Us", "Start a Project", "About Us"],
  },

  open_source: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Open source is part of our DNA:\n\n• Our entire tech stack is built on open-source tools\n• We leverage Gemma 4 and other open-source models on our cloud platform\n• When possible, we recommend open-source solutions to keep your costs down\n\nWe believe in building on the shoulders of giants.",
    ],
    quickReplies: ["Our Services", "Our Tech Stack", "Contact Us"],
  },

  free_consultation: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Yes! Every project starts with a free consultation:\n\n• Share your idea via the project request form or chat\n• We respond with a feasibility assessment and tech recommendation\n• You get a timeline and budget estimate\n• Zero obligation — decide when you are ready\n\nOr skip the queue with Quick Start for priority response within 48 hours.",
    ],
    quickReplies: ["Start a Project", "Get a Quote", "Quick Start"],
    cards: [
      {"title": "Start a Project", "desc": "Free consultation included", "link": "/dev/request", "cta": "Get Started"},
      {"title": "Quick Start", "desc": "Priority service", "link": "/dev/quick-start", "cta": "View"},
    ],
  },

  source_code: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "Full source code ownership is part of every project:\n\n• You get the complete source code repository\n• Full rights to modify, redistribute, and resell\n• We transfer the GitHub/GitLab repo to your account\n• No vendor lock-in or licensing restrictions\n\nThis is non-negotiable — you own what you pay for.",
    ],
    quickReplies: ["Start a Project", "Our Process", "Contact Us"],
  },

  nda: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "NDA and IP protection is standard practice for us:\n\n• We sign NDAs before diving into project details\n• Your intellectual property remains yours throughout and after the project\n• We do not share or publish your project without explicit permission\n• All communications and files are kept confidential\n\nRequest an NDA via email at devsoftwarestudios@gmail.com.",
    ],
    quickReplies: ["Start a Project", "Contact Us", "Our Process"],
  },

  gdpr_compliance: {
    texts: [
      "Eligible recurring plan changes are scheduled for your next renewal. For an annual plan, choose a new term at checkout after your current plan ends.",
      "We take data protection seriously:\n\n• All data encrypted in transit (HTTPS/TLS) and at rest\n• Role-based access control for all applications\n• Regular security audits and vulnerability scanning\n• GDPR-compliant data handling practices\n• Privacy policy and cookie consent built into every project\n\nSecurity is not an afterthought — it is part of our development checklist.",
    ],
    quickReplies: ["Start a Project", "Security & Compliance", "Contact Us"],
  },

  cloud_faq_data: {
    texts: [
      "Data handling and storage on DEV Cloud:\n\n• **Session data** — Isolated per user, cleared on session end\n• **API usage** — Logged for quota tracking and abuse prevention\n• **No data selling** — We never sell or share your data\n• **Data retention** — You can request data deletion at any time\n• **Encryption** — All data encrypted in transit and at rest\n\nYour code and data on our cloud remain private and secure.",
      "Here is how we handle your data on the cloud platform:\n\n• Each user gets isolated compute resources\n• API requests are logged for quota management only\n• No data is shared with third parties\n• You can request full data deletion via email\n\nPrivacy and security are foundational to our cloud platform.",
    ],
    quickReplies: ["Cloud Plans", "Security & Compliance", "Contact Support"],
  },

  cloud_faq_regions: {
    texts: [
      "Our cloud infrastructure is currently hosted in India:\n\n• Data centers in India for low-latency access\n• Ideal for Indian businesses and users\n• All data stored and processed within India\n• Compliant with Indian data localization requirements\n\nWe plan to expand to additional regions based on demand.",
      "DEV Cloud runs on Indian data centers:\n\n• Hosted in India for the best latency for Indian users\n• Data residency within India (compliant with local regulations)\n• Low-latency API responses for AI model inference\n\nCurrently available in India. We are evaluating expansion to other regions.",
    ],
    quickReplies: ["Cloud Plans", "Contact Sales", "Start a Project"],
  },

};

// ── Keyword → intent mapping (for intents not in ML model) ──────

export const KEYWORD_INTENTS = {
  process: ["process", "methodology", "how do you work", "approach", "workflow", "agile", "sprint", "development process", "how do you build", "steps"],
  tech_stack: ["tech stack", "technologies", "what technologies", "what tech", "frameworks", "tools you use", "what do you use", "language", "programming", "react vs", "next.js vs", "flutter vs"],
  team: ["team", "who builds", "who works", "developers", "engineers", "how many people", "team size", "who will work", "your team"],
  pricing: ["pricing", "how much", "cost", "rates", "charge", "price", "quote", "estimation", "budget", "expensive", "affordable", "cheap"],
  timeline_delivery: ["timeline", "how long", "delivery time", "turnaround", "how fast", "when will it", "deadline", "delivery", "ship", "duration", "estimated time"],
  testimonials: ["testimonial", "review", "feedback", "what clients say", "reputation", "past clients", "customer review", "rating", "satisfaction"],
  refund_cancellation: ["refund", "cancellation", "cancel", "money back", "return policy", "cancel subscription", "cancel plan", "cancel rental"],
  competitors: ["why you", "compared to", "vs other", "difference from", "better than", "unique", "what makes you", "why choose", "advantage"],
  location_office: ["location", "office", "where are you", "based in", "address", "city", "where is dev", "headquarters"],
  comparison_react_nextjs: ["react vs next", "nextjs vs react", "difference react next", "when to use next", "when to use react", "next.js or react"],
  react_vs_flutter: ["react native vs flutter", "flutter vs react", "which is better react native or flutter", "rn vs flutter", "mobile framework"],
  whatsapp: ["whatsapp", "whats app", "chat on whatsapp", "message on whatsapp", "direct chat", "talk to someone"],
  support_help: ["support", "help", "issue", "problem", "bug", "not working", "error", "technical support", "troubleshoot", "cloud issue"],
  cloud_compare: ["compare", "comparison", "difference between plans", "which plan", "plan comparison", "all plans", "vs plan"],
  service_ecommerce: ["ecommerce", "e-commerce", "online store", "online shop", "shopping cart", "product catalog", "online shopping", "sell online", "storefront", "marketplace"],
  service_api: ["api", "rest api", "graphql", "api development", "api integration", "endpoint", "backend api", "microservice"],
  service_devops: ["devops", "deployment", "hosting", "ci/cd", "cicd", "docker", "kubernetes", "aws", "cloud hosting", "deploy"],
  service_maintenance: ["maintenance", "support", "after launch", "post launch", "warranty", "bug fix", "ongoing support", "retainer"],
  service_dashboard: ["dashboard", "admin panel", "analytics", "report", "data visualization", "chart", "kpi", "admin"],
  service_automation: ["automation", "automate", "workflow", "bot", "script", "scheduled", "cron", "batch process", "repetitive"],
  service_web3: ["web3", "blockchain", "crypto", "smart contract", "nft", "defi", "solidity", "decentralized", "token", "dapp"],
  payment_methods: ["payment method", "how to pay", "pay you", "payment option", "upi", "razorpay", "stripe", "paypal"],
  revisions: ["revision", "changes after", "modify later", "edit after delivery", "change request", "iterate"],
  communication: ["communication", "how do you communicate", "updates", "progress", "stay in touch", "contact during project", "reporting"],
  deployment_hosting: ["where hosted", "hosting included", "server", "domain", "ssl", "cdn", "go live", "launch"],
  scalability: ["scalability", "scale", "performance", "traffic", "load", "speed", "optimize", "slow", "handle users"],
  uptime_sla: ["uptime", "sla", "reliability", "downtime", "guarantee", "backup", "disaster recovery"],
  industries: ["industry", "industries", "sector", "domain", "vertical", "what industries", "which industries"],
  discounts: ["discount", "offer", "coupon", "deal", "cheaper", "reduce price", "negotiate", "bulk pricing"],
  internship: ["internship", "intern", "job", "career", "hiring", "join", "work with you", "vacancy", "opening"],
  partnerships: ["partner", "partnership", "collaborate", "collaboration", "joint venture", "white label", "referral program"],
  open_source: ["open source", "oss", "contribute", "community", "free software"],
  free_consultation: ["free consultation", "free call", "free quote", "no obligation", "just looking", "exploring", "not sure yet"],
  source_code: ["source code", "code ownership", "own the code", "code rights", "ip ownership", "intellectual property", "who owns"],
  nda: ["nda", "non disclosure", "confidentiality", "confidential", "secrecy", "privacy agreement", "ip protection"],
  gdpr_compliance: ["gdpr", "compliance", "data protection", "privacy law", "security audit", "owasp", "hipaa"],
  cloud_faq_data: ["cloud data", "data storage", "data privacy", "where is my data", "data retention", "data security", "cloud privacy"],
  cloud_faq_regions: ["region", "data center", "location of server", "where hosted", "server location", "india server", "data residency"],
};

export const QUICK_REPLY_ROUTES = {
  "Our Services": { intent: "service_web", override: "Here's an overview of all our services:\n\n• **Web App Development** — React, Next.js, PWA, E-commerce\n• **Mobile App Development** — iOS, Android, React Native, Flutter\n• **AI Solutions** — ML, NLP, Computer Vision, Predictive Analytics\n• **Custom SaaS** — Multi-tenant, subscriptions, auto-scaling\n• **Custom Software** — Automation, dashboards, legacy modernization\n• **Database & Backend** — REST/GraphQL APIs, microservices\n• **Security & Compliance** — Audits, OWASP, encryption, GDPR\n• **UI/UX Design** — Research, prototypes, design systems\n\nWant details on any specific service?" },
  "Cloud Plans": { intent: "cloud_plans" },
  "Starter Details": { intent: "cloud_starter" },
  "Pro Plan": { intent: "cloud_pro" },
  "Enterprise": { intent: "cloud_enterprise" },
  "Enterprise Plan": { intent: "cloud_enterprise" },
  "Rent Instead": { intent: "cloud_rental" },
  "Rent Now": { intent: "cloud_rental" },
  "Rent Cloud": { intent: "cloud_rental" },
  "Cloud Subscriptions": { intent: "cloud_plans" },
  "View Cloud Plans": { intent: "cloud_plans" },
  "View Plans": { intent: "cloud_plans" },
  "Compare All Plans": { intent: "cloud_compare" },
  "Compare Plans": { intent: "cloud_compare" },
  "Subscribe Now": { link: "/dev/cloud#plans" },
  "Contact Sales": { link: "/dev/contact#contact-form" },
  "Contact Support": { link: "/dev/contact#contact-form" },
  "Contact Us": { link: "/dev/contact#contact-form" },
  "Contact Page": { link: "/dev/contact#contact-form" },
  "Contact": { link: "/dev/contact#contact-form" },
  "Start a Project": { intent: "project_request" },
  "Start Quick Start": { link: "/dev/quick-start" },
  "Get a Quote": { link: "/dev/request#project-wizard" },
  "Send a Message": { action: "start_message_flow" },
  "Message the team": { action: "start_message_flow" },
  "Submit a project brief": { action: "start_project_flow" },
  "Cloud Rent": { intent: "cloud_rental" },
  "Cloud Dashboard": { link: "/dev/cloud/dashboard#manage-subscription" },
  "Read Full Terms": { link: "/dev/terms" },
  "Privacy Policy": { link: "/dev/privacy-policy" },
  "Read Privacy Policy": { link: "/dev/privacy-policy" },
  "Terms of Service": { link: "/dev/terms" },
  "About Us": { link: "/dev/about" },
  "Portfolio": { intent: "portfolio" },
  "Services": { link: "/dev/services" },
  "Upgrade to Pro": { intent: "cloud_pro" },
  "AI Model Access": { intent: "cloud_faq_ai" },
  "Cloud AI Access": { intent: "cloud_faq_ai" },
  "Pause Subscription": { intent: "cloud_faq_pause" },
  "Upgrade Plan": { intent: "cloud_faq_upgrade" },
  "That's all": { intent: "farewell" },
  "Web Platform": { action: "set_project_type", value: "Web Platform" },
  "Mobile App": { action: "set_project_type", value: "Mobile App" },
  "Custom Software": { action: "set_project_type", value: "Custom Software" },
  "AI Solution": { action: "set_project_type", value: "AI Solution" },
  "Web Development": { intent: "service_web" },
  "Mobile Apps": { intent: "service_mobile" },
  "AI Solutions": { intent: "service_ai" },
  "Database & Backend": { intent: "service_database" },
  "Security & Compliance": { intent: "service_security" },
  // New routes
   "Our Process": { intent: "process" },
  "Our Team": { intent: "team" },
  "Our Portfolio": { intent: "portfolio" },
  "Testimonials": { intent: "testimonials" },
  "Pricing": { intent: "pricing" },
  "Quick Start": { intent: "quick_start" },
  "WhatsApp": { intent: "whatsapp" },
  "Talk to Human": { intent: "human_handoff" },
  "Connect to Team": { intent: "human_handoff" },
  // Additional service routes
  "E-Commerce": { intent: "service_ecommerce" },
  "API Development": { intent: "service_api" },
  "DevOps & Deploy": { intent: "service_devops" },
  "Maintenance & Support": { intent: "service_maintenance" },
  "Dashboards": { intent: "service_dashboard" },
  "Automation": { intent: "service_automation" },
  "Web3 / Blockchain": { intent: "service_web3" },
  // Business routes
  "Payment Methods": { intent: "payment_methods" },
  "Free Consultation": { intent: "free_consultation" },
  "Industries We Serve": { intent: "industries" },
  // Cloud FAQ routes
  "Cloud Data & Privacy": { intent: "cloud_faq_data" },
  "Cloud Regions": { intent: "cloud_faq_regions" },
};

// ── Fallback responses (when confidence is low) ─────────────────

export const FALLBACK_RESPONSES = [
  {
    texts: ["I couldn’t map that to a page or safe action. Tell me the result you want — for example, **check Cloud usage**, **change my plan**, **submit a project brief**, or **message the team**."],
    quickReplies: ["Check my usage", "Manage my subscription", "Submit a project brief", "Message the team"],
  },
  {
    texts: ["I still don’t have enough context to act. Name the destination or task directly and I’ll route it without guessing."],
    quickReplies: ["Compare Cloud plans", "Cloud Rent", "Message the team"],
  },
  {
    texts: ["For account-specific or unusual requests, I can take you to the Cloud dashboard or send a message to the Dev Software team."],
    quickReplies: ["Manage my subscription", "Message the team"],
  },
];

// Human handoff threshold
export const HUMAN_HANDOFF_THRESHOLD = 2;
