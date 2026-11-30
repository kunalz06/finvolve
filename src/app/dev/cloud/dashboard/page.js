"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    CheckCircle,
    ChevronLeft,
    Cpu,
    Bot,
    Loader2,
    Search,
    Pause,
    Play,
    XCircle,
    RefreshCw,
    ArrowRight,
} from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { apiUrl } from "@/lib/api";
import { billingLabel, CLOUD_MODEL_GROUPS, getPlan, STARTER_BILLING_OPTIONS, VALID_TIERS } from "@/lib/server/subscription-plans";

const statusColors = {
    active: "text-emerald-600 bg-emerald-50/85 border-emerald-200",
    created: "text-amber-600 bg-amber-50/85 border-amber-200",
    paused: "text-amber-600 bg-amber-50/85 border-amber-200",
    cancelled: "text-red-600 bg-red-50/85 border-red-200",
    completed: "text-slate-600 bg-slate-50/85 border-slate-200",
    halted: "text-red-600 bg-red-50/85 border-red-200",
};

const statusLabels = {
    active: "Active",
    created: "Pending Activation",
    paused: "Paused",
    cancelled: "Cancelled",
    completed: "Completed",
    halted: "Halted",
};

export default function DashboardPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [subscription, setSubscription] = useState(null);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(null);
    const [actionMessage, setActionMessage] = useState(null);
    const [showTierModal, setShowTierModal] = useState(false);

    useEffect(() => {
        if (!subscription) return;

        const targetId = window.location.hash.slice(1);
        if (!["usage", "manage-subscription"].includes(targetId)) return;

        const target = document.getElementById(targetId);
        target?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }, [subscription]);

    const handleLookup = async (e) => {
        e.preventDefault();
        if (!email.trim()) return;

        setLoading(true);
        setError("");
        setSubscription(null);
        setActionMessage(null);

        try {
            const res = await fetch(
                apiUrl(`/dev/api/subscription/status?email=${encodeURIComponent(email.trim())}`),
            );
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Unable to fetch subscription.");

            if (!data.found) {
                setError("No subscription found for this email address.");
            } else {
                setSubscription(data);
            }
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const emailReceipt = async () => {
        if (!subscription || actionLoading) return;
        setActionLoading("receipt");
        setActionMessage(null);
        setError("");
        try {
            const response = await fetch(apiUrl("/dev/api/subscription/email-receipt"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), subscriptionId: subscription.subscriptionId }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Unable to request a receipt.");
            setActionMessage({ type: "success", text: "If a receipt is available, a new link will be emailed to your billing address." });
        } catch (err) {
            setError(err.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleAction = async (action) => {
        if (!subscription || actionLoading) return;
        setActionLoading(action);
        setActionMessage(null);
        setError("");

        try {
            const res = await fetch(apiUrl("/dev/api/subscription/status"), {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), action }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `Failed to ${action}.`);

            setActionMessage({ type: "success", text: `Subscription ${action === "cancel" ? "cancelled" : action === "pause" ? "paused" : "resumed"} successfully.` });
            // Refresh
            handleLookup(new Event("submit"));
        } catch (err) {
            setError(err.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleChangeTier = async (plan) => {
        if (!subscription || actionLoading) return;
        setActionLoading(plan.key);
        setActionMessage(null);
        setError("");

        try {
            const res = await fetch(apiUrl("/dev/api/subscription/change-tier"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email.trim(),
                    currentSubscriptionId: subscription.subscriptionId,
                    newTier: plan.id,
                    newBilling: plan.billing,
                    quotedAmount: plan.monthlyAmountINR,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to change tier.");

            setActionMessage({ type: "success", text: data.message });
            setShowTierModal(false);
            handleLookup(new Event("submit"));
        } catch (err) {
            setError(err.message);
        } finally {
            setActionLoading(null);
        }
    };

    const planConfig = subscription ? getPlan(subscription.tier, subscription.billing) : null;
    const isActive = subscription?.status === "active";
    const isPaused = subscription?.status === "paused";
    const annual = subscription?.billing === "annual";
    const otherPlans = VALID_TIERS.filter((tier) => tier !== subscription?.tier).flatMap((tier) =>
        tier === "base" ? STARTER_BILLING_OPTIONS.map(({ id }) => getPlan(tier, id)) : [getPlan(tier)]);

    return (
        <div className="min-h-screen px-6 py-12">
            <div className="container">
                <Link href="/dev/cloud" className="mb-8 inline-flex items-center text-sm font-medium text-slate-500 transition-colors hover:text-primary">
                    <ChevronLeft size={16} className="mr-1" />
                    Back to Cloud Plans
                </Link>

                <div className="mx-auto max-w-5xl">
                    <div className="mb-12 text-center">
                        <div className="glass-chip-strong mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2">
                            <Cpu size={16} className="text-primary" />
                            <span className="text-sm font-medium text-primary">DASHBOARD</span>
                        </div>
                        <h1 className="mb-2 text-3xl font-bold text-slate-950 md:text-4xl">Subscription Dashboard</h1>
                        <p className="text-lg text-slate-600">Look up your subscription and manage it.</p>
                    </div>

                    {/* Lookup Form */}
                    <Card hover={false} className="glass-surface-strong mb-8">
                        <form onSubmit={handleLookup} className="flex flex-col gap-4 sm:flex-row sm:items-end">
                            <div className="flex-1">
                                <label htmlFor="dash-email" className="mb-2 block text-sm font-medium text-slate-700">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    id="dash-email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    placeholder="Enter the email used during subscription"
                                    className="w-full rounded-[22px] px-4 py-3 text-slate-900"
                                />
                            </div>
                            <Button type="submit" variant="primary" size="large" disabled={loading}>
                                {loading ? (
                                    <><Loader2 size={18} className="animate-spin" /> Looking up...</>
                                ) : (
                                    <><Search size={16} /> Look Up</>
                                )}
                            </Button>
                        </form>
                    </Card>

                    {error && (
                        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/85 p-4 text-amber-700">
                            <AlertCircle size={20} />
                            <span>{error}</span>
                        </div>
                    )}

                    {actionMessage && (
                        <div className={`mb-8 flex items-center gap-3 rounded-2xl border p-4 ${
                            actionMessage.type === "success"
                                ? "border-emerald-200 bg-emerald-50/85 text-emerald-700"
                                : "border-red-200 bg-red-50/85 text-red-700"
                        }`}>
                            <CheckCircle size={20} />
                            <span>{actionMessage.text}</span>
                        </div>
                    )}

                    {/* Subscription Details */}
                    {subscription && planConfig && (
                        <div className="space-y-8">
                            {/* Status Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-950">
                                        {planConfig.name} Plan
                                    </h2>
                                    <p className="text-sm text-slate-500">ID: {subscription.subscriptionId}</p>
                                </div>
                                <span
                                    className={"inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold " + (statusColors[subscription.status] || "text-slate-600 bg-slate-50/85 border-slate-200")}
                                >
                                    {subscription.status === "active" && <CheckCircle size={16} />}
                                    {statusLabels[subscription.status] || subscription.status}
                                </span>
                            </div>

                            {/* Pending tier change notice */}
                            {subscription.razorpaySubscriptionId && (
                                <div className="rounded-2xl border border-blue-200 bg-blue-50/85 p-4 text-blue-700 text-sm">
                                    Any plan changes will take effect at the start of your next billing cycle.
                                </div>
                            )}

                            <div className="grid gap-8 md:grid-cols-2">
                                {/* Billing Info */}
                                <Card hover={false} className="glass-surface-strong">
                                    <h3 className="mb-6 text-lg font-bold text-slate-950">Billing Details</h3>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-slate-600">{annual ? "Prepaid annual fee" : "Recurring fee"}</span>
                                            <span className="font-bold text-slate-950">
                                                INR {subscription.monthlyAmount?.toLocaleString("en-IN")} / {billingLabel(subscription.tier, subscription.billing)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-slate-600">Setup Fee</span>
                                            <span className="font-bold text-slate-950">
                                                INR {subscription.setupFee?.toLocaleString("en-IN")}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-slate-600">Cycles Completed</span>
                                            <span className="font-bold text-slate-950">
                                                {subscription.cycleCount || 0} / {annual ? 1 : 12}
                                            </span>
                                        </div>
                                        {subscription.currentPeriodStart && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-slate-600">Current Period</span>
                                                <span className="text-right text-sm font-medium text-slate-950">
                                                    {new Date(subscription.currentPeriodStart).toLocaleDateString("en-IN", {
                                                        day: "numeric", month: "short", year: "numeric",
                                                    })}
                                                    {subscription.currentPeriodEnd && (
                                                        <span className="text-slate-500">
                                                            {" "}— {" "}
                                                            {new Date(subscription.currentPeriodEnd).toLocaleDateString("en-IN", {
                                                                day: "numeric", month: "short", year: "numeric",
                                                            })}
                                                        </span>
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                        {subscription.canEmailReceipt && (
                                            <div className="space-y-2 border-t border-[var(--border-soft)] pt-4">
                                                <p className="text-sm text-[var(--muted)]">Get a private download link for your latest payment.</p>
                                                <Button variant="secondary" size="small" disabled={Boolean(actionLoading)} onClick={emailReceipt}>
                                                    {actionLoading === "receipt" ? "Requesting receipt…" : "Email latest receipt"}
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </Card>

                                {/* Compute Usage */}
                                <Card id="usage" hover={false} className="scroll-mt-24 glass-surface-strong">
                                    <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-slate-950">
                                        <Cpu size={20} className="text-primary" /> Compute Usage
                                    </h3>
                                    {annual && subscription.usagePeriodEnd && <p className="mb-4 text-sm text-[var(--muted)]">
                                        Monthly allowances refresh on {new Date(subscription.usagePeriodEnd).toLocaleDateString("en-IN")}
                                    </p>}
                                    {subscription.computeUsage ? (
                                        <div className="space-y-4">
                                            <UsageBar
                                                label="Total Compute"
                                                used={subscription.computeUsage.usedThisPeriod || 0}
                                                total={subscription.computeUsage.totalAllowed || planConfig.computeHours.total}
                                                unit="hrs"
                                            />
                                            {planConfig.computeHours.restricted && (
                                                <>
                                                    <UsageBar
                                                        label={subscription.billing === "monthly" ? "First 15 days" : "First half"}
                                                        used={subscription.computeUsage.firstHalfUsed || 0}
                                                        total={planConfig.computeHours.perHalf}
                                                        unit="hrs"
                                                    />
                                                    <UsageBar
                                                        label={subscription.billing === "monthly" ? "Remainder of cycle" : "Second half"}
                                                        used={subscription.computeUsage.secondHalfUsed || 0}
                                                        total={planConfig.computeHours.perHalf}
                                                        unit="hrs"
                                                    />
                                                </>
                                            )}
                                            {planConfig.computeHours.dedicatedGPU && (
                                                <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--primary-soft)] p-3">
                                                    <CheckCircle size={16} className="text-primary" />
                                                    <span className="text-xs font-medium text-slate-700">Dedicated GPU Access Enabled</span>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-slate-500">Usage data will appear after activation.</p>
                                    )}
                                </Card>

                                {/* API Usage */}
                                <Card hover={false} className="glass-surface-strong md:col-span-2">
                                    <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-slate-950">
                                        <Bot size={20} className="text-primary" /> AI Model API Access
                                    </h3>
                                    {subscription.apiUsage ? (
                                        <div className="grid gap-6 md:grid-cols-3">
                                            {CLOUD_MODEL_GROUPS.map(({ key, name }) => (
                                                <ApiUsageCard key={key} name={name} used={subscription.apiUsage[key]?.used ?? 0}
                                                    allowed={subscription.apiUsage[key]?.allowed ?? planConfig.apiHours[key]} />
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-slate-500">API usage data will appear after activation.</p>
                                    )}
                                </Card>
                            </div>

                            {/* Actions */}
                            <Card id="manage-subscription" hover={false} className="scroll-mt-24 glass-surface-strong">
                                <h3 className="mb-6 text-lg font-bold text-slate-950">Manage Subscription</h3>
                                {annual && <p className="mb-4 text-sm text-[var(--muted)]">This is a prepaid annual term. You can buy another term after the current one ends.</p>}
                                <div className="flex flex-wrap gap-3">
                                    {annual && !isActive && <Button href={`/dev/cloud/checkout?tier=${subscription.tier}&billing=annual`}>Renew annual plan</Button>}
                                    {(isActive || isPaused) && !annual && (
                                        <Button
                                            onClick={() => setShowTierModal(true)}
                                            variant="secondary"
                                            disabled={!!actionLoading}
                                        >
                                            <RefreshCw size={16} /> Change Plan
                                        </Button>
                                    )}
                                    {isActive && !annual && (
                                        <Button
                                            onClick={() => handleAction("pause")}
                                            variant="secondary"
                                            disabled={!!actionLoading}
                                        >
                                            {actionLoading === "pause" ? <Loader2 size={16} className="animate-spin" /> : <Pause size={16} />}
                                            Pause
                                        </Button>
                                    )}
                                    {isPaused && !annual && (
                                        <Button
                                            onClick={() => handleAction("resume")}
                                            variant="primary"
                                            disabled={!!actionLoading}
                                        >
                                            {actionLoading === "resume" ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                                            Resume
                                        </Button>
                                    )}
                                    {(isActive || isPaused) && !annual && (
                                        <Button
                                            onClick={() => handleAction("cancel")}
                                            variant="outline"
                                            className="text-red-600 border-red-300 hover:bg-red-50"
                                            disabled={!!actionLoading}
                                        >
                                            {actionLoading === "cancel" ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                                            Cancel
                                        </Button>
                                    )}
                                    <Button href="/dev/contact" variant="secondary">
                                        Contact Support
                                    </Button>
                                </div>
                            </Card>

                            {/* Tier Change Modal */}
                            {showTierModal && (
                                <div className="glass-overlay fixed inset-0 z-50 flex items-center justify-center px-4 py-8" onClick={() => setShowTierModal(false)}>
                                    <div className="glass-surface-strong w-full max-w-lg overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-between border-b border-white/45 px-6 py-5">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Switch Plan</p>
                                                <h2 className="mt-2 text-2xl font-bold text-slate-950">Change to a different plan</h2>
                                            </div>
                                            <Button variant="glass" size="icon" onClick={() => setShowTierModal(false)}>
                                                <span className="text-lg leading-none">×</span>
                                            </Button>
                                        </div>
                                        <div className="space-y-4 p-6">
                                            <div className="rounded-xl bg-blue-50/85 border border-blue-200 p-4 text-sm text-blue-700">
                                                Your new plan will start at the beginning of the next billing cycle. Current benefits continue until then.
                                            </div>
                                            {otherPlans.map((tp) => {
                                                const isLoading = actionLoading === tp.key;
                                                return (
                                                    <div key={tp.key} className="flex items-center justify-between rounded-xl border border-[var(--border)] p-4">
                                                        <div>
                                                            <p className="font-bold text-slate-950">{tp.name}</p>
                                                            <p className="text-sm text-slate-500">INR {tp.monthlyAmountINR.toLocaleString("en-IN")} / {tp.billingLabel} · {tp.computeHours.total} hrs compute</p>
                                                        </div>
                                                        <Button
                                                            onClick={() => handleChangeTier(tp)}
                                                            variant="secondary"
                                                            disabled={Boolean(actionLoading)}
                                                            className="shrink-0"
                                                        >
                                                            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <><ArrowRight size={16} /> Switch</>}
                                                        </Button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function UsageBar({ label, used, total, unit }) {
    const pct = total > 0 ? Math.min((used / total) * 100, 100) : 0;
    const barColor = pct > 90 ? "bg-[var(--danger-fill)]" : pct > 70 ? "bg-[var(--warning-fill)]" : "bg-[var(--primary)]";

    return (
        <div>
            <div className="mb-1 flex items-center justify-between text-sm">
                <span className="text-slate-600">{label}</span>
                <span className="font-bold text-slate-950">
                    {used} / {total} {unit}
                </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

function ApiUsageCard({ name, used, allowed }) {
    return (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
            <UsageBar label={name} used={used} total={allowed} unit="hrs" />
        </div>
    );
}
