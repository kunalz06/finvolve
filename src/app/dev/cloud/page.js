"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarDays,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Cpu,
  HelpCircle,
  IndianRupee,
  Layers,
  Loader2,
  Minus,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  Timer,
  Users,
  Zap,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import StarterBilling from "@/components/cloud/StarterBilling";
import { getPlan, STARTER_BILLING_OPTIONS } from "@/lib/server/subscription-plans";
import { RENTAL_CONFIG } from "@/lib/server/rental-plans";
import { apiUrl } from "@/lib/api";

const tierOrder = ["base", "medium", "highest"];

const tierIcons = {
  base: Cpu,
  medium: Bot,
  highest: Cloud,
};

const comparisonFeatures = [
  {
    name: "Compute Allocation",
    desc: "Dedicated CPU runtime per billing cycle",
    base: "300 hours per billing cycle (150 per half)",
    medium: "600 Hours (Unrestricted)",
    highest: "1,000 Hours (Dedicated)",
  },
  {
    name: "Compute Engine Architecture",
    desc: "Virtual instance runtime & container hosting",
    base: "Standard Cloud VM",
    medium: "High-Throughput Node",
    highest: "Bare-Metal / Dedicated Node",
  },
  {
    name: "OpenAI ChatGPT API",
    desc: "GPT-4o & GPT-4 Turbo inference access",
    base: false,
    medium: "250 Hours Quota",
    highest: "250 Hours Quota",
  },
  {
    name: "Google Gemini API",
    desc: "Gemini 2.0 & 1.5 Pro multimodal endpoints",
    base: false,
    medium: "450 Hours Quota",
    highest: "450 Hours Quota",
  },
  {
    name: "Anthropic Claude Models",
    desc: "Claude 3.5 Sonnet & Claude 3 Opus API access",
    base: false,
    medium: false,
    highest: "Full Enterprise Access",
  },
  {
    name: "Open-Source LLMs",
    desc: "Direct endpoints for Llama 3.3, Mistral, DeepSeek",
    base: true,
    medium: true,
    highest: true,
  },
  {
    name: "Dedicated GPU Acceleration",
    desc: "NVIDIA Tensor Core GPUs for training & inference",
    base: false,
    medium: false,
    highest: "Dedicated GPU Cluster",
  },
  {
    name: "MATLAB & Engineering Tools",
    desc: "Pre-installed simulation & computing toolsets",
    base: false,
    medium: false,
    highest: "Full Software Suite",
  },
  {
    name: "Real-Time Usage Dashboard",
    desc: "Live compute hours & API token burn metrics",
    base: "Basic Metrics",
    medium: "Advanced Telemetry",
    highest: "Enterprise Telemetry",
  },
  {
    name: "Support & SLA",
    desc: "Technical issue resolution & engineer assistance",
    base: "Standard Email Support",
    medium: "Priority Chat & Email",
    highest: "24/7 Priority SLA & Lead Engineer",
  },
];

