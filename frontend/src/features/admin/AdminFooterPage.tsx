'use client';
import { useState, useEffect, useCallback } from 'react';
import { Save, RotateCcw, Plus, Trash2 } from 'lucide-react';
import {
  AdminLayout,
  LoadingState,
  ToastContainer,
  useToast,
} from '@/components/admin';
import { Button, Input } from '@/components/ui';
import { pagesService } from '@/services/pages.service';

export interface FooterNavLink {
  label: string;
  href: string;
}

export interface FooterSocialLink {
  label: string;
  href: string;
  code: string;
}

export interface FooterContentData {
  brandName: string;
  taglineLine1: string;
  taglineLine2: string;
  brandDescription: string;
  contactTitle: string;
  phone: string;
  email: string;
  address: string;
  quickLinksTitle: string;
  quickLinks: FooterNavLink[];
  companyLinksTitle: string;
  companyLinks: FooterNavLink[];
  socialLinks: FooterSocialLink[];
  copyrightText: string;
}

export const DEFAULT_FOOTER_CONTENT: FooterContentData = {
  brandName: 'INTAM SOLUTIONS',
  taglineLine1: 'Smart Security.',
  taglineLine2: 'Intelligent Automation.',
  brandDescription:
    'Providing top-tier electronic security, enterprise software, and intelligent automation solutions across residential, commercial, and industrial spaces.',
  contactTitle: 'Contact Us',
  phone: '+91 98450 12345',
  email: 'info@intamsolutions.com',
  address: 'Coimbatore, Tamil Nadu, India',
  quickLinksTitle: 'Quick Links',
  quickLinks: [
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/products' },
    { label: 'Services & AMC', href: '/services' },
    { label: 'Projects', href: '/projects' },
    { label: 'Contact', href: '/contact' },
  ],
  companyLinksTitle: 'Company & Legal',
  companyLinks: [
    { label: 'About Us', href: '/about' },
    { label: 'Careers', href: '/careers' },
    { label: 'Blog & Insights', href: '/blog' },
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
  ],
  socialLinks: [
    { label: 'LinkedIn', href: 'https://linkedin.com', code: 'in' },
    { label: 'Facebook', href: 'https://facebook.com', code: 'f' },
    { label: 'YouTube', href: 'https://youtube.com', code: '▶' },
  ],
  copyrightText: 'INTAM SOLUTIONS. All rights reserved.',
};

export function parseFooterContent(raw?: string): FooterContentData {
  if (!raw) return DEFAULT_FOOTER_CONTENT;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_FOOTER_CONTENT,
        ...parsed,
        quickLinks: Array.isArray(parsed.quickLinks)
          ? parsed.quickLinks
          : DEFAULT_FOOTER_CONTENT.quickLinks,
        companyLinks: Array.isArray(parsed.companyLinks)
          ? parsed.companyLinks
          : DEFAULT_FOOTER_CONTENT.companyLinks,
        socialLinks: Array.isArray(parsed.socialLinks)
          ? parsed.socialLinks
          : DEFAULT_FOOTER_CONTENT.socialLinks,
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return DEFAULT_FOOTER_CONTENT;
}

