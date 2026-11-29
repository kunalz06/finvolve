"use client";

import { AnimatedDiv } from "@/components/ui/Animated";
import { ArrowRight, BrainCircuit, Cloud, ExternalLink, GraduationCap, Rocket, Sparkles, Target, Users, Workflow, Zap } from "lucide-react";
import { FaFigma, FaNodeJs, FaReact, FaSwift } from "react-icons/fa";
import { SiFirebase, SiFlutter, SiKotlin, SiNextdotjs, SiPostgresql, SiSupabase, SiTailwindcss } from "react-icons/si";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

const serviceAreas = [
  { icon: BrainCircuit, title: "Machine learning", text: "Forecast demand, detect anomalies, and classify documents with models evaluated against your real data.", href: "/dev/services#machine-learning" },
  { icon: Workflow, title: "Workflow automation", text: "Connect the tools your team already uses and automate intake, approvals, and reporting.", href: "/dev/services#automation" },
  { icon: Sparkles, title: "Custom LLM development", text: "Build knowledge assistants, adapt open-weight models, and evaluate them for your workflows.", href: "/dev/services#llm-development" },
];

export default function About() {
  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 sm:py-12">
      <div className="container space-y-12 md:space-y-16">
        <section className="page-section">
          <div className="gradient-section glass-surface-strong relative grid items-center gap-8 overflow-hidden rounded-[28px] px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-2 lg:gap-12 lg:px-12 lg:py-12">
            <AnimatedDiv initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
              <div className="glass-chip-strong mb-6 inline-flex items-center gap-2 rounded-lg px-4 py-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">About Us</span>
              </div>
              <h1 className="mb-5 text-4xl font-black leading-[1.02] tracking-[-0.04em] text-[var(--heading)] md:text-5xl lg:text-6xl">
                We build <span className="glass-text-gradient">AI and automation</span> for real workflows.
              </h1>
              <p className="mb-8 max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg sm:leading-8">
                DEV Infinity builds machine learning systems, workflow automation, custom language models, and the web, mobile, and enterprise software that bring them into everyday use.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button href="/dev/contact" variant="primary" size="large">Get in Touch</Button>
                <Button href="/dev/services" variant="secondary" size="large">View Services</Button>
              </div>
            </AnimatedDiv>

            <AnimatedDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 }}>
              <div className="grid gap-4">
                <Card hover={false} className="glass-surface-strong space-y-3">
                  <Cloud className="text-primary" size={24} aria-hidden="true" />
                  <h2 className="text-xl font-black text-[var(--heading)]">DEV Infinity Cloud</h2>
                  <p className="text-sm leading-6 text-[var(--muted)]">Managed compute, hourly rentals, and model APIs for application and AI workloads.</p>
                  <Button href="/dev/cloud" size="small" variant="secondary">Explore Cloud <ArrowRight size={15} aria-hidden="true" /></Button>
                </Card>
                <Card hover={false} className="glass-surface-strong space-y-3">
                  <GraduationCap className="text-primary" size={24} aria-hidden="true" />
                  <h2 className="text-xl font-black text-[var(--heading)]">Professional technology training</h2>
                  <p className="text-sm leading-6 text-[var(--muted)]">A four-week program in machine learning, cybersecurity, and the software stack.</p>
                  <Button href="/dev/course" size="small" variant="secondary">View the course <ArrowRight size={15} aria-hidden="true" /></Button>
                </Card>
              </div>
            </AnimatedDiv>
          </div>
        </section>

        <section className="space-y-5" aria-labelledby="service-areas">
          <h2 id="service-areas" className="text-3xl font-black tracking-tight text-[var(--heading)]">What we build</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {serviceAreas.map(({ icon: Icon, title, text, href }) => (
              <Card key={title} hover={false} className="flex flex-col items-start gap-3">
                <span className="glass-icon-plate flex h-11 w-11 items-center justify-center rounded-xl">
                  <Icon className="text-primary" size={22} aria-hidden="true" />
                </span>
                <h3 className="text-xl font-black text-[var(--heading)]">{title}</h3>
                <p className="flex-1 leading-7 text-[var(--muted)]">{text}</p>
                <Button href={href} variant="secondary" size="small">Explore {title.toLowerCase()} <ArrowRight size={15} aria-hidden="true" /></Button>
              </Card>
            ))}
          </div>
        </section>

        <section className="grid items-center gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="glass-icon-plate flex h-12 w-12 items-center justify-center rounded-[18px]">
                <Target className="text-primary" size={24} />
              </div>
              <h2 className="text-3xl font-black text-[var(--heading)]">Our Mission</h2>
            </div>
            <p className="text-lg leading-8 text-[var(--muted)]">
              We help teams use their data and automate time-consuming work. We define a measurable goal, test against representative data, and plan for monitoring after deployment.
            </p>
            <p className="leading-7 text-[var(--muted)]">
              Our product engineering work also includes web and mobile apps, SaaS platforms, backend systems, and security hardening.
            </p>
          </div>

          <Card hover={false} className="glass-surface-strong">
            <div className="grid grid-cols-2 gap-6">
              <Stat number="50+" label="Projects Completed" />
              <Stat number="98%" label="Client Satisfaction" />
              <Stat number="24/7" label="Support Available" />
              <Stat number="Always" label="Scalability Mindset" />
            </div>
          </Card>
        </section>

        <section>
          <div className="mb-12 text-center">
            <div className="glass-chip-strong mb-6 inline-flex items-center gap-2 rounded-lg px-4 py-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Portfolio</span>
            </div>
            <h2 className="mb-4 text-3xl font-black text-[var(--heading)] md:text-4xl">Selected Work</h2>
            <p className="mx-auto max-w-2xl text-[var(--muted)]">A snapshot of the kinds of platforms, products, and systems we love building.</p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <PortfolioCard title="FinTech Dashboard" category="Web Application" desc="Real-time analytics and transaction monitoring platform processing 10k+ events per second with advanced visualization." tech={["Next.js", "WebSocket", "PostgreSQL"]} />
            <PortfolioCard title="HealthVote" category="Mobile App" desc="Telemedicine app connecting patients with specialists instantly, featuring video calls and prescription management." tech={["React Native", "Node.js", "MongoDB"]} />
            <PortfolioCard title="Nexus CRM" category="SaaS Platform" desc="AI-powered customer relationship tool predicting churn and sales opportunities with intelligent lead scoring." tech={["Vue.js", "Python", "TensorFlow"]} />
            <PortfolioCard title="EduLearn Platform" category="E-Learning" desc="Comprehensive learning platform with live classes, course creation tools, and progress tracking for 50k plus students." tech={["Next.js", "AWS", "Redis"]} />
            <PortfolioCard title="LogiTrack" category="Enterprise Software" desc="Supply chain solution with real-time GPS tracking, inventory management, and automated reporting." tech={["React", "GraphQL", "Kubernetes"]} />
            <PortfolioCard title="CryptoWallet" category="Web3 Application" desc="Secure multi-chain wallet with DeFi integration and hardened security flows." tech={["React", "Web3.js", "Solidity"]} />
          </div>
        </section>

        <section>
          <div className="mb-12 text-center">
            <div className="glass-chip-strong mb-6 inline-flex items-center gap-2 rounded-lg px-4 py-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Tech Stack</span>
            </div>
            <h2 className="mb-4 text-3xl font-black text-[var(--heading)] md:text-4xl">Technologies We Use</h2>
            <p className="mx-auto max-w-2xl text-[var(--muted)]">A modern stack chosen for maintainability, speed, and product momentum.</p>
          </div>

          <AnimatedDiv className="grid grid-cols-3 gap-4 md:grid-cols-4 lg:grid-cols-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            <TechLogo icon={FaReact} name="React" color="text-cyan-500" />
            <TechLogo icon={SiNextdotjs} name="Next.js" color="text-[var(--heading)]" />
            <TechLogo icon={SiTailwindcss} name="Tailwind" color="text-teal-500" />
            <TechLogo icon={FaNodeJs} name="Node.js" color="text-green-600" />
            <TechLogo icon={SiFirebase} name="Firebase" color="text-yellow-500" />
            <TechLogo icon={SiPostgresql} name="PostgreSQL" color="text-blue-600" />
            <TechLogo icon={SiSupabase} name="Supabase" color="text-emerald-500" />
            <TechLogo icon={SiKotlin} name="Kotlin" color="text-purple-600" />
            <TechLogo icon={SiFlutter} name="Flutter" color="text-cyan-600" />
            <TechLogo icon={FaSwift} name="Swift" color="text-orange-500" />
            <TechLogo icon={FaFigma} name="Figma" color="text-pink-500" />
            <TechLogo icon={SiFirebase} name="GCP" color="text-blue-500" />
          </AnimatedDiv>
        </section>

        <section>
          <div className="mb-12 text-center">
            <div className="glass-chip-strong mb-6 inline-flex items-center gap-2 rounded-lg px-4 py-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Values</span>
            </div>
            <h2 className="mb-4 text-3xl font-black text-[var(--heading)] md:text-4xl">What Drives Us</h2>
            <p className="mx-auto max-w-2xl text-[var(--muted)]">The principles shaping our pace, collaboration, and product decisions.</p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <ValueItem icon={Zap} title="Speed and Efficiency" desc="We build fast, and we build things that run fast. Optimization is part of the product, not an afterthought." />
            <ValueItem icon={Users} title="User Centric" desc="We design with the end-user in mind, ensuring intuitive experiences that solve real problems." />
            <ValueItem icon={Rocket} title="Innovation" desc="We keep exploring better tools and approaches so your business stays ahead of the curve." />
          </div>
        </section>

        <section className="gradient-section glass-surface-strong rounded-[28px] px-5 py-10 text-center sm:px-8 md:py-12">
          <h2 className="mb-4 text-2xl font-semibold text-[var(--heading)] md:text-3xl">Ready to build something ambitious?</h2>
          <p className="mx-auto mb-8 max-w-xl text-[var(--muted)]">Let&apos;s discuss your goals and shape the right product path together.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button href="/dev/request" variant="primary" size="large">Start a Project</Button>
            <Button href="/dev/contact" variant="secondary" size="large">Contact Us</Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ number, label }) {
  return (
    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-muted)] p-5 text-center">
      <div className="mb-1 text-3xl font-black text-[var(--heading)]">{number}</div>
      <div className="text-sm text-[var(--muted)]">{label}</div>
    </div>
  );
}

