'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { enquiriesService } from '@/services/enquiries.service';
import { Button, Input } from '@/components/ui';

/**
 * ContactPage — Module 7: Enquiries (public submission form)
 * Styled after the reference ContactPage.css design system.
 */
const schema = z.object({
  name:        z.string().min(2, 'Name is required'),
  email:       z.string().email('Invalid email address'),
  phone:       z.string().optional(),
  subject:     z.string().min(3, 'Subject is required'),
  message:     z.string().min(10, 'Message must be at least 10 characters'),
  serviceType: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const CONTACT_CARDS = [
  {
    icon: '📞',
    title: 'Call Us',
    value: '+91 98450 12345',
    href: 'tel:+919845012345',
    note: 'Mon – Sat, 9 AM – 6 PM',
  },
  {
    icon: '✉️',
    title: 'Email Us',
    value: 'info@intamsolutions.com',
    href: 'mailto:info@intamsolutions.com',
    note: 'We reply within 24 hours',
  },
  {
    icon: '💬',
    title: 'WhatsApp',
    value: 'Chat on WhatsApp',
    href: 'https://wa.me/919845012345',
    note: 'Quick technical responses',
  },
  {
    icon: '📍',
    title: 'Visit Us',
    value: 'Coimbatore, Tamil Nadu, India',
    note: 'Site visits available on request',
  },
];

export default function ContactPage() {
  const [submitted, setSubmitted]     = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      setServerError(null);
      await enquiriesService.submit(data);
      setSubmitted(true);
      reset();
    } catch (e: unknown) {
      setServerError(e instanceof Error ? e.message : 'Failed to send enquiry');
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f3f7fd_0,#f8fafc_420px,#f8fafc_100%)]">
      <Navbar />

      <main className="section-padding relative overflow-x-hidden">
        <div className="container-custom">
          {/* ── Reference Contact Header ───────────────────────────────────── */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mb-11 max-w-[760px] text-center"
          >
            <p className="section-kicker mb-2">Direct Engineering &amp; Sales Support</p>
            <h1 className="text-[clamp(2rem,5vw,3.3rem)] font-extrabold leading-[1.08] tracking-[-0.05em] text-[#0F172A]">
              Get in Touch
            </h1>
            <p className="mx-auto mt-3.5 max-w-[600px] text-[clamp(0.9rem,2vw,1rem)] leading-[1.7] text-slate-600">
              Have a question or need a custom security, automation, or software solution? Send us a
              message and our team will get back to you within 24 hours.
            </p>
          </motion.div>

          {/* ── 2-Column Reference Grid (Info Cards + Form Card) ───────────── */}
          <div className="mx-auto grid max-w-[1080px] items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            {/* Left: 2x2 Info Cards (Quadrant Fan-In) */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <motion.div
                initial={{ x: -24, opacity: 0 }}
                whileInView={{ x: 0, opacity: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                className="col-span-full px-1 pb-1"
              >
                <span className="text-[0.64rem] font-extrabold uppercase tracking-[0.14em] text-brand-600">
                  CONTACT CHANNELS
                </span>
                <h2 className="mt-1 text-[1.15rem] font-extrabold tracking-[-0.025em] text-[#0F172A]">
                  Contact Information
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  Reach out directly for site assessments, product quotes, or enterprise consultations.
                </p>
              </motion.div>

              {CONTACT_CARDS.map((card, idx) => {
                const isLeft = idx % 2 === 0;
                const isTop = idx < 2;
                return (
                  <motion.div
                    key={card.title}
                    initial={{
                      x: isLeft ? -30 : 30,
                      y: isTop ? -14 : 18,
                      scale: 0.94,
                      opacity: 0,
                    }}
                    whileInView={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    whileHover={{ y: -3, transition: { duration: 0.18 } }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.52,
                      delay: idx * 0.09,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex min-w-0 items-start gap-3 rounded-[14px] border border-[#e2e8f0] bg-white p-4 shadow-[0_5px_16px_rgba(15,23,42,0.035)] transition-[border-color,box-shadow] hover:border-brand-200 hover:shadow-[0_12px_26px_rgba(15,23,42,0.08)]"
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[11px] border border-brand-100 bg-brand-50 text-[1.08rem]"
                    >
                      {card.icon}
                    </span>
                    <div className="min-w-0">
                      <h3 className="mb-1 text-xs font-extrabold text-[#0F172A]">{card.title}</h3>
                      {card.href ? (
                        <a
                          href={card.href}
                          className="mb-1 block break-words text-xs font-bold leading-snug text-brand-600 hover:underline"
                        >
                          {card.value}
                        </a>
                      ) : (
                        <p className="mb-1 text-xs font-bold leading-snug text-brand-600">
                          {card.value}
                        </p>
                      )}
                      <p className="text-[0.68rem] leading-snug text-slate-500">{card.note}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Right: Contact Form Card (Elevated Slide & Scale Reveal) */}
            <motion.div
              initial={{ x: 46, scale: 0.97, opacity: 0 }}
              whileInView={{ x: 0, scale: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-[18px] border border-[#e2e8f0] bg-white p-6 shadow-[0_16px_42px_rgba(15,23,42,0.07)] sm:p-7"
            >
              <div className="mb-5">
                <span className="text-[0.64rem] font-extrabold uppercase tracking-[0.14em] text-brand-600">
                  ENQUIRY FORM
                </span>
                <h2 className="mt-1 text-[clamp(1.2rem,2vw,1.5rem)] font-extrabold leading-[1.2] tracking-[-0.035em] text-[#0F172A]">
                  Send Us a Message
                </h2>
              </div>

              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div
                    key="contact-success"
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.96, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SuccessMessage onReset={() => setSubmitted(false)} />
                  </motion.div>
                ) : (
                  <motion.form
                    key="contact-form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    onSubmit={handleSubmit(onSubmit)}
                    className="flex flex-col gap-4"
                    noValidate
                  >
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <Input
                        label="Full Name *"
                        placeholder="Your name"
                        error={errors.name?.message}
                        {...register('name')}
                      />
                      <Input
                        label="Email *"
                        type="email"
                        placeholder="you@example.com"
                        error={errors.email?.message}
                        {...register('email')}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <Input
                        label="Phone"
                        type="tel"
                        placeholder="+91 98450 12345"
                        error={errors.phone?.message}
                        {...register('phone')}
                      />
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="serviceType"
                          className="text-xs font-bold tracking-tight text-[#344258]"
                        >
                          Service Interest
                        </label>
                        <select
                          id="serviceType"
                          {...register('serviceType')}
                          className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-[3px] focus:ring-brand-600/10"
                        >
                          <option value="">Select a service</option>
                          <option value="security-surveillance">Security &amp; Surveillance</option>
                          <option value="smart-automation">Smart Automation</option>
                          <option value="web-development">Web Development</option>
                          <option value="mobile-development">Mobile Development</option>
                          <option value="cloud-services">Cloud Services</option>
                          <option value="amc-support">Installation &amp; AMC</option>
                          <option value="consulting">IT Consulting</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <Input
                      label="Subject *"
                      placeholder="Project or site requirement"
                      error={errors.subject?.message}
                      {...register('subject')}
                    />

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="message"
                        className="text-xs font-bold tracking-tight text-[#344258]"
                      >
                        Message *
                      </label>
                      <textarea
                        id="message"
                        rows={5}
                        {...register('message')}
                        className="min-h-[130px] w-full resize-y rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-sm text-gray-900 outline-none placeholder:text-[#a0aaba] transition focus:border-brand-500 focus:bg-white focus:ring-[3px] focus:ring-brand-600/10"
                        placeholder="Tell us about your project or site requirements…"
                      />
                      {errors.message && (
                        <p className="text-xs font-medium text-red-600">{errors.message.message}</p>
                      )}
                    </div>

                    {serverError && (
                      <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {serverError}
                      </p>
                    )}

                    <Button type="submit" loading={isSubmitting} className="mt-1 w-full sm:w-auto sm:min-w-[185px]">
                      Send Message →
                    </Button>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function SuccessMessage({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="mb-3 text-4xl">✅</div>
      <h3 className="text-xl font-extrabold text-[#142039]">Message Sent!</h3>
      <p className="mt-1.5 mb-5 max-w-sm text-sm leading-relaxed text-[#64748b]">
        Thank you for reaching out. Our team will get back to you within 24 hours.
      </p>
      <Button type="button" onClick={onReset}>
        Send Another Message
      </Button>
    </div>
  );
}
