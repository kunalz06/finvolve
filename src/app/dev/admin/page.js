"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    updateDoc,
} from "firebase/firestore";
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut,
} from "firebase/auth";
import {
    AlertCircle,
    CheckCircle,
    ChevronDown,
    Clock,
    CreditCard,
    Eye,
    LayoutDashboard,
    Lock,
    LogOut,
    Mail,
    MessageSquare,
    Phone,
    Send,
    Sparkles,
    Trash2,
    Users,
    X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { auth, db, isConfigValid } from "@/lib/firebase";
import { apiUrl } from "@/lib/api";

const isAdmin = (claims) => claims?.role === "admin" || claims?.admin === true;

const formatDate = (timestamp) => {
    if (!timestamp) return "Not available";
    if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleString();
    if (timestamp instanceof Date) return timestamp.toLocaleString();
    return "Not available";
};

const formatCurrency = (value) => `INR ${Number(value || 0).toLocaleString()}`;

const formatValidationDetails = (details) => {
    if (!details) return "";

    const messages = Object.entries(details.fieldErrors)
        .flatMap(([field, errors]) =>
            (errors || []).map((message) => `${field}: ${message}`),
        )
        .filter(Boolean);

    const formMessages = details.formErrors || [];
    return [...messages, ...formMessages].join(" | ");
};

const projectFields = (item) => [
    { label: "Project type", value: item.projectType || "Not provided" },
    { label: "Name", value: item.name || "Not provided" },
    { label: "Email", value: item.email || "Not provided" },
    { label: "Phone", value: item.phone || "Not provided" },
    { label: "Timeline", value: item.timeline ? `${item.timeline} weeks` : "Not provided" },
    { label: "Budget", value: item.budget || "Not provided" },
    { label: "Status", value: item.status || "new" },
    { label: "Quick Start", value: item.quickStart ? "Yes" : "No" },
    { label: "Payment marker", value: item.paymentStatus || item.razorpayPaymentId || "Not provided" },
    { label: "Submitted", value: formatDate(item.createdAt) },
];

function EmptyState({ title, copy }) {
    return (
        <Card hover={false} className="md:col-span-2 lg:col-span-3 text-center">
            <div className="glass-icon-plate mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full">
                <Sparkles className="text-primary" size={22} />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{copy}</p>
        </Card>
    );
}

export default function AdminPage() {
    const [authState, setAuthState] = useState("checking");
    const [error, setError] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [activeTab, setActiveTab] = useState("projects");
    const [requests, setRequests] = useState([]);
    const [messages, setMessages] = useState([]);
    const [payments, setPayments] = useState([]);
    const [newsletterSubscribers, setNewsletterSubscribers] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);
    const [rentals, setRentals] = useState([]);
    const [chatSessions, setChatSessions] = useState([]);
    const [expandedChat, setExpandedChat] = useState(null);
    const [billHoursInput, setBillHoursInput] = useState("");
    const [billingRentalId, setBillingRentalId] = useState(null);
    const [subActionLoading, setSubActionLoading] = useState(null);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [deletingRequestId, setDeletingRequestId] = useState("");
    const [newPayment, setNewPayment] = useState({
        clientName: "",
        clientEmail: "",
        amount: "",
        notes: "",
        expiresInHours: "72",
    });
    const [creatingPayment, setCreatingPayment] = useState(false);
    const [generatedLink, setGeneratedLink] = useState(null);
    const [revenueSummary, setRevenueSummary] = useState(null);
    const [newsletterDraft, setNewsletterDraft] = useState({
        subject: "",
        body: "",
    });
    const [sendingNewsletter, setSendingNewsletter] = useState(false);
    const [newsletterResult, setNewsletterResult] = useState(null);
    const listenersRef = useRef({});

    const stopListeners = () => {
        Object.values(listenersRef.current).forEach((fn) => {
            if (typeof fn === "function") fn();
        });
        listenersRef.current = {};
    };

    useEffect(() => {
        if (!auth) {
            setAuthState("unauthorized");
            setError("Firebase Auth is not configured.");
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                stopListeners();
                setAuthState("signed_out");
                return;
            }

            try {
                const tokenResult = await user.getIdTokenResult(true);
                if (!isAdmin(tokenResult.claims)) {
                    await signOut(auth);
                    setAuthState("unauthorized");
                    setError("This account does not have admin role claims.");
                    return;
                }

                setAuthState("authenticated");
            } catch (claimError) {
                console.error("Admin auth check failed:", claimError);
                setAuthState("unauthorized");
                setError("Unable to verify admin role.");
            }
        });

        return () => {
            unsubscribe();
            stopListeners();
        };
    }, []);

    useEffect(() => {
        if (authState !== "authenticated" || !db) return;

        listenersRef.current.requests = onSnapshot(
            query(collection(db, "requests"), orderBy("createdAt", "desc")),
            (snap) => setRequests(snap.docs.map((row) => ({ id: row.id, ...row.data() }))),
        );
        listenersRef.current.messages = onSnapshot(
            query(collection(db, "contact_messages"), orderBy("createdAt", "desc")),
            (snap) => setMessages(snap.docs.map((row) => ({ id: row.id, ...row.data() }))),
        );
        listenersRef.current.payments = onSnapshot(
            query(collection(db, "payment_requests"), orderBy("createdAt", "desc")),
            (snap) => setPayments(snap.docs.map((row) => ({ id: row.id, ...row.data() }))),
        );
        listenersRef.current.newsletter = onSnapshot(
            query(collection(db, "newsletter_subscribers"), orderBy("createdAt", "desc")),
            (snap) => setNewsletterSubscribers(snap.docs.map((row) => ({ id: row.id, ...row.data() }))),
        );

        // Subscriptions — fetched via API (admin SDK, not client Firebase)
        const fetchSubscriptions = async () => {
            try {
                if (!auth?.currentUser) {
                    console.warn("Cannot fetch subscriptions: user not authenticated");
                    return;
                }
                const idToken = await auth.currentUser.getIdToken(true);
                const res = await fetch(apiUrl("/dev/api/admin/subscriptions"), {
                    headers: { Authorization: `Bearer ${idToken}` },
                });
                const json = await res.json();
                if (res.ok) setSubscriptions(json.subscriptions || []);
            } catch (e) {
                console.warn("Failed to fetch subscriptions:", e.message);
            }
        };
        fetchSubscriptions();

        const fetchRevenue = async () => {
            try {
                if (!auth?.currentUser) return;
                const idToken = await auth.currentUser.getIdToken();
                const res = await fetch(apiUrl("/dev/api/admin/revenue"), {
                    headers: { Authorization: `Bearer ${idToken}` },
                    cache: "no-store",
                });
                const json = await res.json();
                if (res.ok) setRevenueSummary(json);
            } catch (e) {
                console.warn("Failed to fetch total revenue:", e.message);
            }
        };
        fetchRevenue();
        const revenueTimer = window.setInterval(fetchRevenue, 60_000);
        listenersRef.current.revenue = () => window.clearInterval(revenueTimer);

        listenersRef.current.rentals = onSnapshot(
            query(collection(db, "rentals"), orderBy("createdAt", "desc")),
            (snap) => setRentals(snap.docs.map((row) => ({ id: row.id, ...row.data() }))),
        );
        listenersRef.current.chats = onSnapshot(
            query(collection(db, "chat_sessions"), orderBy("createdAt", "desc")),
            (snap) => setChatSessions(snap.docs.map((row) => ({ id: row.id, ...row.data() }))),
        );

        return stopListeners;
    }, [authState]);

    useEffect(() => {
        if (!selectedRequest) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setSelectedRequest(null);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedRequest]);

    const handleLogin = async (event) => {
        event.preventDefault();
        setError("");
        try {
            await signInWithEmailAndPassword(auth, email, password);
            setPassword("");
        } catch (loginError) {
            console.error("Login failed:", loginError);
            setError("Invalid admin credentials.");
        }
    };

    const handleLogout = async () => {
        try {
            stopListeners();
            await signOut(auth);
        } catch (logoutError) {
            setError("Unable to sign out.");
            console.error("Logout failed:", logoutError);
        }
    };

    const handleCreatePayment = async (event) => {
        event.preventDefault();
        setCreatingPayment(true);
        setGeneratedLink(null);
        setError("");

        try {
            if (!auth?.currentUser) {
                throw new Error("Your admin session has expired. Please sign in again.");
            }

            const payload = {
                clientName: newPayment.clientName.trim(),
                clientEmail: newPayment.clientEmail.trim(),
                amount: Number(newPayment.amount),
                notes: newPayment.notes.trim(),
                expiresInHours: Number(newPayment.expiresInHours),
            };

            if (!payload.clientName) {
                throw new Error("Client name is required.");
            }

            if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
                throw new Error("Enter a valid payment amount.");
            }

            if (!Number.isFinite(payload.expiresInHours) || payload.expiresInHours < 1) {
                throw new Error("Enter a valid expiry in hours.");
            }

            const idToken = await auth.currentUser.getIdToken(true);
            const response = await fetch(apiUrl("/dev/api/admin/payment-link"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify(payload),
            });
            const json = await response.json();
            if (!response.ok) {
                const detailMessage = formatValidationDetails(json.details);
                throw new Error(detailMessage || json.error || "Could not create payment link.");
            }
            setGeneratedLink(json);
            setNewPayment({
                clientName: "",
                clientEmail: "",
                amount: "",
                notes: "",
                expiresInHours: "72",
            });
        } catch (createError) {
            setError(createError.message || "Could not create payment link.");
        } finally {
            setCreatingPayment(false);
        }
    };

    const handleDeleteRequest = async (requestId) => {
        setDeletingRequestId(requestId);
        try {
            await deleteDoc(doc(db, "requests", requestId));
            if (selectedRequest?.id === requestId) {
                setSelectedRequest(null);
            }
        } catch (deleteError) {
            console.error("Delete failed:", deleteError);
            setError("Unable to delete this request.");
        } finally {
            setDeletingRequestId("");
        }
    };

    const handleSendNewsletter = async (event) => {
        event.preventDefault();
        setSendingNewsletter(true);
        setNewsletterResult(null);
        setError("");

        try {
            if (!auth?.currentUser) {
                throw new Error("Your admin session has expired. Please sign in again.");
            }

            const idToken = await auth.currentUser.getIdToken(true);
            const response = await fetch(apiUrl("/dev/api/admin/newsletter/send"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    subject: newsletterDraft.subject,
                    body: newsletterDraft.body,
                }),
            });
            const json = await response.json();
            if (!response.ok) throw new Error(json.error || "Could not send newsletter.");

            setNewsletterResult({
                type: json.failureCount > 0 ? "warning" : "success",
                message: `Sent to ${json.sentCount} subscriber${json.sentCount === 1 ? "" : "s"}${json.failureCount ? ` with ${json.failureCount} failure${json.failureCount === 1 ? "" : "s"}` : ""}.`,
            });
            setNewsletterDraft({ subject: "", body: "" });
        } catch (sendError) {
            setNewsletterResult({
                type: "error",
                message: sendError.message || "Could not send newsletter.",
            });
        } finally {
            setSendingNewsletter(false);
        }
    };

    const unreadCount = messages.filter((item) => item.status === "unread").length;
    const legacyPaidPaymentsCount = payments.filter((item) => item.status === "paid").length;
    const paidPaymentsCount = Number.isFinite(revenueSummary?.paymentCount)
        ? revenueSummary.paymentCount
        : legacyPaidPaymentsCount;
    const activeSubscriberCount = newsletterSubscribers.filter((item) => item.status === "active").length;
    const activeSubCount = subscriptions.filter((s) => s.status === "active" || s.status === "paused").length;
    const legacyRevenue = payments
        .filter((item) => item.status === "paid")
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const revenue = Number.isFinite(revenueSummary?.totalINR)
        ? revenueSummary.totalINR
        : legacyRevenue;
    const activeRentalCount = rentals.filter((r) => r.status === "active").length;
    const stats = useMemo(() => ([
        { label: "Requests", value: requests.length, tone: "text-slate-900" },
        { label: "Unread", value: unreadCount, tone: "text-primary" },
        { label: "Paid", value: paidPaymentsCount, tone: "text-emerald-600" },
        { label: "Revenue", value: formatCurrency(revenue), tone: "text-slate-900" },
        { label: "Subscribers", value: activeSubscriberCount, tone: "text-primary" },
        { label: "Cloud Subs", value: activeSubCount, tone: "text-emerald-600" },
        { label: "Rentals", value: activeRentalCount, tone: "text-amber-600" },
    ]), [requests.length, unreadCount, paidPaymentsCount, revenue, activeSubscriberCount, activeSubCount, activeRentalCount]);

    if (authState !== "authenticated") {
        return (
            <div className="min-h-screen px-6 py-16">
                <div className="container">
                    <Card hover={false} className="glass-surface-strong mx-auto max-w-md overflow-hidden p-0">
                        <div className="border-b border-white/45 px-8 py-8 text-center">
                            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-xl border-2 border-[var(--border)] bg-[var(--primary)] shadow-[var(--shadow-soft)]">
                                <Lock className="text-white" size={28} />
                            </div>
                            <p className="glass-chip-strong mb-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.26em] text-primary">
                                <Sparkles size={14} />
                                Admin Access
                            </p>
                            <h1 className="text-3xl font-bold text-slate-950">Sign in to Mission Control</h1>
                            <p className="mt-3 text-sm text-slate-600">Sign in with your authorized administrator account.</p>
                        </div>
                        <form onSubmit={handleLogin} className="space-y-4 px-8 py-8">
                            <label className="block text-sm font-semibold" htmlFor="admin-email">Email address</label>
                            <input id="admin-email" autoComplete="username" className="w-full rounded-[20px] px-4 py-3 text-slate-900" type="email" placeholder="Admin email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                            <label className="block text-sm font-semibold" htmlFor="admin-password">Password</label>
                            <input id="admin-password" autoComplete="current-password" className="w-full rounded-[20px] px-4 py-3 text-slate-900" type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                            {error && <div className="flex items-center gap-2 rounded-[20px] border border-red-200 bg-red-50/85 px-4 py-3 text-sm text-red-700"><AlertCircle size={16} />{error}</div>}
                            <Button type="submit" variant="primary" className="w-full">Sign In</Button>
                        </form>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen px-6 py-12">
            <div className="container">
                {!isConfigValid && <div className="mb-6 rounded-[22px] border border-amber-200 bg-amber-50/85 px-4 py-3 text-sm text-amber-700">Firebase public config appears incomplete.</div>}
                {error && <div className="mb-6 rounded-[22px] border border-red-200 bg-red-50/85 px-4 py-3 text-sm text-red-700">{error}</div>}

                <section className="page-section px-0 py-6 md:py-8">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div className="max-w-2xl">
                            <p className="glass-chip-strong mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
                                <Sparkles size={14} />
                                Admin Dashboard
                            </p>
                            <h1 className="text-4xl font-bold tracking-tight text-slate-950 md:text-5xl">Workspace</h1>
                            <p className="mt-4 max-w-xl text-base text-slate-600">Review incoming project requests, open complete request details in-place, and keep payment links moving without leaving the dashboard.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button href="/dev/course/admin" variant="secondary">Course administration</Button>
                            <Button onClick={handleLogout} variant="secondary">
                                Sign Out
                                <LogOut size={18} />
                            </Button>
                        </div>
                    </div>
                </section>

                <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
                    {stats.map((stat) => (
                        <Card key={stat.label} hover={false} className="admin-grid-card stat-summary flex min-h-[108px] flex-col justify-between p-5">
                            <div className="text-sm font-medium text-slate-500">{stat.label}</div>
                            <div className={`text-3xl font-bold ${stat.tone}`}>{stat.value}</div>
                        </Card>
                    ))}
                </div>

                <div className="workspace-tabs" role="group" aria-label="Workspace sections">
                    {[
                        { id: "projects", label: "Projects", icon: LayoutDashboard },
                        { id: "messages", label: "Messages", icon: MessageSquare },
                        { id: "payments", label: "Payments", icon: CreditCard },
                        { id: "newsletter", label: "Newsletter", icon: Users },
                        { id: "subscriptions", label: "Subscriptions", icon: CreditCard },
                        { id: "rentals", label: "Rentals", icon: Clock },
                        { id: "chats", label: "Chats", icon: MessageSquare },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <Button key={tab.id} aria-pressed={active} variant="ghost" size="default" onClick={() => setActiveTab(tab.id)} className={`workspace-tab rounded-lg ${!active ? "!border-transparent !bg-transparent text-slate-600 hover:!bg-[var(--surface-muted)] hover:!text-slate-900" : ""}`}>
                                <Icon size={16} />
                                {tab.label}
                            </Button>
                        );
                    })}
                </div>

                {activeTab === "projects" && (
                    <section className="workspace-panel mt-8" aria-label="Project requests">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                            <h2 className="text-3xl">Projects</h2>
                            <Button type="button" onClick={() => setActiveTab("payments")}>Create payment link<CreditCard size={17} /></Button>
                        </div>
                        {requests.length === 0 ? (
                            <EmptyState title="No project requests yet" copy="New inquiries will show up here as soon as clients submit the project request form." />
                        ) : (
                            <div className="glass-surface-strong project-ledger overflow-x-auto rounded-3xl" tabIndex={0} role="region" aria-label="Project requests table, scroll horizontally for more columns">
                                <table className="w-full min-w-[720px] text-left">
                                    <thead><tr><th>Project</th><th>Service</th><th>Request</th><th>Received</th><th><span className="sr-only">Actions</span></th></tr></thead>
                                    <tbody>{requests.map((item) => (
                                        <tr key={item.id}>
                                            <td><div className="font-semibold text-[var(--heading)]">{item.name || "Unnamed lead"}</div><div className="text-sm text-[var(--muted)]">{item.email || "No email"}</div></td>
                                            <td>{item.service || item.projectType || "Project request"}</td>
                                            <td>{item.quickStart ? "Quick Start" : "Standard"}</td>
                                            <td className="whitespace-nowrap">{formatDate(item.createdAt)}</td>
                                            <td><div className="flex justify-end gap-2">
                                                <Button type="button" variant="secondary" size="small" onClick={() => setSelectedRequest(item)}>View<Eye size={16} /></Button>
                                                <Button type="button" variant="ghost" size="icon" aria-label={`Delete project request from ${item.name || "unnamed lead"}`} onClick={() => handleDeleteRequest(item.id)} disabled={deletingRequestId === item.id}><Trash2 size={16} /></Button>
                                            </div></td>
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                        )}
                    </section>
                )}

                {activeTab === "messages" && (
                    <div className="workspace-panel mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {messages.length === 0 && (
                            <EmptyState title="No contact messages" copy="Your contact inbox is empty right now. New messages will appear here automatically." />
                        )}
                        {messages.map((item) => (
                            <Card key={item.id} className={item.status === "unread" ? "border-primary/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_24px_60px_rgba(103,88,255,0.16)]" : ""}>
                                <div className="mb-3 flex items-start justify-between gap-3">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-950">{item.subject || "No subject"}</h3>
                                        <p className="mt-1 text-sm text-slate-600">{item.name || "Anonymous"} � {item.email || "No email"}</p>
                                    </div>
                                    {item.status === "unread" && <span className="glass-chip-strong rounded-full px-3 py-1 text-xs font-semibold text-primary">Unread</span>}
                                </div>
                                <p className="line-clamp-5 text-sm leading-6 text-slate-600">{item.message || "No content."}</p>
                                <div className="mt-5 text-xs text-slate-500">{formatDate(item.createdAt)}</div>
                                <div className="mt-5 flex gap-3">
                                    {item.status === "unread" && <Button type="button" variant="secondary" className="flex-1" onClick={() => { if (db) updateDoc(doc(db, "contact_messages", item.id), { status: "read" }); }}>Mark Read<CheckCircle size={18} /></Button>}
                                    <Button type="button" variant="danger" className="flex-1" onClick={() => { if (db) deleteDoc(doc(db, "contact_messages", item.id)); }}><Trash2 size={16} />Delete</Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}

                {activeTab === "payments" && (
                    <div className="mt-8 space-y-8">
                        <Card hover={false} className="glass-surface-strong p-6 md:p-8">
                            <div className="mb-6 max-w-2xl">
                                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Secure Links</p>
                                <h2 className="mt-3 text-2xl font-bold text-slate-950">Create a tokenized payment request</h2>
                                <p className="mt-2 text-sm text-slate-600">Generate a secure, expiring payment link without storing reusable credentials.</p>
                            </div>
                            <form onSubmit={handleCreatePayment} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
                                <input className="rounded-[20px] px-4 py-3 text-slate-900" placeholder="Client name" value={newPayment.clientName} onChange={(event) => setNewPayment({ ...newPayment, clientName: event.target.value })} required />
                                <input className="rounded-[20px] px-4 py-3 text-slate-900" type="email" placeholder="Client email" value={newPayment.clientEmail} onChange={(event) => setNewPayment({ ...newPayment, clientEmail: event.target.value })} required />
                                <input className="rounded-[20px] px-4 py-3 text-slate-900" type="number" min="1" placeholder="Amount (INR)" value={newPayment.amount} onChange={(event) => setNewPayment({ ...newPayment, amount: event.target.value })} required />
                                <input className="rounded-[20px] px-4 py-3 text-slate-900" type="number" min="1" max="720" placeholder="Expiry hours" value={newPayment.expiresInHours} onChange={(event) => setNewPayment({ ...newPayment, expiresInHours: event.target.value })} required />
                                <Button type="submit" variant="primary" disabled={creatingPayment}>{creatingPayment ? "Creating..." : "Generate Link"}</Button>
                            </form>
                            {error && (
                                <div className="mt-4 rounded-[20px] border border-red-200 bg-red-50/85 px-4 py-3 text-sm text-red-700">
                                    {error}
                                </div>
                            )}
                            <textarea className="mt-4 min-h-[110px] w-full rounded-[24px] px-4 py-3 text-slate-900" rows={3} placeholder="Notes for the client (optional)" value={newPayment.notes} onChange={(event) => setNewPayment({ ...newPayment, notes: event.target.value })} />
                            {generatedLink && (
                                <div className="mt-5 rounded-[24px] border border-emerald-200 bg-emerald-50/85 p-4 text-sm text-emerald-800">
                                    <div className="font-semibold">Payment link ready{generatedLink.emailSent ? " and emailed" : ""}</div>
                                    {!generatedLink.emailSent && <div className="mt-1 text-xs">The link was created, but the email could not be sent. You can share it manually.</div>}
                                    <div className="mt-2 break-all">{generatedLink.paymentUrl}</div>
                                    <Button type="button" variant="success" size="xsmall" className="mt-3 bg-white/70 !text-emerald-800 border-emerald-300" onClick={() => navigator.clipboard.writeText(generatedLink.paymentUrl)}>Copy link</Button>
                                </div>
                            )}
                        </Card>
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {payments.length === 0 && (
                                <EmptyState title="No payment requests yet" copy="Create a tokenized payment link and your payment requests will begin showing up here." />
                            )}
                            {payments.map((item) => (
                                <Card key={item.id} className={item.status === "paid" ? "border-emerald-300/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_24px_60px_rgba(16,185,129,0.16)]" : ""}>
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <h3 className="text-xl font-bold text-slate-950">{item.clientName || item.username || "Client"}</h3>
                                            <p className="mt-1 text-sm text-slate-600">{item.clientEmail || item.email || "No email"}</p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === "paid" ? "border border-emerald-200 bg-emerald-50/80 text-emerald-700" : "glass-chip-strong text-slate-600"}`}>{item.status || "pending"}</span>
                                    </div>
                                    <div className="mt-5 text-4xl font-bold text-slate-950">{formatCurrency(item.amount)}</div>
                                    {item.tokenExpiresAt && <div className="mt-2 text-xs text-slate-500">Expires: {formatDate(item.tokenExpiresAt)}</div>}
                                    {(item.providerPaymentId || item.razorpayPaymentId) && <div className="mt-3 break-all rounded-[18px] border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-700">{item.provider ? `${item.provider} ` : ""}Payment ID: {item.providerPaymentId || item.razorpayPaymentId}</div>}
                                    <Button type="button" variant="danger" className="mt-5 w-full" onClick={() => { if (db) deleteDoc(doc(db, "payment_requests", item.id)); }}><Trash2 size={16} />Delete</Button>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === "subscriptions" && (
                    <div className="mt-8 space-y-6">
                        <div className="glass-surface-strong page-section rounded-2xl px-6 py-8 md:px-8">
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Cloud Subscriptions</p>
                            <h2 className="mt-3 text-2xl font-bold text-slate-950">All Dev Software Cloud subscriptions</h2>
                            <p className="mt-2 text-sm text-slate-600">View, cancel, pause, resume, or change the plan for any subscription.</p>
                        </div>
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {subscriptions.length === 0 && (
                                <EmptyState title="No subscriptions yet" copy="Cloud subscriptions will appear here once users subscribe." />
                            )}
                            {subscriptions.map((sub) => {
                                const planName = sub.tier === "base" ? "Starter" : sub.tier === "medium" ? "Pro" : "Enterprise";
                                const statusClass = sub.status === "active" ? "border-emerald-300/70" : sub.status === "paused" ? "border-amber-300/70" : "opacity-60";
                                const statusBadge = sub.status === "active" ? "border-emerald-200 bg-emerald-50/80 text-emerald-700" : sub.status === "paused" ? "border-amber-200 bg-amber-50/80 text-amber-700" : sub.status === "cancelled" ? "border-red-200 bg-red-50/80 text-red-700" : "glass-chip-strong text-slate-600";
                                return (
                                    <Card key={sub.id} className={statusClass}>
                                        <div className="mb-3 flex items-start justify-between gap-3">
                                            <div>
                                                <h3 className="text-lg font-bold text-slate-950">{sub.name || "Unnamed"}</h3>
                                                <p className="mt-1 text-sm text-slate-600">{sub.email || "No email"}</p>
                                            </div>
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadge}`}>{sub.status}</span>
                                        </div>
                                        <div className="space-y-2 text-sm text-slate-600">
                                            <div><strong>Plan:</strong> {planName} ({sub.tier})</div>
                                            <div><strong>Recurring:</strong> INR {Number(sub.monthlyAmount || 0).toLocaleString("en-IN")} / {sub.billing === "annual" ? "1 year" : sub.tier === "base" && sub.billing !== "monthly" ? "15 days" : "1 month"}</div>
                                            <div><strong>Cycles:</strong> {sub.cycleCount || 0}/12</div>
                                            {sub.phone && <div><strong>Phone:</strong> {sub.phone}</div>}
                                            {sub.currentPeriodEnd && <div><strong>Period ends:</strong> {new Date(sub.currentPeriodEnd).toLocaleDateString()}</div>}
                                            {sub.pendingTierChange && (
                                                <div className="rounded-[18px] border border-blue-200 bg-blue-50/80 px-3 py-2 text-xs text-blue-700">
                                                    Tier change: {(sub.pendingTierChange.from === "base" ? "Starter" : sub.pendingTierChange.from === "medium" ? "Pro" : "Enterprise")} → {(sub.pendingTierChange.to === "base" ? "Starter" : sub.pendingTierChange.to === "medium" ? "Pro" : "Enterprise")} (pending)
                                                </div>
                                            )}
                                        </div>
                                        <div className="mt-5 flex flex-wrap gap-2">
                                            {sub.status === "active" && (
                                                <Button type="button" variant="warning" size="xsmall" onClick={async () => {
                                                    setSubActionLoading(sub.id);
                                                    try {
                                                        if (!auth?.currentUser) {
                                                            throw new Error("Session expired. Please sign in again.");
                                                        }
                                                        const idToken = await auth.currentUser.getIdToken(true);
                                                        await fetch(apiUrl("/dev/api/admin/subscriptions"), {
                                                            method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
                                                            body: JSON.stringify({ subscriptionId: sub.id, action: "pause" }),
                                                        });
                                                    } catch (e) { setError(e.message); }
                                                    finally { setSubActionLoading(null); }
                                                }} disabled={subActionLoading === sub.id}>{subActionLoading === sub.id ? "..." : "Pause"}</Button>
                                            )}
                                            {sub.status === "paused" && (
                                                <Button type="button" variant="success" size="xsmall" onClick={async () => {
                                                    setSubActionLoading(sub.id);
                                                    try {
                                                        if (!auth?.currentUser) {
                                                            throw new Error("Session expired. Please sign in again.");
                                                        }
                                                        const idToken = await auth.currentUser.getIdToken(true);
                                                        await fetch(apiUrl("/dev/api/admin/subscriptions"), {
                                                            method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
                                                            body: JSON.stringify({ subscriptionId: sub.id, action: "resume" }),
                                                        });
                                                    } catch (e) { setError(e.message); }
                                                    finally { setSubActionLoading(null); }
                                                }} disabled={subActionLoading === sub.id}>{subActionLoading === sub.id ? "..." : "Resume"}</Button>
                                            )}
                                            {(sub.status === "active" || sub.status === "paused") && (
                                                <Button type="button" variant="danger" size="xsmall" onClick={async () => {
                                                    if (!confirm("Cancel this subscription?")) return;
                                                    setSubActionLoading(sub.id);
                                                    try {
                                                        if (!auth?.currentUser) {
                                                            throw new Error("Session expired. Please sign in again.");
                                                        }
                                                        const idToken = await auth.currentUser.getIdToken(true);
                                                        await fetch(apiUrl("/dev/api/admin/subscriptions"), {
                                                            method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
                                                            body: JSON.stringify({ subscriptionId: sub.id, action: "cancel" }),
                                                        });
                                                    } catch (e) { setError(e.message); }
                                                    finally { setSubActionLoading(null); }
                                                }} disabled={subActionLoading === sub.id}>{subActionLoading === sub.id ? "..." : "Cancel"}</Button>
                                            )}
                                        </div>
                                    </Card>
                                );
                            })}
                        </div>
                    </div>
                )}

                {activeTab === "newsletter" && (
                    <div className="mt-8 space-y-8">
                        <Card hover={false} className="glass-surface-strong p-6 md:p-8">
                            <div className="mb-6 max-w-2xl">
                                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Newsletter</p>
                                <h2 className="mt-3 text-2xl font-bold text-slate-950">Send an update from your personal mail</h2>
                                <p className="mt-2 text-sm text-slate-600">This sends one email per active subscriber and includes an unsubscribe link automatically.</p>
                            </div>
                            <form onSubmit={handleSendNewsletter} className="space-y-4">
                                <input className="w-full rounded-[20px] px-4 py-3 text-slate-900" placeholder="Newsletter subject" value={newsletterDraft.subject} onChange={(event) => setNewsletterDraft({ ...newsletterDraft, subject: event.target.value })} required />
                                <textarea className="min-h-[180px] w-full rounded-[24px] px-4 py-3 text-slate-900" placeholder="Write the newsletter body..." value={newsletterDraft.body} onChange={(event) => setNewsletterDraft({ ...newsletterDraft, body: event.target.value })} required />
                                <Button type="submit" variant="primary" disabled={sendingNewsletter}>
                                    {sendingNewsletter ? "Sending..." : "Send Newsletter"}
                                    <Send size={18} />
                                </Button>
                            </form>
                            {newsletterResult && (
                                <div className={`mt-5 rounded-[24px] p-4 text-sm ${
                                    newsletterResult.type === "error"
                                        ? "border border-red-200 bg-red-50/85 text-red-700"
                                        : newsletterResult.type === "warning"
                                            ? "border border-amber-200 bg-amber-50/85 text-amber-700"
                                            : "border border-emerald-200 bg-emerald-50/85 text-emerald-700"
                                }`}>
                                    {newsletterResult.message}
                                </div>
                            )}
                        </Card>

                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {newsletterSubscribers.length === 0 && (
                                <EmptyState title="No newsletter subscribers yet" copy="Subscribers from the site footer will show up here automatically." />
                            )}
                            {newsletterSubscribers.map((item) => (
                                <Card key={item.id} className={item.status === "active" ? "border-emerald-300/60" : "opacity-75"}>
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-950">{item.name || item.email || "Subscriber"}</h3>
                                            <p className="mt-1 break-all text-sm text-slate-600">{item.email || "No email"}</p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === "active" ? "border border-emerald-200 bg-emerald-50/80 text-emerald-700" : "glass-chip-strong text-slate-600"}`}>{item.status || "active"}</span>
                                    </div>
                                    <div className="mt-5 space-y-2 text-xs text-slate-500">
                                        <div>Subscribed: {formatDate(item.subscribedAt || item.createdAt)}</div>
                                        {item.lastNewsletterSentAt && <div>Last sent: {formatDate(item.lastNewsletterSentAt)}</div>}
                                        {item.lastEmailError && <div className="rounded-[18px] border border-red-200 bg-red-50/80 px-3 py-2 text-red-700">Last error: {item.lastEmailError}</div>}
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === "rentals" && (
                    <div className="mt-8 space-y-6">
                        {rentals.length === 0 && (
                            <EmptyState title="No cloud rentals yet" copy="Rentals from the cloud page will appear here after users pay the upfront fee." />
                        )}
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {rentals.map((r) => (
                                <Card key={r.id} className={r.status === "active" ? "border-amber-300/60" : "opacity-80"}>
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-lg font-bold text-slate-950">{r.name || "Unknown"}</h3>
                                            <p className="truncate text-sm text-slate-600">{r.email}</p>
                                        </div>
                                        <span className={"flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold " + (
                                            r.status === "active" ? "border border-emerald-200 bg-emerald-50/80 text-emerald-700" :
                                            r.status === "paid" || r.status === "settled" ? "border border-blue-200 bg-blue-50/80 text-blue-700" :
                                            r.status === "billed" ? "border border-amber-200 bg-amber-50/80 text-amber-700" :
                                            "glass-chip-strong text-slate-600"
                                        )}>{r.status}</span>
                                    </div>
                                    <div className="mt-4 space-y-2 text-xs text-slate-500">
                                        <div className="flex justify-between"><span>Duration</span><span className="font-semibold text-slate-900">{r.days} days</span></div>
                                        <div className="flex justify-between"><span>Upfront Fee</span><span className="font-semibold text-slate-900">INR {r.upfrontFeeINR}</span></div>
                                        <div className="flex justify-between"><span>Hours Used</span><span className="font-semibold text-slate-900">{r.hoursUsed || 0}</span></div>
                                        <div className="flex justify-between"><span>Bill Amount</span><span className="font-semibold text-slate-900">INR {(r.billAmountINR || 0).toLocaleString()}</span></div>
                                        <div>Created: {formatDate(r.createdAt)}</div>
                                        {r.activatedAt && <div>Activated: {formatDate(r.activatedAt)}</div>}
                                        {r.expiresAt && <div>Expires: {formatDate(r.expiresAt)}</div>}
                                        {r.billGeneratedAt && <div>Billed: {formatDate(r.billGeneratedAt)}</div>}
                                        {r.billPaidAt && <div>Bill Paid: {formatDate(r.billPaidAt)}</div>}
                                    </div>
                                    {r.status === "active" && (
                                        <div className="mt-4 border-t border-slate-200 pt-4 space-y-2">
                                            {billingRentalId === r.id ? (
                                                <div className="flex gap-2">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        placeholder="Actual usage hours (₹10/hr)"
                                                        value={billHoursInput}
                                                        onChange={(e) => setBillHoursInput(e.target.value)}
                                                        className="flex-1 rounded-[16px] border-2 border-[var(--border)] bg-[var(--surface-strong)] px-3 py-2 text-sm text-slate-900"
                                                    />
                                                    <Button variant="primary" size="small" disabled={subActionLoading === r.id || billHoursInput === ""} onClick={async () => {
                                                        const hours = parseFloat(billHoursInput);
                                                        if (!Number.isFinite(hours) || hours < 0) return;
                                                        setSubActionLoading(r.id);
                                                        setError("");
                                                        try {
                                                            if (!auth?.currentUser) {
                                                                throw new Error("Session expired. Please sign in again.");
                                                            }
                                                            const idToken = await auth.currentUser.getIdToken(true);
                                                            const res = await fetch(apiUrl("/dev/api/rental/bill"), {
                                                                method: "POST",
                                                                headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
                                                                body: JSON.stringify({ rentalId: r.id, hoursUsed: hours }),
                                                            });
                                                            const json = await res.json();
                                                            if (!res.ok) throw new Error(json.error || "Bill failed");
                                                            setBillingRentalId(null);
                                                            setBillHoursInput("");
                                                            if (json.emailSent === false) {
                                                                setError("Bill generated successfully. The secure Dev Software payment portal link is saved and Razorpay SMS is handled separately, but the detailed bill email failed. Use Resend Bill Email below.");
                                                            }
                                                            // onSnapshot will auto-refresh
                                                        } catch (e) { setError(e.message); }
                                                        finally { setSubActionLoading(null); }
                                                    }}>{subActionLoading === r.id ? "..." : "Bill"}</Button>
                                                    <Button variant="secondary" size="small" onClick={() => { setBillingRentalId(null); setBillHoursInput(""); }}>Cancel</Button>
                                                </div>
                                            ) : (
                                                <Button variant="secondary" size="small" className="w-full" onClick={() => { setBillingRentalId(r.id); setBillHoursInput(""); }}>
                                                    Generate Usage Bill
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                    {r.billGeneratedAt && ["billed", "paid", "settled"].includes(r.status) && (
                                        <div className="mt-3 space-y-2 rounded-xl border border-amber-200 bg-amber-50/75 p-3 text-xs text-amber-800">
                                            {r.billPaymentLink && (
                                                <div>
                                                    Dev Software payment portal link emailed to <strong>{r.email}</strong>. Razorpay SMS: <strong>{r.billSmsNotificationStatus === "requested" ? "Requested" : r.billSmsNotificationStatus === "failed" ? "Failed" : r.billSmsNotificationStatus === "cancelled_after_portal_payment" ? "Cancelled after portal payment" : "Not requested"}</strong>.
                                                </div>
                                            )}
                                            <div>
                                                Detailed bill email:{" "}
                                                <strong>
                                                    {r.billEmailStatus === "sent"
                                                        ? "Sent"
                                                        : r.billEmailStatus === "failed"
                                                            ? "Failed"
                                                            : "Pending"}
                                                </strong>
                                                {r.billEmailSentAt ? ` · ${formatDate(r.billEmailSentAt)}` : ""}
                                            </div>
                                            {r.billEmailLastError && (
                                                <div className="break-words text-red-700">
                                                    Last email error: {r.billEmailLastError}
                                                </div>
                                            )}
                                            <Button
                                                variant="secondary"
                                                size="small"
                                                className="w-full"
                                                disabled={subActionLoading === `email-${r.id}`}
                                                onClick={async () => {
                                                    setSubActionLoading(`email-${r.id}`);
                                                    setError("");
                                                    try {
                                                        if (!auth?.currentUser) {
                                                            throw new Error("Session expired. Please sign in again.");
                                                        }
                                                        const idToken = await auth.currentUser.getIdToken(true);
                                                        const res = await fetch(apiUrl("/dev/api/rental/bill"), {
                                                            method: "POST",
                                                            headers: {
                                                                "Content-Type": "application/json",
                                                                Authorization: `Bearer ${idToken}`,
                                                            },
                                                            body: JSON.stringify({
                                                                rentalId: r.id,
                                                                action: "resend_email",
                                                            }),
                                                        });
                                                        const json = await res.json();
                                                        if (!res.ok) {
                                                            throw new Error(json.emailError || json.error || "Bill email resend failed");
                                                        }
                                                    } catch (e) {
                                                        setError(e.message);
                                                    } finally {
                                                        setSubActionLoading(null);
                                                    }
                                                }}
                                            >
                                                {subActionLoading === `email-${r.id}` ? "Sending..." : "Resend Bill Email"}
                                            </Button>
                                        </div>
                                    )}
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === "chats" && (
                    <div className="mt-8 space-y-4">
                        {chatSessions.length === 0 && (
                            <EmptyState title="No chat sessions yet" copy="Conversations from the Dev Software chatbot will appear here in real-time." />
                        )}
                        {chatSessions.map((session) => {
                            const msgs = session.messages || [];
                            const isExpanded = expandedChat === session.id;
                            return (
                                <Card key={session.id} hover={false} className={session.status === "open" ? "border-primary/30" : "opacity-75"}>
                                    <div
                                        className="flex cursor-pointer items-start justify-between gap-4 p-5"
                                        onClick={() => setExpandedChat(isExpanded ? null : session.id)}
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-3">
                                                <span className="glass-chip-strong rounded-full px-3 py-1 font-mono text-xs">
                                                    {msgs.length} messages
                                                </span>
                                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${session.status === "open" ? "border border-emerald-200 bg-emerald-50/80 text-emerald-700" : "glass-chip text-slate-600"}`}>
                                                    {session.status || "open"}
                                                </span>
                                                {session.source === "chatbot" && (
                                                    <span className="glass-chip rounded-full px-3 py-1 text-xs">Chatbot</span>
                                                )}
                                            </div>
                                            <div className="mt-2 truncate text-sm text-slate-600">
                                                {msgs[0]?.text?.slice(0, 80) || "(empty session)"}
                                            </div>
                                            <div className="mt-1 text-xs text-slate-500">{formatDate(session.createdAt)}</div>
                                        </div>
                                        <ChevronDown size={18} className={`mt-1 flex-shrink-0 text-slate-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                                    </div>
                                    {isExpanded && (
                                        <div className="border-t border-slate-200 px-5 py-4">
                                            <div className="max-h-80 space-y-3 overflow-y-auto">
                                                {msgs.map((msg, i) => (
                                                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                                                        <div className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${msg.role === "user" ? "bg-[var(--primary)] text-white" : "bg-[var(--surface-muted)] border border-[var(--border-soft)]"}`}>
                                                            {msg.text}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="mt-3 flex gap-2">
                                                <Button
                                                    variant="secondary"
                                                    size="small"
                                                    onClick={() => { if (db) updateDoc(doc(db, "chat_sessions", session.id), { status: session.status === "resolved" ? "open" : "resolved" }); }}
                                                >
                                                    {session.status === "resolved" ? "Reopen" : "Mark Resolved"}
                                                    <CheckCircle size={16} />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="danger"
                                                    size="small"
                                                    onClick={() => { if (db) deleteDoc(doc(db, "chat_sessions", session.id)); }}
                                                >
                                                    <Trash2 size={14} />Delete
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>
            {selectedRequest && (
                <div className="glass-overlay fixed inset-0 z-50 flex items-center justify-center px-4 py-8" onClick={() => setSelectedRequest(null)}>
                    <div className="glass-surface-strong max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-start justify-between gap-4 border-b border-white/45 px-6 py-5 md:px-8">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Full Request</p>
                                <h2 className="mt-2 text-2xl font-bold text-slate-950">{selectedRequest.name || "Unnamed lead"}</h2>
                                <p className="mt-1 text-sm text-slate-600">{selectedRequest.projectType || "Project request"}</p>
                            </div>
                            <Button type="button" variant="glass" size="icon" onClick={() => setSelectedRequest(null)} aria-label="Close request modal"><X size={18} /></Button>
                        </div>
                        <div className="max-h-[calc(90vh-144px)] overflow-y-auto px-6 py-6 md:px-8">
                            <div className="grid gap-4 md:grid-cols-2">
                                {projectFields(selectedRequest).map((field) => (
                                    <div key={field.label} className="glass-chip rounded-[24px] px-4 py-4">
                                        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{field.label}</div>
                                        <div className="mt-2 text-sm font-medium leading-6 text-slate-900">{field.value}</div>
                                    </div>
                                ))}
                            </div>
                            <div className="glass-chip mt-6 rounded-[28px] p-5">
                                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Full description</div>
                                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{selectedRequest.description || "No description provided."}</p>
                            </div>
                            {selectedRequest.service && <div className="glass-chip mt-4 rounded-[22px] px-4 py-3 text-sm text-slate-600">Requested service: <span className="font-semibold text-slate-900">{selectedRequest.service}</span></div>}
                        </div>
                        <div className="flex flex-col gap-3 border-t border-white/45 px-6 py-5 sm:flex-row sm:justify-end md:px-8">
                            <Button type="button" variant="secondary" onClick={() => setSelectedRequest(null)}>Close</Button>
                            <Button type="button" variant="danger" onClick={() => handleDeleteRequest(selectedRequest.id)} disabled={deletingRequestId === selectedRequest.id}><Trash2 size={16} />{deletingRequestId === selectedRequest.id ? "Deleting..." : "Delete Request"}</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
