'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { enquiriesService } from '@/services/enquiries.service';
import { Button, Input } from '@/components/ui';

/**
 * ContactPage — Module 7: Enquiries (public submission form)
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

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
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
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-gradient-to-br from-teal-900 to-teal-700 py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h1 className="text-4xl font-bold md:text-5xl">Get in Touch</h1>
          <p className="mt-4 text-teal-100 text-lg">
            Have a project in mind? We&apos;d love to hear from you.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-12 lg:grid-cols-2">
          {/* Contact Info */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Contact Information</h2>
            <p className="mt-4 text-gray-600 leading-relaxed">
              Whether you&apos;re looking to build a new product, improve existing systems,
              or explore a partnership, our team is ready to help.
            </p>
            <div className="mt-8 space-y-4">
              <ContactInfo icon="📧" label="Email" value="hello@intamsolutions.com" />
              <ContactInfo icon="📞" label="Phone" value="+91 XXX XXX XXXX" />
              <ContactInfo icon="📍" label="Location" value="India" />
            </div>
          </div>

          {/* Contact Form */}
          <div className="rounded-2xl bg-white p-8 shadow-sm border border-gray-100">
            {submitted ? (
              <SuccessMessage onReset={() => setSubmitted(false)} />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Full Name *"
                    error={errors.name?.message}
                    {...register('name')}
                  />
                  <Input
                    label="Email *"
                    type="email"
                    error={errors.email?.message}
                    {...register('email')}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Phone"
                    type="tel"
                    error={errors.phone?.message}
                    {...register('phone')}
                  />
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Service Interest
                    </label>
                    <select
                      {...register('serviceType')}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="">Select a service</option>
                      <option value="web-development">Web Development</option>
                      <option value="mobile-development">Mobile Development</option>
                      <option value="cloud-services">Cloud Services</option>
                      <option value="ui-ux-design">UI/UX Design</option>
                      <option value="consulting">IT Consulting</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <Input
                  label="Subject *"
                  error={errors.subject?.message}
                  {...register('subject')}
                />
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Message *
                  </label>
                  <textarea
                    rows={5}
                    {...register('message')}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                    placeholder="Tell us about your project..."
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>
                  )}
                </div>

                {serverError && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{serverError}</p>
                )}

                <Button type="submit" loading={isSubmitting} className="w-full">
                  Send Message
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function ContactInfo({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 text-gray-700">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}

function SuccessMessage({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 text-5xl">✅</div>
      <h3 className="text-xl font-bold text-gray-900">Message Sent!</h3>
      <p className="mt-2 text-gray-600">
        Thank you for reaching out. We&apos;ll get back to you within 24 hours.
      </p>
      <button
        onClick={onReset}
        className="mt-6 rounded-lg bg-brand-600 px-6 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Send Another Message
      </button>
    </div>
  );
}
