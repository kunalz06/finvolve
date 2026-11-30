"use client";

import { AnimatedDiv } from "@/components/ui/Animated";
import { Shield, ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import { SUPPORT_EMAIL, SUPPORT_EMAIL_HREF } from '@/lib/site-contact';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen px-6 py-12">
      <div className="container max-w-4xl">
        <Link 
          href="/dev"
          className="inline-flex items-center text-[var(--muted)] hover:text-primary mb-8 transition-colors text-sm font-medium"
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
            <div className="flex items-center gap-4 mb-8 pb-8 border-b border-[var(--border-soft)]">
              <div className="w-14 h-14 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center">
                <Shield className="text-primary" size={28} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-[var(--heading)]">Privacy Policy</h1>
                <p className="text-[var(--muted)] text-sm mt-1">Last updated 29 November 2026</p>
              </div>
            </div>

            <div className="space-y-10 text-[var(--foreground)] leading-relaxed">
              <section>
                <h2 className="text-lg font-bold text-[var(--heading)] mb-4">1. Information We Collect</h2>
                <p className="mb-4">
                  We collect information you provide directly when you use our services. This includes:
                </p>
                <ul className="list-disc pl-6 space-y-2 marker:text-primary">
                  <li><strong className="text-[var(--heading)]">Personal Information:</strong> The contact form collects your name, email address, subject, and message. Project requests, Cloud checkout, rental requests, and course enrollment may separately ask for a phone number where needed.</li>
                  <li><strong className="text-[var(--heading)]">Project Details:</strong> The service you select, your project objectives, and any requirements or material you provide. For machine learning, automation, and language model projects, this may include details about the workflows, systems, or data you want us to work with.</li>
                  <li><strong className="text-[var(--heading)]">Cloud Subscription Data:</strong> When you subscribe to Dev Software Cloud, we collect your name, email, phone number, chosen subscription tier, billing period, recurring amount, and payment transaction details. We also store compute and model-provider usage counters, billing dates, and usage period dates. Pro and Enterprise annual plans use monthly usage periods. Subscription plans include Starter (every 15 days or monthly), Pro and Enterprise (monthly or one year prepaid), each with a one-time setup fee.</li>
                  <li><strong className="text-[var(--heading)]">Cloud Rental Data:</strong> When you use our pay-per-use Rent Services, we collect your name, email, phone number, selected rental duration, and payment transaction details for the upfront fee and subsequent usage bill. We store compute hours consumed, billing breakdown, and payment status for each rental session.</li>
                  <li><strong className="text-[var(--heading)]">Course Enrollment Data:</strong> We collect your name, account email, phone number, date of birth, enrollment type, and any experience you choose to provide, optional GitHub and LinkedIn profile links, one government- or college-issued identification document with your photo, and a record of your course enrollment terms acceptance, including the terms and refund policy that applied when you enrolled. Current students provide their field of study, expected graduation date, and current CGPA. Graduates and upskilling learners provide a learning goal and may provide their qualification or training and current role. We collect a delivery address if you request printed materials. We also keep records of your payments, refunds, course progress, marks, and completion.</li>
                  <li><strong className="text-[var(--heading)]">Payment Information:</strong> Transaction details for the &quot;Quick Start&quot; service, Cloud subscriptions, and Cloud rentals. Note that we do not store your credit card or bank account details; payments are processed by our third-party payment processor, Razorpay.</li>
                  <li><strong className="text-[var(--heading)]">Newsletter Data:</strong> Email address if you subscribe to our newsletter via the site footer.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-[var(--heading)] mb-4">2. How We Use Your Information</h2>
                <p className="mb-4">
                  We use the information we collect to:
                </p>
                <ul className="list-disc pl-6 space-y-2 marker:text-primary">
                  <li>Assess project requests and provide, maintain, and improve our machine learning, automation, language model development, software engineering, and Cloud services.</li>
                  <li>Process Cloud subscription payments, manage billing cycles, and track compute and API usage against your plan limits.</li>
                  <li>Process Cloud rental requests, manage upfront fee collection, track compute usage during rental periods, and generate post-usage bills with secure Dev Software payment portal links.</li>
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
                <h2 className="text-lg font-bold text-[var(--heading)] mb-4">3. Sharing of Information</h2>
                <p className="mb-4">
                  We do not share your personal information with third parties except in the following cases:
                </p>
                <ul className="list-disc pl-6 space-y-2 marker:text-primary">
                  <li><strong className="text-[var(--heading)]">Service Providers:</strong> We share transaction data with Razorpay and Cashfree (payment processors) to facilitate project payments, Cloud subscription billing, rental upfront fee collection, and rental usage bill payments through the Dev Software payment portal. For Cloud subscriptions, Razorpay receives the billing plan and contact details needed for recurring or prepaid annual payments. For course payments, Razorpay receives the order details and the name, email, and phone number used at checkout. Razorpay may also deliver an SMS payment link for a rental bill as a secondary channel. We use Firebase (Google) for database and authentication services and SMTP email services for transactional subscription and rental emails. We store the compressed identification document in Cloudinary. The document is not sent to Razorpay.</li>
                  <li><strong className="text-[var(--heading)]">AI model providers.</strong> When you use a hosted model, the prompt and any content you submit to that model may be processed by its provider, such as OpenAI, Google or Anthropic. Provider-specific processing terms may apply.</li>
                  <li><strong className="text-[var(--heading)]">Legal Compliance:</strong> We may disclose information if we believe disclosure is in accordance with, or required by, any applicable law or legal process.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-[var(--heading)] mb-4">4. Security</h2>
                <p className="mb-4">
                  We take reasonable measures to help protect information about you from loss, theft, misuse, and unauthorized access, disclosure, alteration, and destruction. We use secure cloud infrastructure (Firebase) with server-side access controls for all data storage, including project requests, contact messages, Cloud subscription records, and Cloud rental records. Payment processing for subscriptions, rental upfront fees, and rental usage bills is handled entirely by Razorpay with industry-standard encryption. Webhook events from Razorpay are verified using HMAC-SHA256 signature validation.
                </p>
                <p className="mb-4">Course photo IDs are stored as authenticated Cloudinary assets. Only authorized course administrators can request a short-lived link to open them for review.</p>
              </section>

              <section>
                <h2 className="text-lg font-bold text-[var(--heading)] mb-4">5. Course Data Retention</h2>
                <p>We retain course enrollment information, including photo identification, for as long as needed to verify enrollment, handle related disputes and refunds, and meet applicable recordkeeping obligations. You can contact us to request access to, correction of, or deletion of your course information.</p>
              </section>

              <section>
                <h2 className="text-lg font-bold text-[var(--heading)] mb-4">6. Contact Us</h2>
                <p>
                  If you have any questions about this Privacy Policy, please contact us at <a href={SUPPORT_EMAIL_HREF} className="text-primary hover:underline">{SUPPORT_EMAIL}</a>.
                </p>
              </section>
            </div>
          </Card>
        </AnimatedDiv>
      </div>
    </div>
  );
}