const faqs = [
  {
    q: "How are compute hours allocated and tracked?",
    a: "Compute hours represent dedicated execution runtime for your workloads and scripts. Your usage resets at the start of each billing cycle automatically. Starter includes 300 hours per billing cycle (150 hours per half), whether you select 15-day or monthly billing. Pro and Enterprise include unrestricted pools that reset monthly.",
  },
  {
    q: "Can I pause or resume my subscription at any time?",
    a: "Yes! You have full self-service control from your personal Cloud Dashboard. Pausing freezes your runtime counter, stops future recurring charges, and preserves your configuration so you can resume whenever you are ready.",
  },
  {
    q: "How does AI Model API access work?",
    a: "Once your subscription is active, you receive API gateway keys and endpoints directly in your Cloud Dashboard. You can connect your apps to ChatGPT (GPT-4o), Google Gemini, Claude, and open-source models through our unified developer gateway without creating separate provider accounts.",
  },
  {
    q: "What does the one-time setup fee cover?",
    a: "The one-time setup fee covers dedicated compute namespace isolation, secure credential generation, VPC container configuration, and allocated rate-limit quotas on our API infrastructure.",
  },
  {
    q: "How do plan upgrades and downgrades work?",
    a: "You can transition between tiers anytime from your dashboard. Upgrades or plan switches are scheduled for your upcoming renewal date so your current plan benefits continue without disruption. The renewal date follows your current billing period.",
  },
];

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CloudPage() {
  const [starterBilling, setStarterBilling] = useState(STARTER_BILLING_OPTIONS[0].id);
  const [openFaq, setOpenFaq] = useState(null);
  const [showComparison, setShowComparison] = useState(true);
  const [rentalForm, setRentalForm] = useState({ name: "", email: "", phone: "", days: 7 });
  const [rentalTermsAccepted, setRentalTermsAccepted] = useState(false);
  const [rentalLoading, setRentalLoading] = useState(false);
  const [rentalResult, setRentalResult] = useState(null);
  const [rentalError, setRentalError] = useState("");
  const [rentalUserDetails, setRentalUserDetails] = useState({ name: "", email: "", phone: "" });

  const handleRentalSubmit = async (e) => {
    e.preventDefault();
    if (!rentalTermsAccepted) {
      setRentalError("Please accept the Terms & Conditions to proceed.");
      return;
    }
    setRentalLoading(true);
    setRentalResult(null);
    setRentalError("");
    try {
      const res = await fetch(apiUrl("/dev/api/rental/create"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rentalForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Rental creation failed.");
      setRentalResult(json);
      setRentalUserDetails({ name: rentalForm.name, email: rentalForm.email, phone: rentalForm.phone });
      setRentalForm({ name: "", email: "", phone: "", days: 7 });
    } catch (err) {
      setRentalError(err.message);
    } finally {
      setRentalLoading(false);
    }
  };

  const handleRentalPay = async () => {
    if (!rentalResult) return;
    setRentalError("");

    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setRentalError("Failed to load payment gateway. Please check your internet connection and try again.");
      return;
    }

    const options = {
      key: rentalResult.checkoutKey,
      amount: rentalResult.upfrontFee * 100,
      currency: rentalResult.currency,
      name: "DEV Infinity",
      description: "Cloud Rental — " + rentalResult.days + " Days",
      order_id: rentalResult.orderId,
      handler: async function (response) {
        try {
          const verifyRes = await fetch(apiUrl("/dev/api/rental/verify"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              rentalId: rentalResult.rentalId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyJson = await verifyRes.json();
          if (verifyRes.ok) {
            setRentalResult({ ...rentalResult, status: "active" });
          } else {
            setRentalError(verifyJson.error || "Payment verification failed.");
          }
        } catch (err) {
          setRentalError("Verification failed. Contact support with your rental ID: " + rentalResult.rentalId);
        }
      },
      prefill: { name: rentalUserDetails.name, email: rentalUserDetails.email, contact: rentalUserDetails.phone },
      theme: { color: "#2457ff" },
    };
    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", function (response) {
      setRentalError(response?.error?.description || "Payment failed. Please try again.");
    });
    rzp.open();
  };

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-8 md:py-12">
      <div className="container space-y-8 sm:space-y-10 md:space-y-12 lg:space-y-16">
        <section className="gradient-section glass-surface-strong grid items-center gap-8 rounded-[28px] px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[1.35fr_1fr] lg:gap-12 lg:px-12" aria-labelledby="cloud-title">
          <div className="space-y-5">
            <p className="font-code-brand text-sm font-bold uppercase tracking-widest text-primary">DEV Infinity Cloud</p>
            <h1 id="cloud-title" className="text-4xl font-black leading-[1.04] tracking-[-0.045em] text-[var(--heading)] sm:text-5xl lg:text-6xl">
              Cloud compute and <span className="brand-gradient-text">AI model APIs</span>
            </h1>
            <p className="max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg">
              Run automation and model workloads with a subscription, or rent compute by the hour for short jobs.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button href="#plans" size="large">Compare subscriptions <ArrowRight size={18} aria-hidden="true" /></Button>
              <Button href="/dev/cloud/dashboard" variant="secondary" size="large">Cloud Dashboard</Button>
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] p-5 sm:p-7">
            <div className="mb-4 flex items-center gap-3">
              <span className="glass-icon-plate flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"><Cpu size={20} className="text-primary" aria-hidden="true" /></span>
              <h2 className="text-xl font-black text-[var(--heading)]">Starter subscriptions</h2>
            </div>
            <dl className="divide-y divide-[var(--border-soft)]">
              {STARTER_BILLING_OPTIONS.map(({ id, label, amountINR }) => (
                <div key={id} className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-sm text-[var(--muted)]">Every {label}</dt>
                  <dd className="text-xl font-black text-[var(--heading)]">₹{amountINR.toLocaleString("en-IN")}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-[var(--border-soft)] pt-4">
              <Link href="#rent-services" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">Rent compute at ₹10 per hour <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>

        <section id="plans" className="scroll-mt-24 space-y-6" aria-labelledby="plans-title">
          <div className="space-y-2">
            <h2 id="plans-title" className="text-3xl font-black tracking-tight text-[var(--heading)] sm:text-4xl">Cloud subscriptions</h2>
            <p className="text-[var(--muted)]">Choose your compute and model access. The first charge includes a one-time setup fee.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {tierOrder.map((tierKey) => {
              const starter = tierKey === "base";
              const plan = getPlan(tierKey, starter ? starterBilling : undefined);
              const Icon = tierIcons[tierKey];
              return (
                <Card key={tierKey} hover={false} className="glass-surface-strong flex min-w-0 flex-col gap-5">
                  <div className="flex items-center gap-3">
                    <span className="glass-icon-plate flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                      <Icon size={22} className="text-primary" aria-hidden="true" />
                    </span>
                    <h3 id={starter ? "starter" : undefined} className="scroll-mt-24 text-2xl font-black tracking-tight text-[var(--heading)]">{plan.name}</h3>
                  </div>
                  {starter && <StarterBilling billing={starterBilling} onChange={setStarterBilling} />}
                  <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-muted)] p-4" aria-live={starter ? "polite" : undefined}>
                    <p><strong className="text-3xl font-black text-[var(--heading)]">₹{plan.monthlyAmountINR.toLocaleString("en-IN")}</strong><span className="ml-1 text-sm text-[var(--muted)]"> / {plan.billingLabel}</span></p>
                    <p className="mt-1 text-sm text-[var(--muted)]">₹{plan.setupFeeINR.toLocaleString("en-IN")} one-time setup</p>
                  </div>
                  <ul className="flex-1 space-y-2.5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm text-[var(--foreground)]">
                        <CheckCircle size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button href={`/dev/cloud/checkout?tier=${tierKey}&billing=${plan.billing}`} variant={starter ? "primary" : "secondary"} className="w-full justify-between">
                    Choose {plan.name} <ArrowRight size={17} aria-hidden="true" />
                  </Button>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Feature Comparison Matrix */}
        <section className="glass-surface-strong rounded-[28px] p-5 sm:p-8 md:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[var(--border-soft)] pb-6">
            <div>
              <div className="glass-chip-strong mb-2 inline-flex items-center gap-2 rounded-xl px-3.5 py-1 text-xs font-black uppercase text-primary">
                <Layers size={14} />
                <span>Detailed Comparison</span>
              </div>
              <h3 className="text-2xl font-black text-[var(--heading)] md:text-3xl">
                Compare Plan Specifications
              </h3>
            </div>
            <Button
              onClick={() => setShowComparison(!showComparison)}
              aria-expanded={showComparison}
              aria-controls="comparison-table"
              variant="secondary"
              size="small"
              className="text-xs font-black uppercase"
            >
              <span>{showComparison ? "Collapse Table" : "Expand Table"}</span>
              {showComparison ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </Button>
          </div>

          {showComparison && (
            <div id="comparison-table" className="w-full">
              {/* Desktop Table View */}
              <div className="hidden md:block relative overflow-x-auto -mx-4 px-4 sm:px-0">
                <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[var(--surface-strong)] to-transparent pointer-events-none z-10 sm:hidden" aria-hidden="true" />
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-[var(--border)]">
                      <th className="py-4 pr-6 text-sm font-black uppercase tracking-wider text-[var(--muted)] w-2/5">
                        Feature / Resource
                      </th>
                      <th className="py-4 px-4 text-sm font-black text-[var(--heading)] text-center w-1/5">
                        Starter
                      </th>
                      <th className="py-4 px-4 text-sm font-black text-[var(--accent)] text-center w-1/5 bg-[var(--surface-muted)] rounded-t-lg">
                        Pro
                      </th>
                      <th className="py-4 px-4 text-sm font-black text-[var(--heading)] text-center w-1/5">
                        Enterprise
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-soft)]">
                    {comparisonFeatures.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[var(--surface-muted)] transition-colors">
                        <td className="py-4 pr-6">
                          <p className="font-black text-[var(--heading)] text-sm">{item.name}</p>
                          <p className="text-xs text-[var(--muted)] font-medium">{item.desc}</p>
                        </td>
                        <td className="py-4 px-4 text-center text-sm font-bold text-[var(--foreground)]">
                          {typeof item.base === "boolean" ? (
                            item.base ? (
                              <span role="img" aria-label="Included"><CheckCircle size={20} className="mx-auto text-primary" /></span>
                            ) : (
                              <span role="img" aria-label="Not included"><Minus size={20} className="mx-auto text-slate-400" /></span>
                            )
                          ) : (
                            item.base
                          )}
                        </td>
                        <td className="py-4 px-4 text-center text-sm font-black text-[var(--heading)] bg-[var(--surface-muted)]">
                          {typeof item.medium === "boolean" ? (
                            item.medium ? (
                              <span role="img" aria-label="Included"><CheckCircle size={20} className="mx-auto text-[var(--accent)]" /></span>
                            ) : (
                              <span role="img" aria-label="Not included"><Minus size={20} className="mx-auto text-slate-400" /></span>
                            )
                          ) : (
                            item.medium
                          )}
                        </td>
                        <td className="py-4 px-4 text-center text-sm font-black text-[var(--heading)]">
                          {typeof item.highest === "boolean" ? (
                            item.highest ? (
                              <span role="img" aria-label="Included"><CheckCircle size={20} className="mx-auto text-emerald-600" /></span>
                            ) : (
                              <span role="img" aria-label="Not included"><Minus size={20} className="mx-auto text-slate-400" /></span>
                            )
                          ) : (
                            item.highest
                          )}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-[var(--border)] font-bold">
                      <td className="py-5 pr-6 text-sm text-[var(--heading)] font-black">Action</td>
                      <td className="py-5 px-4 text-center">
                        <Button href={`/dev/cloud/checkout?tier=base&billing=${starterBilling}`} variant="secondary" size="small" className="min-w-[140px]">
                          Select Starter
                        </Button>
                      </td>
                      <td className="py-5 px-4 text-center bg-[var(--surface-muted)] rounded-b-lg">
                        <Button href="/dev/cloud/checkout?tier=medium" variant="primary" size="small" className="min-w-[140px]">
                          Select Pro
                        </Button>
                      </td>
                      <td className="py-5 px-4 text-center">
                        <Button href="/dev/cloud/checkout?tier=highest" variant="secondary" size="small" className="min-w-[140px]">
                          Select Enterprise
                        </Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden space-y-6">
                {comparisonFeatures.map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-muted)] p-3 sm:p-5">
                    <div className="mb-4 pb-4 border-b-2 border-[var(--border)]">
                      <p className="font-black text-[var(--heading)] text-base">{item.name}</p>
                      <p className="text-sm text-[var(--muted)] font-medium mt-1">{item.desc}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-1 break-words sm:gap-3">
                      <div className="min-w-0 p-1 text-center sm:p-3">
                        <p className="text-xs font-black text-[var(--heading)] mb-2">Starter</p>
                        <div className="text-sm font-bold text-[var(--foreground)]">
                          {typeof item.base === "boolean" ? (
                            item.base ? (
                              <CheckCircle size={24} className="mx-auto text-primary" />
                            ) : (
                              <Minus size={24} className="mx-auto text-slate-400" />
                            )
                          ) : (
                            <span className="text-xs">{item.base}</span>
                          )}
                        </div>
                      </div>
                      <div className="min-w-0 p-1 text-center sm:p-3 bg-[var(--surface-muted)] rounded-xl">
                        <p className="text-xs font-black text-[var(--accent)] mb-2">Pro</p>
                        <div className="text-sm font-bold text-[var(--heading)]">
                          {typeof item.medium === "boolean" ? (
                            item.medium ? (
                              <CheckCircle size={24} className="mx-auto text-[var(--accent)]" />
                            ) : (
                              <Minus size={24} className="mx-auto text-slate-400" />
                            )
                          ) : (
                            <span className="text-xs">{item.medium}</span>
                          )}
                        </div>
                      </div>
                      <div className="min-w-0 p-1 text-center sm:p-3">
                        <p className="text-xs font-black text-[var(--heading)] mb-2">Enterprise</p>
                        <div className="text-sm font-bold text-[var(--heading)]">
                          {typeof item.highest === "boolean" ? (
                            item.highest ? (
                              <CheckCircle size={24} className="mx-auto text-emerald-600" />
                            ) : (
                              <Minus size={24} className="mx-auto text-slate-400" />
                            )
                          ) : (
                            <span className="text-xs">{item.highest}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="glass-surface-strong rounded-2xl p-5 border-2 border-[var(--border)] shadow-[var(--shadow-soft)] mt-6">
                  <p className="text-sm font-black text-[var(--heading)] mb-4">Select Your Plan</p>
                  <div className="grid grid-cols-3 gap-1 break-words sm:gap-3">
                    <Button href={`/dev/cloud/checkout?tier=base&billing=${starterBilling}`} variant="secondary" size="small" className="w-full !px-1 py-3 text-xs">
                      Starter
                    </Button>
                    <Button href="/dev/cloud/checkout?tier=medium" variant="primary" size="small" className="w-full !px-1 py-3 text-xs">
                      Pro
                    </Button>
                    <Button href="/dev/cloud/checkout?tier=highest" variant="secondary" size="small" className="w-full !px-1 py-3 text-xs">
                      Enterprise
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* AI Models & Ecosystem Showcase */}
        <section className="glass-surface-strong rounded-[28px] p-5 sm:p-8 md:p-10 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="font-code-brand text-xs font-black uppercase tracking-wider text-primary">
              Pre-Configured Integrations
            </span>
            <h3 className="text-2xl font-black text-[var(--heading)] md:text-3xl">
              Supported AI Models & Ecosystem
            </h3>
            <p className="text-sm text-[var(--foreground)] font-medium">
              Connect your application to top-tier LLMs and accelerators through our unified developer gateway.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 pt-4">
            {[
              { name: "OpenAI GPT", sub: "GPT-4o & o1", tag: "Pro & Enterprise" },
              { name: "Google Gemini", sub: "2.0 Flash & 1.5 Pro", tag: "Pro & Enterprise" },
              { name: "Anthropic Claude", sub: "3.5 Sonnet & Opus", tag: "Enterprise" },
              { name: "Meta Llama", sub: "Llama 3.3 70B", tag: "All Plans" },
              { name: "NVIDIA Tensor", sub: "GPU Acceleration", tag: "Enterprise" },
              { name: "MATLAB Suite", sub: "Math & Simulation", tag: "Enterprise" },
            ].map((model, i) => (
              <div
                key={i}
                className="glass-surface rounded-xl p-4 text-center space-y-1.5 hover:-translate-y-1 transition-all"
              >
                <p className="font-black text-sm text-[var(--heading)]">{model.name}</p>
                <p className="text-xs text-[var(--muted)] font-semibold">{model.sub}</p>
                <span className="inline-block rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--foreground)]">
                  {model.tag}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Rent Services Section */}
        <section id="rent-services" className="scroll-mt-24 glass-surface-strong rounded-[28px] p-5 sm:p-8 md:p-10 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="glass-chip-strong inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-black uppercase text-primary">
              <Server size={14} />
              <span>RENT SERVICES</span>
            </div>
            <h2 className="text-3xl font-black text-[var(--heading)] md:text-4xl">
              Rent Cloud Compute On-Demand
            </h2>
            <p className="text-sm text-[var(--foreground)] font-medium">
              No subscription needed. Pick a duration, pay a small upfront fee, and only pay for the compute hours you actually use.
            </p>
          </div>

          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto">
            <div className="glass-surface rounded-xl p-5 space-y-3 text-center">
              <div className="glass-icon-plate mx-auto flex h-12 w-12 items-center justify-center rounded-xl">
                <IndianRupee size={22} className="text-primary" />
              </div>
              <p className="font-code-brand text-xs font-black uppercase text-[var(--muted)]">Upfront Fee</p>
              <p className="text-2xl font-black text-[var(--heading)]">₹{RENTAL_CONFIG.upfrontFeeINR}</p>
              <p className="text-xs text-[var(--muted)] font-medium">One-time before usage</p>
            </div>
            <div className="glass-surface rounded-xl p-5 space-y-3 text-center">
              <div className="glass-icon-plate mx-auto flex h-12 w-12 items-center justify-center rounded-xl">
                <Timer size={22} className="text-primary" />
              </div>
              <p className="font-code-brand text-xs font-black uppercase text-[var(--muted)]">Usage Rate</p>
              <p className="text-2xl font-black text-[var(--heading)]">₹{RENTAL_CONFIG.hourlyRateINR}/hr</p>
              <p className="text-xs text-[var(--muted)] font-medium">Actual compute time · ₹{RENTAL_CONFIG.computeRateINR}/{RENTAL_CONFIG.computeHoursPerUnit}h reference</p>
            </div>
            <div className="glass-surface rounded-xl p-5 space-y-3 text-center">
              <div className="glass-icon-plate mx-auto flex h-12 w-12 items-center justify-center rounded-xl">
                <CalendarDays size={22} className="text-primary" />
              </div>
              <p className="font-code-brand text-xs font-black uppercase text-[var(--muted)]">Billing</p>
              <p className="text-2xl font-black text-[var(--heading)]">Post-Use</p>
              <p className="text-xs text-[var(--muted)] font-medium">Bill + payment link emailed</p>
            </div>
          </div>

          {/* Rental Form */}
          <div className="max-w-lg mx-auto glass-surface rounded-2xl p-6 md:p-8 space-y-5">
            {rentalResult && rentalResult.status === "active" ? (
              <div className="space-y-5 py-2">
                {/* Success Header */}
                <div className="text-center space-y-3">
                  <div className="glass-icon-plate relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-emerald-400 bg-emerald-50">
                    <CheckCircle size={30} className="text-emerald-600" />
                    <div className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 border-2 border-[var(--surface-strong)]">
                      <Sparkles size={12} className="text-white" />
                    </div>
                  </div>
                  <div>
                    <div className="glass-chip-strong inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>Live &amp; Provisioned</span>
                    </div>
                    <h4 className="text-2xl font-black text-[var(--heading)] mt-2">Rental Activated!</h4>
                    <p className="text-sm text-[var(--foreground)] font-medium mt-1">
                      Your {rentalResult.days}-day compute rental is now live and ready to use.
                    </p>
                  </div>
                </div>

                {/* Summary Card */}
                <div className="rounded-2xl border-2 border-[var(--border)] overflow-hidden">
                  <div className="px-4 py-3 bg-[var(--surface-muted)] border-b-2 border-[var(--border)]">
                    <p className="text-xs font-black uppercase tracking-wider text-[var(--muted)]">Rental Summary</p>
                  </div>
                  <div className="divide-y divide-[var(--border-soft)]">
                    <div className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-2.5 text-sm text-[var(--muted)] font-semibold">
                        <span className="font-code-brand text-xs">ID</span>
                      </div>
                      <span className="text-sm font-bold text-[var(--heading)] font-mono">{rentalResult.rentalId}</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-2.5 text-sm text-[var(--muted)] font-semibold">
                        <Clock size={14} /> Duration
                      </div>
                      <span className="text-sm font-bold text-[var(--heading)]">{rentalResult.days} Days</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-2.5 text-sm text-[var(--muted)] font-semibold">
                        <IndianRupee size={14} /> Upfront Fee
                      </div>
                      <span className="text-sm font-bold text-emerald-600">₹{RENTAL_CONFIG.upfrontFeeINR} Paid</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-2.5 text-sm text-[var(--muted)] font-semibold">
                        <Timer size={14} /> Usage Rate
                      </div>
                      <span className="text-sm font-bold text-[var(--heading)]">₹{RENTAL_CONFIG.hourlyRateINR}/hr actual usage · ₹{RENTAL_CONFIG.computeRateINR}/{RENTAL_CONFIG.computeHoursPerUnit}h reference</span>
                    </div>
                  </div>
                </div>

                {/* Info Box */}
                <div className="rounded-xl border-2 border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3">
                  <p className="text-xs text-[var(--foreground)] font-medium leading-relaxed">
                    A confirmation email has been sent. After your rental period ends, your recorded compute time is billed at ₹10/hour. The ₹200/20-hour figure is a reference rate only; usage is never rounded up to a 20-hour block. Your email will contain a secure DEV Infinity payment portal link, and Razorpay SMS remains available as a secondary payment option.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-3 pt-1">
                  <Button
                    onClick={() => setRentalResult(null)}
                    variant="secondary"
                    size="large"
                    className="w-full justify-center gap-2"
                  >
                    <RefreshCw size={16} /> Rent Another
                  </Button>
                  <Button href="/dev/contact" variant="ghost" size="small" className="w-full justify-center">
                    <Shield size={14} /> Need Help? Contact Support
                  </Button>
                </div>
              </div>
            ) : rentalResult && !rentalResult.status ? (
              <div className="text-center space-y-4 py-4">
                <p className="text-sm text-[var(--foreground)] font-medium">Pay the upfront fee to activate your rental.</p>
                <Button onClick={handleRentalPay} variant="primary" size="large" className="w-full justify-center gap-2">
                  <IndianRupee size={18} /> Pay ₹{rentalResult.upfrontFee} Upfront Fee
                </Button>
                <p className="font-code-brand text-xs text-[var(--muted)]">Rental ID: {rentalResult.rentalId}</p>
              </div>
            ) : (
              <form onSubmit={handleRentalSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-[var(--muted)] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={rentalForm.name}
                    onChange={(e) => setRentalForm({ ...rentalForm, name: e.target.value })}
                    className="w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3 text-sm font-semibold text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    placeholder="Your full name"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-[var(--muted)] mb-1.5">Email</label>
                    <input
                      type="email"
                      required
                      value={rentalForm.email}
                      onChange={(e) => setRentalForm({ ...rentalForm, email: e.target.value })}
                      className="w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3 text-sm font-semibold text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                      placeholder="you@email.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-[var(--muted)] mb-1.5">Phone</label>
                    <input
                      type="tel"
                      required
                      value={rentalForm.phone}
                      onChange={(e) => setRentalForm({ ...rentalForm, phone: e.target.value })}
                      className="w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3 text-sm font-semibold text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-[var(--muted)] mb-2">Rental Duration</label>
                  <div className="grid grid-cols-5 gap-2">
                    {RENTAL_CONFIG.timeOptions.map((opt) => (
                      <Button
                        key={opt.days}
                        type="button"
                        aria-label={"Select " + opt.days + " day rental duration"}
                        aria-pressed={rentalForm.days === opt.days}
                        onClick={() => setRentalForm({ ...rentalForm, days: opt.days })}
                        variant={rentalForm.days === opt.days ? "primary" : "secondary"}
                        size="small"
                        className="text-xs font-black"
                      >
                        {opt.days}D
                      </Button>
                    ))}
                  </div>
                  {rentalForm.days === 7 && (
                    <p className="mt-1.5 text-[11px] font-bold text-[var(--accent)]">Most popular choice</p>
                  )}
                </div>

                {rentalError && (
                  <div className="rounded-xl border-2 border-red-400 bg-red-50 dark:bg-red-950/30 p-3 text-xs font-bold text-red-800 dark:text-red-300">
                    {rentalError}
                  </div>
                )}

                <label className="flex items-start gap-3 cursor-pointer rounded-xl border-2 border-[var(--border)] bg-[var(--surface-muted)] p-4 transition-colors hover:border-[var(--primary)]">
                  <input
                    type="checkbox"
                    checked={rentalTermsAccepted}
                    onChange={(e) => { setRentalTermsAccepted(e.target.checked); if (e.target.checked) setRentalError(""); }}
                    className="mt-0.5 h-4 w-4 flex-shrink-0 accent-[var(--primary)]"
                  />
                  <span className="text-sm leading-relaxed text-[var(--foreground)]">
                    I have read and agree to the <Link href="/dev/terms" target="_blank" className="font-bold text-primary underline underline-offset-2 hover:no-underline">Terms &amp; Conditions</Link>, including the Rent Services billing terms and acceptable use policy.
                  </span>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="large"
                  disabled={rentalLoading || !rentalTermsAccepted}
                  className="w-full justify-center gap-2"
                >
                  {rentalLoading ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
                  {rentalLoading ? "Creating Rental..." : "Rent for " + rentalForm.days + " Days — ₹" + RENTAL_CONFIG.upfrontFeeINR + " Upfront"}
                </Button>
                <p className="text-center text-[11px] font-semibold text-[var(--muted)]">
                  Secure Razorpay Checkout • Bill emailed after usage • No hidden charges
                </p>
              </form>
            )}
          </div>
        </section>

        {/* How It Works */}
        <section className="glass-surface-strong rounded-[28px] px-5 py-8 md:px-12 md:py-14 space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-code-brand text-xs font-black uppercase tracking-wider text-primary">
                Deployment Workflow
              </span>
              <h2 className="text-2xl font-black text-[var(--heading)] md:text-4xl">
                How to Get Started in 3 Steps
              </h2>
            </div>
          </div>

          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                step: "01",
                title: "Select Your Plan",
                desc: "Choose the tier that matches your compute runtimes and AI model requirements. View exact quotas upfront.",
              },
              {
                step: "02",
                title: "Activate via Razorpay",
                desc: "Complete one-time setup and authorize billing for your selected period through Razorpay.",
              },
              {
                step: "03",
                title: "Access Dashboard & APIs",
                desc: "Manage instances, view real-time telemetry, integrate API gateways, or pause/resume your subscription anytime.",
              },
            ].map((item) => (
              <div key={item.step} className="glass-surface rounded-xl p-6 space-y-3">
                <div className="glass-chip-strong inline-flex h-10 w-10 items-center justify-center rounded-xl font-code-brand text-sm font-black text-primary">
                  {item.step}
                </div>
                <h4 className="text-lg font-black text-[var(--heading)]">{item.title}</h4>
                <p className="text-sm leading-relaxed text-[var(--foreground)] font-medium">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Frequently Asked Questions Section */}
        <section id="cloud-faq" className="scroll-mt-24 glass-surface-strong rounded-[28px] p-4 sm:p-6 md:p-8 lg:p-10 space-y-6 sm:space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="glass-chip-strong inline-flex items-center gap-2 rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 text-xs font-black uppercase text-primary">
              <HelpCircle size={14} className="sm:hidden" />
              <HelpCircle size={15} className="hidden sm:block" />
              <span>Frequently Asked Questions</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-[var(--heading)] md:text-4xl">
              Got Questions About Cloud Services?
            </h3>
            <p className="text-sm sm:text-base text-[var(--foreground)] font-medium">
              Everything you need to know about compute hours, API keys, pause options, and billing cycles.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-3 sm:space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={index}
                  className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface-strong)] shadow-[var(--shadow-soft)] overflow-hidden transition-all duration-200"
                >
                  <Button
                    onClick={() => toggleFaq(index)}
                    aria-expanded={isOpen}
                    aria-controls={"faq-answer-" + index}
                    style={{ fontFamily: 'inherit' }}
                    variant="ghost"
                    className="w-full flex items-center justify-between p-3 sm:p-4 md:p-5 text-left gap-3 sm:gap-4 border-0 bg-transparent shadow-none hover:!bg-[var(--surface-muted)] !font-normal"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3.5">
                      <span className="flex-shrink-0 font-code-brand text-xs font-black px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg border-2 border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)]">
                        Q{index + 1}
                      </span>
                      <span className="text-sm sm:text-base md:text-lg font-black text-[var(--heading)] leading-snug">
                        {faq.q}
                      </span>
                    </div>
                    <div
                      className={`flex h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)] transition-all ${
                        isOpen
                          ? "bg-[var(--primary)] text-white shadow-[2px_2px_0_var(--border)]"
                          : "bg-[var(--surface-muted)] text-[var(--foreground)]"
                      }`}
                    >
                      <ChevronDown
                        size={16}
                        className={`sm:hidden transition-transform duration-200 ${isOpen ? "rotate-180 text-white" : ""}`}
                      />
                      <ChevronDown
                        size={18}
                        className={`hidden sm:block transition-transform duration-200 ${isOpen ? "rotate-180 text-white" : ""}`}
                      />
                    </div>
                  </Button>

                  <div
                    id={"faq-answer-" + index}
                    role="region"
                    className={
                      "grid transition-[grid-template-rows] duration-300 ease-in-out border-t-2 border-[var(--border-soft)] " +
                      (isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")
                    }
                  >
                    <div className="overflow-hidden bg-[var(--surface)]">
                      <div className="p-3 sm:p-4 md:p-5 text-[var(--foreground)] text-sm sm:text-base leading-relaxed font-semibold">
                        {faq.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dashboard & Inquiry CTA */}
        <section className="glass-surface-strong rounded-[28px] px-5 py-8 text-center md:px-12 md:py-14 space-y-6">
          <div className="glass-icon-plate mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
            <Terminal size={24} className="text-primary" />
          </div>
          <div className="max-w-xl mx-auto space-y-2">
            <h3 className="text-xl sm:text-2xl font-black text-[var(--heading)] md:text-3xl">
              Already Have an Active Subscription?
            </h3>
            <p className="text-sm md:text-base text-[var(--foreground)] font-medium">
              Lookup your account by email to inspect real-time compute usage, view active API credentials, change plans, or pause your service.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Button href="/dev/cloud/dashboard" variant="primary" size="large" className="touch-target">
              <Zap size={16} className="sm:hidden" /><Zap size={18} className="hidden sm:block" /> Go to Cloud Dashboard
            </Button>
            <Button href="/dev/contact" variant="secondary" size="large" className="touch-target">
              <Users size={16} className="sm:hidden" /><Users size={18} className="hidden sm:block" /> Contact Enterprise Sales
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