function ValueItem({ icon: Icon, title, desc }) {
  return (
    <Card className="text-center">
      <div className="glass-icon-plate mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-[20px]">
        <Icon className="text-primary" size={28} />
      </div>
      <h3 className="mb-3 text-xl font-semibold text-[var(--heading)]">{title}</h3>
      <p className="leading-7 text-[var(--muted)]">{desc}</p>
    </Card>
  );
}

function TechLogo({ icon: Icon, name, color }) {
  return (
    <div className="card-shell flex flex-col items-center gap-2 rounded-2xl p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow)]">
      <Icon className={`text-3xl ${color}`} />
      <span className="text-center text-xs font-medium text-[var(--muted)]">{name}</span>
    </div>
  );
}

function PortfolioCard({ title, category, desc, tech }) {
  return (
    <Card className="group cursor-pointer">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">{category}</span>
        <ExternalLink size={16} className="text-[var(--muted)] transition-colors group-hover:text-primary" />
      </div>
      <h3 className="mb-3 text-xl font-semibold text-[var(--heading)] transition-colors group-hover:text-primary">{title}</h3>
      <p className="mb-4 text-sm leading-7 text-[var(--muted)]">{desc}</p>
      <div className="flex flex-wrap gap-2">
        {tech.map((t) => (
          <span key={t} className="glass-chip rounded-md px-3 py-1 text-xs font-medium text-[var(--muted)]">
            {t}
          </span>
        ))}
      </div>
    </Card>
  );
}
