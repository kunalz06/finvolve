import Link from "next/link";
import {
  ArrowDown, ArrowRight, ArrowUpRight, BrainCircuit, Cloud, Code, Database, Globe, Palette, Shield, Smartphone, Sparkles, Workflow,
} from "lucide-react";
import Button from "@/components/ui/Button";
import styles from "./page.module.css";
import ServicesMotion from "./ServicesMotion";
import { HeroArtwork, ServiceArtwork } from "./ServiceArtwork";

export const metadata = {
  title: "Machine Learning, Automation & LLM Development | Dev Software",
  description: "Build custom machine learning models, workflow automation, and large language model applications with Dev Software.",
};

const primaryServices = [
  {
    id: "machine-learning",
    icon: BrainCircuit,
    title: "Machine learning",
    description: "Turn historical data, images, and documents into predictions your team can use. We build the model and the pipeline that keeps it working after launch.",
    projects: [
      "Demand forecasting, classification, and anomaly detection",
      "Computer vision and document classification",
      "Model evaluation, deployment, and monitoring",
    ],
    cta: "Discuss a machine learning project",
  },
  {
    id: "automation",
    icon: Workflow,
    title: "Workflow automation",
    description: "Connect the systems you already use and automate the steps your team repeats. Keep people in control of approvals and exceptions.",
    projects: [
      "API, webhook, and back-office integrations",
      "Document intake, approvals, and reporting",
      "Retries, exception handling, and audit trails",
    ],
    cta: "Discuss an automation project",
  },
  {
    id: "llm-development",
    icon: Sparkles,
    title: "Custom LLM development",
    description: "Build language model solutions around your data and workflows. We can adapt an open-weight model, connect it to your knowledge base, or integrate a hosted model into your product.",
    projects: [
      "Fine-tuning open-weight language models",
      "Knowledge assistants with retrieval and citations",
      "Evaluation, guardrails, and private model serving",
    ],
    cta: "Discuss an LLM project",
  },
];

const otherServices = [
  { id: "web-app", icon: Globe, title: "Web app development", description: "Customer portals, commerce sites, and real-time products." },
  { id: "mobile-app", icon: Smartphone, title: "Mobile app development", description: "Native and cross-platform apps for iOS and Android." },
  { id: "saas", icon: Cloud, title: "Custom SaaS development", description: "Multi-tenant platforms with subscriptions and access controls." },
  { id: "custom-software", icon: Code, title: "Custom software", description: "Internal tools, dashboards, and legacy system modernization." },
  { id: "database", icon: Database, title: "Databases and backend", description: "Data pipelines, APIs, and the systems that connect them." },
  { id: "security", icon: Shield, title: "Security and compliance support", description: "Application reviews, access controls, and security hardening." },
  { id: "design", icon: Palette, title: "UI and UX design", description: "Product research, prototypes, and design systems." },
];

const chapters = [
  { label: "01 / Signal", example: "Example: turn order history into a demand forecast." },
  { label: "02 / Flow", example: "Example: route documents to a reviewer and log the decision." },
  { label: "03 / Context", example: "Example: answer policy questions with a source your team can check." },
];

const process = [
  { title: "Scope", description: "Map the workflow, available data, and a baseline for quality or time saved." },
  { title: "Validate", description: "Test on representative inputs and review errors with the people who will use the system." },
  { title: "Deploy", description: "Integrate with your existing tools, monitor performance, and document the handover." },
];