export default function AdminFooterPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [pageId, setPageId]   = useState<string | null>(null);
  const [content, setContent] = useState<FooterContentData>(DEFAULT_FOOTER_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

  const loadFooterPage = useCallback(async () => {
    setLoading(true);
    try {
      const page = await pagesService.getBySlug('footer');
      if (page?.id) {
        setPageId(page.id);
        setContent(parseFooterContent(page.content));
      }
    } catch {
      setPageId(null);
      setContent(DEFAULT_FOOTER_CONTENT);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFooterPage();
  }, [loadFooterPage]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      title:           content.brandName || 'INTAM SOLUTIONS Footer',
      slug:            'footer',
      metaTitle:       'Footer Configuration',
      metaDescription: content.brandDescription,
      content:         JSON.stringify(content),
    };

    try {
      if (pageId) {
        await pagesService.update(pageId, payload);
        await pagesService.publish(pageId);
      } else {
        const created = await pagesService.create(payload);
        if (created?.id) {
          setPageId(created.id);
          await pagesService.publish(created.id);
        }
      }
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('intam_footer_cache');
      }
      showToast('success', 'Footer configuration saved and published to the live website.');
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save Footer content');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Footer Content Management"
      subtitle="Manage the global footer brand text, contact details, social links, navigation columns, and copyright."
      breadcrumbs={[{ label: 'Footer Content' }]}
      actions={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setContent(DEFAULT_FOOTER_CONTENT);
              showToast('success', 'Reset form fields to default footer configuration.');
            }}
          >
            <RotateCcw size={14} /> Reset Defaults
          </Button>
          <Button type="button" size="sm" loading={saving} onClick={handleSave}>
            <Save size={14} /> Save &amp; Publish
          </Button>
        </div>
      }
    >
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {loading ? (
        <LoadingState message="Loading footer configuration…" />
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* ── Brand & Viewfinder Banner ────────────────────────────────── */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-brand-600">
              1. Brand Identity &amp; Viewfinder Headline
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Brand Name *"
                value={content.brandName}
                onChange={(e) => setContent({ ...content, brandName: e.target.value })}
                required
              />
              <Input
                label="Headline Line 1"
                value={content.taglineLine1}
                onChange={(e) => setContent({ ...content, taglineLine1: e.target.value })}
              />
              <Input
                label="Headline Line 2 (Blue Accent)"
                value={content.taglineLine2}
                onChange={(e) => setContent({ ...content, taglineLine2: e.target.value })}
              />
            </div>

            <div className="mt-4 flex flex-col gap-1.5">
              <label htmlFor="footer-brand-description" className="text-xs font-bold text-[#344258]">
                Company Description
              </label>
              <textarea
                id="footer-brand-description"
                rows={3}
                value={content.brandDescription}
                onChange={(e) => setContent({ ...content, brandDescription: e.target.value })}
                className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>
          </section>

          {/* ── Contact Details ──────────────────────────────────────────── */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-brand-600">
              2. Contact Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Contact Panel Heading"
                value={content.contactTitle}
                onChange={(e) => setContent({ ...content, contactTitle: e.target.value })}
              />
              <Input
                label="Phone Number"
                value={content.phone}
                onChange={(e) => setContent({ ...content, phone: e.target.value })}
              />
              <Input
                label="Email Address"
                type="email"
                value={content.email}
                onChange={(e) => setContent({ ...content, email: e.target.value })}
              />
              <Input
                label="Office Address"
                value={content.address}
                onChange={(e) => setContent({ ...content, address: e.target.value })}
              />
            </div>
          </section>

          {/* ── Navigation Link Columns ──────────────────────────────────── */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Quick Links */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-brand-600">
                  3. Quick Links Column
                </h2>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setContent({
                      ...content,
                      quickLinks: [...content.quickLinks, { label: 'New Link', href: '/' }],
                    })
                  }
                >
                  <Plus size={14} /> Add Link
                </Button>
              </div>
              <Input
                label="Column Title"
                value={content.quickLinksTitle}
                onChange={(e) => setContent({ ...content, quickLinksTitle: e.target.value })}
              />
              <div className="mt-4 space-y-2.5">
                {content.quickLinks.map((link, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => {
                        const next = [...content.quickLinks];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setContent({ ...content, quickLinks: next });
                      }}
                      placeholder="Label"
                      className="w-1/2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={link.href}
                      onChange={(e) => {
                        const next = [...content.quickLinks];
                        next[idx] = { ...next[idx], href: e.target.value };
                        setContent({ ...content, quickLinks: next });
                      }}
                      placeholder="/path"
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          quickLinks: content.quickLinks.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Company & Legal Links */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-brand-600">
                  4. Company &amp; Legal Column
                </h2>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setContent({
                      ...content,
                      companyLinks: [...content.companyLinks, { label: 'New Link', href: '/' }],
                    })
                  }
                >
                  <Plus size={14} /> Add Link
                </Button>
              </div>
              <Input
                label="Column Title"
                value={content.companyLinksTitle}
                onChange={(e) => setContent({ ...content, companyLinksTitle: e.target.value })}
              />
              <div className="mt-4 space-y-2.5">
                {content.companyLinks.map((link, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => {
                        const next = [...content.companyLinks];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setContent({ ...content, companyLinks: next });
                      }}
                      placeholder="Label"
                      className="w-1/2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={link.href}
                      onChange={(e) => {
                        const next = [...content.companyLinks];
                        next[idx] = { ...next[idx], href: e.target.value };
                        setContent({ ...content, companyLinks: next });
                      }}
                      placeholder="/path"
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          companyLinks: content.companyLinks.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── Social Media & Copyright ─────────────────────────────────── */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-brand-600">
              5. Social Media Links &amp; Copyright
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {content.socialLinks.map((soc, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <Input
                    label={`${soc.label} URL`}
                    value={soc.href}
                    onChange={(e) => {
                      const next = [...content.socialLinks];
                      next[idx] = { ...next[idx], href: e.target.value };
                      setContent({ ...content, socialLinks: next });
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Input
                label="Copyright Text"
                value={content.copyrightText}
                onChange={(e) => setContent({ ...content, copyrightText: e.target.value })}
              />
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save size={15} /> Save &amp; Publish Footer
            </Button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}
