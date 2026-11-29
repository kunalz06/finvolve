"use client";

import { AnimatedDiv } from "@/components/ui/Animated";
import { Shield, ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import Card from '@/components/ui/Card';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen px-6 py-12">
      <div className="container max-w-4xl">
        <Link 
          href="/dev"
          className="inline-flex items-center text-slate-500 hover:text-primary mb-8 transition-colors text-sm font-medium"
        >
          <ChevronLeft size={16} className="mr-1" />
          Back to Home
        </Link>

        <AnimatedDiv
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card hover={false} className="p-8 md:p-12">
            <div className="flex items-center gap-4 mb-8 pb-8 border-b border-gray-200">
              <div className="w-14 h-14 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center">
                <Shield className="text-primary" size={28} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-slate-950">Privacy Policy</h1>
                <p className="text-slate-500 text-sm mt-1">Last updated 29 November 2026</p>
              </div>
            </div>

            <div className="space-y-10 text-slate-600 leading-relaxed">
              <section>
                <h2 className="text-lg font-bold text-slate-950 mb-4">1. Information We Collect</h2>
                <p className="mb-4">
                  We collect information you provide directly when you use our services. This includes:
                </p>
                <ul className="list-disc pl-6 space-y-2 marker:text-primary">
                  <li><strong className="text-slate-950">Personal Information:</strong> Name, email address, and phone number provided through project request forms, contact forms, Cloud subscription sign-ups, and Cloud rental requests.</li>
                  <li><strong className="text-slate-950">Project Details:</strong> Project type and project description/requirements submitted via the &quot;Start a Project&quot; form.</li>
                  <li><strong className="text-slate-950">Cloud Subscription Data:</strong> When you subscribe to DEV Infinity Cloud, we collect your name, email, phone number, chosen subscription tier, and payment transaction details. We also store compute usage metrics and AI API usage data associated with your subscription. Subscription plans include Starter (billed every 15 days), Pro (monthly), and Enterprise (monthly), each with a one-time setup fee.</li>
                  <li><strong className="text-slate-950">Cloud Rental Data:</strong> When you use our pay-per-use Rent Services, we collect your name, email, phone number, selected rental duration, and payment transaction details for the upfront fee and subsequent usage bill. We store compute hours consumed, billing breakdown, and payment status for each rental session.</li>
                  <li><strong className="text-slate-950">Course Enrollment Data:</strong> We collect your name, account email, phone number, date of birth, field of study, expected graduation date, current CGPA, any experience you choose to provide, optional GitHub and LinkedIn profile links, one government- or college-issued identification document with your photo, and a record of your enrollment terms acceptance. We collect a delivery address if you request printed materials. We also keep records of your payments, refunds, course progress, marks, and completion.</li>
                  <li><strong className="text-slate-950">Payment Information:</strong> Transaction details for the &quot;Quick Start&quot; service, Cloud subscriptions, and Cloud rentals. Note that we do not store your credit card or bank account details; payments are processed by our third-party payment processor, Razorpay.</li>
                  <li><strong className="text-slate-950">Newsletter Data:</strong> Email address if you subscribe to our newsletter via the site footer.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-slate-950 mb-4">2. How We Use Your Information</h2>
                <p className="mb-4">
                  We use the information we collect to:
                </p>
                <ul className="list-disc pl-6 space-y-2 marker:text-primary">
                  <li>Provide, maintain, and improve our software development services and Cloud platform.</li>
                  <li>Process Cloud subscription payments, manage billing cycles, and track compute and API usage against your plan limits.</li>
                  <li>Process Cloud rental requests, manage upfront fee collection, track compute usage during rental periods, and generate post-usage bills with secure DEV Infinity payment portal links.</li>
                  <li>Send you transactional emails related to your Cloud subscription (activation confirmations, billing receipts, pause/resume/cancellation notifications, and plan change updates) and Cloud rental (rental activation confirmations, usage bill notifications with payment links, and bill payment receipts).</li>
                  <li>Process course enrollments, payments, and refunds, fulfil printed-copy bookings, provide course access and receipts, issue certificates, assess internship eligibility, and communicate with selected students.</li>
                  <li>Use the submitted photo ID to verify your identity and investigate discrepancies in enrollment details. Course administrators review these documents. We do not use automated facial recognition.</li>
                  <li>Process transactions and send you related information, including confirmations and invoices.</li>
                  <li>Communicate with you about your project requirements, updates, and support.</li>
                  <li>Respond to your comments, questions, and requests.</li>
                  <li>Send newsletter updates if you have opted in via the site footer.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-slate-950 mb-4">3. Sharing of Information</h2>
                <p className="mb-4">
                  We do not share your personal information with third parties except in the following cases:
                </p>
                <ul className="list-disc pl-6 space-y-2 marker:text-primary">
                  <li><strong className="text-slate-950">Service Providers:</strong> We share transaction data with Razorpay and Cashfree (payment processors) to facilitate project payments, Cloud subscription billing, rental upfront fee collection, and rental usage bill payments through the DEV Infinity payment portal. For course payments, Razorpay receives the order details and the name, email, and phone number used at checkout. Razorpay may also deliver an SMS payment link for a rental bill as a secondary channel. We use Firebase (Google) for database and authentication services and SMTP email services for transactional subscription and rental emails. We store the compressed identification document in Cloudinary. The document is not sent to Razorpay.</li>
                  <li><strong className="text-slate-950">Legal Compliance:</strong> We may disclose information if we believe disclosure is in accordance with, or required by, any applicable law or legal process.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-slate-950 mb-4">4. Security</h2>
                <p className="mb-4">
                  We take reasonable measures to help protect information about you from loss, theft, misuse, and unauthorized access, disclosure, alteration, and destruction. We use secure cloud infrastructure (Firebase) with server-side access controls for all data storage, including project requests, contact messages, Cloud subscription records, and Cloud rental records. Payment processing for subscriptions, rental upfront fees, and rental usage bills is handled entirely by Razorpay with industry-standard encryption. Webhook events from Razorpay are verified using HMAC-SHA256 signature validation.
                </p>
                <p className="mb-4">Course photo IDs are stored as authenticated Cloudinary assets. Only authorized course administrators can request a short-lived link to open them for review.</p>
              </section>

              <section>
                <h2 className="text-lg font-bold text-slate-950 mb-4">5. Course Data Retention</h2>
                <p>We retain course enrollment information, including photo identification, for as long as needed to verify enrollment, handle related disputes and refunds, and meet applicable recordkeeping obligations. You can contact us to request access to, correction of, or deletion of your course information.</p>
              </section>

              <section>
                <h2 className="text-lg font-bold text-slate-950 mb-4">6. Contact Us</h2>
                <p>
                  If you have any questions about this Privacy Policy, please contact us at <a href="mailto:devsoftwarestudios@gmail.com" className="text-primary hover:underline">devsoftwarestudios@gmail.com</a>.
                </p>
              </section>
            </div>
          </Card>
        </AnimatedDiv>
      </div>
    </div>
  );
}