export default function ServicesPage() {
  return (
    <ServicesMotion className={styles.page}>
      <section className={styles.hero} data-service-hero data-service-reveal aria-labelledby="services-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Dev Software / Services</p>
          <h1 id="services-title">Build AI that <span className="brand-gradient-text">does real work.</span></h1>
          <p className={styles.lead}>
            Custom machine learning, workflow automation, and language models engineered around your data and the way your team works.
          </p>
          <div className={styles.actions}>
            <Button href="/dev/request" size="large">Start a project <ArrowRight aria-hidden="true" size={18} /></Button>
            <Button href="#ai" variant="secondary" size="large">Explore services <ArrowDown aria-hidden="true" size={18} /></Button>
          </div>
        </div>
        <HeroArtwork />
      </section>

      <nav className={styles.index} aria-label="Service chapters">
        {primaryServices.map(({ id, title }, index) => (
          <a href={`#${id}`} key={id}><span>0{index + 1}</span>{title}<ArrowUpRight size={15} aria-hidden="true" /></a>
        ))}
      </nav>

      <section className={styles.story} id="ai" data-service-story data-chapter="0" aria-labelledby="focus-title">
        <div className={styles.sectionIntro} data-service-reveal>
          <p className={styles.eyebrow}>01 / What we build</p>
          <h2 id="focus-title">From raw data to decisions.</h2>
          <p>Three capabilities you can use independently or connect into one system.</p>
        </div>
        <div className={styles.storyGrid}>
          <div className={styles.chapterStack}>
            {primaryServices.map(({ id, title, icon: Icon, description, projects, cta }, index) => (
              <article className={styles.chapter} id={id} key={id} data-service-chapter data-service-reveal>
                <div className={styles.chapterTop}>
                  <span className={styles.icon}><Icon size={23} aria-hidden="true" /></span>
                  <span>{chapters[index].label}</span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
                <ul>{projects.map((project) => <li key={project}>{project}</li>)}</ul>
                <p className={styles.example}>{chapters[index].example}</p>
                <div className={styles.inlineArt}><ServiceArtwork index={index} /></div>
                <Button href={`/dev/request?service=${id}`} variant="outline" size="small">
                  {cta} <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </article>
            ))}
          </div>
          <div className={styles.stage} aria-hidden="true">
            <div className={styles.stageHead}><span>DEV SOFTWARE / SERVICE LAB</span><span><i /> SCROLL SYNC</span></div>
            <div className={styles.stageLayers}>
              {chapters.map(({ label }, index) => <ServiceArtwork key={label} index={index} />)}
            </div>
            <div className={styles.stageRail}><i /></div>
            <div className={styles.stageSteps}>{chapters.map(({ label }, index) => <span key={label} data-step={index}>{label}</span>)}</div>
          </div>
        </div>
      </section>

      <section className={styles.delivery} data-service-reveal aria-labelledby="delivery-title">
        <div className={styles.sectionIntro}>
          <p className={styles.eyebrow}>02 / How we deliver</p>
          <h2 id="delivery-title">From pilot to production.</h2>
          <p>Start with one use case and a measurable goal. Expand only once the pilot has been evaluated.</p>
        </div>
        <ol>{process.map(({ title, description }, index) => (
          <li key={title}><span>0{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>
        ))}</ol>
      </section>

      <section className={styles.engineering} data-service-reveal aria-labelledby="engineering-title">
        <div className={styles.sectionIntro}>
          <p className={styles.eyebrow}>03 / Engineering toolkit</p>
          <h2 id="engineering-title">Product engineering and design.</h2>
          <p>The design and engineering work that gets your product built, connected, and ready to use.</p>
        </div>
        <ul className={styles.serviceList}>
          {otherServices.map(({ id, title, icon: Icon, description }) => (
            <li id={id} key={id}>
              <Link href={`/dev/request?service=${id}`}>
                <span className={styles.icon}><Icon size={20} aria-hidden="true" /></span>
                <span><strong>{title}</strong><span>{description}</span></span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.contact} data-service-reveal aria-labelledby="contact-title">
        <div>
          <p className={styles.eyebrow}>04 / Let’s build</p>
          <h2 id="contact-title">What are you looking to build?</h2>
          <p>Tell us what you want to predict, automate, or build, and what tools or data you have today.</p>
          <div className={styles.actions}>
            <Button href="/dev/request" size="large">Start a project <ArrowRight aria-hidden="true" size={18} /></Button>
            <Button href="/dev/contact" variant="secondary" size="large">Contact us</Button>
          </div>
        </div>
      </section>
    </ServicesMotion>
  );
}
