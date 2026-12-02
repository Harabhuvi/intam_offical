'use client';
import { useState, useEffect, useCallback } from 'react';
import { Save, RotateCcw, Plus, Trash2 } from 'lucide-react';
import {
  AdminLayout,
  ImageUploader,
  LoadingState,
  ToastContainer,
  useToast,
} from '@/components/admin';
import { Button, Input } from '@/components/ui';
import { pagesService } from '@/services/pages.service';

export interface AboutValueItem {
  icon: string;
  title: string;
  description: string;
  tags: string[];
}

export interface AboutTeamMember {
  name: string;
  role: string;
  initials: string;
}

export interface AboutContentData {
  eyebrow: string;
  heading: string;
  highlight: string;
  introduction: string;
  storyTitle: string;
  storyParagraph1: string;
  storyParagraph2: string;
  mission: string;
  vision: string;
  heroImageUrl: string;
  values: AboutValueItem[];
  team: AboutTeamMember[];
  techStack: string[];
}

export const DEFAULT_ABOUT_CONTENT: AboutContentData = {
  eyebrow: 'About INTAM SOLUTIONS',
  heading: 'Security and automation,',
  highlight: 'thoughtfully connected',
  introduction:
    'We help homes, businesses, and industrial facilities plan and implement electronic security, enterprise software, and automation systems around the way each site works.',
  storyTitle: 'Built for Real-World Reliability',
  storyParagraph1:
    'INTAM SOLUTIONS was founded with a clear conviction: enterprise-grade security, intelligent building automation, and reliable software should work together seamlessly rather than as disconnected silos.',
  storyParagraph2:
    'Today our engineers, site specialists, and software architects deliver everything from IP surveillance, biometric access control, and smart gate automation to custom web platforms and annual maintenance contracts (AMC).',
  mission:
    'Deliver integrated electronic security, intelligent automation, and enterprise software tailored to every site’s operational needs.',
  vision:
    'Be the most trusted technology and security integration partner for residential, commercial, and industrial spaces.',
  heroImageUrl: '',
  values: [
    {
      icon: '⌖',
      title: 'Planned for Your Site',
      description:
        'We start with the people, spaces, and operating needs your security and software systems must support.',
      tags: ['Site focused', 'Practical scope'],
    },
    {
      icon: '◈',
      title: 'Connected Systems',
      description:
        'Bring security, safety, enterprise software, and automation together in a coordinated design.',
      tags: ['Integrated', 'Expandable'],
    },
    {
      icon: '↻',
      title: 'Support That Continues',
      description:
        'Get dedicated help with installation, commissioning, annual maintenance, and future upgrades.',
      tags: ['Installation', 'Ongoing care'],
    },
    {
      icon: '🔬',
      title: 'Engineering Excellence',
      description:
        'Rigorous testing, dependable hardware selection, and clean architecture on every deployment.',
      tags: ['Quality first', 'Enterprise grade'],
    },
  ],
  team: [
    { name: 'Mohammed Irfan', role: 'Founder & Lead Architect', initials: 'MI' },
    { name: 'Thouseef Ahmed', role: 'Full-Stack Engineer', initials: 'TA' },
    { name: 'Aneesa Fathima', role: 'UI/UX Designer', initials: 'AF' },
    { name: 'Nabil Rahman', role: 'Systems & DevOps Engineer', initials: 'NR' },
  ],
  techStack: [
    'Electronic Security',
    'IP Surveillance',
    'Biometric Access',
    'Smart Automation',
    'Next.js',
    'React',
    'TypeScript',
    'NestJS',
    'PostgreSQL',
    'Cloud Run',
  ],
};

export function parseAboutContent(raw?: string): AboutContentData {
  if (!raw) return DEFAULT_ABOUT_CONTENT;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_ABOUT_CONTENT,
        ...parsed,
        values: Array.isArray(parsed.values) ? parsed.values : DEFAULT_ABOUT_CONTENT.values,
        team: Array.isArray(parsed.team) ? parsed.team : DEFAULT_ABOUT_CONTENT.team,
        techStack: Array.isArray(parsed.techStack)
          ? parsed.techStack
          : DEFAULT_ABOUT_CONTENT.techStack,
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return DEFAULT_ABOUT_CONTENT;
}

export default function AdminAboutPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [pageId, setPageId] = useState<string | null>(null);
  const [content, setContent] = useState<AboutContentData>(DEFAULT_ABOUT_CONTENT);
  const [techInput, setTechInput] = useState(DEFAULT_ABOUT_CONTENT.techStack.join(', '));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAboutPage = useCallback(async () => {
    setLoading(true);
    try {
      const page = await pagesService.getBySlug('about');
      if (page?.id) {
        setPageId(page.id);
        const parsed = parseAboutContent(page.content);
        setContent(parsed);
        setTechInput(parsed.techStack.join(', '));
      }
    } catch {
      // Not created in DB yet — use default template
      setPageId(null);
      setContent(DEFAULT_ABOUT_CONTENT);
      setTechInput(DEFAULT_ABOUT_CONTENT.techStack.join(', '));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAboutPage();
  }, [loadAboutPage]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const updatedContent: AboutContentData = {
      ...content,
      techStack: techInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const payload = {
      title: `${updatedContent.heading} ${updatedContent.highlight}`.trim(),
      slug: 'about',
      metaTitle: 'About Us | INTAM SOLUTIONS',
      metaDescription: updatedContent.introduction,
      content: JSON.stringify(updatedContent),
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
      setContent(updatedContent);
      showToast('success', 'About Us page saved and published to the live website.');
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save About Us content');
    } finally {
      setSaving(false);
    }
  };

  const updateValueItem = (idx: number, field: keyof AboutValueItem, val: string) => {
    const next = [...content.values];
    if (field === 'tags') {
      next[idx] = {
        ...next[idx],
        tags: val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
    } else {
      next[idx] = { ...next[idx], [field]: val };
    }
    setContent({ ...content, values: next });
  };

  return (
    <AdminLayout
      title="About Us Content Management"
      subtitle="Edit the heading, introduction, story, mission, vision, core values, and leadership team for `/about`."
      breadcrumbs={[{ label: 'About Us' }]}
      actions={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setContent(DEFAULT_ABOUT_CONTENT);
              setTechInput(DEFAULT_ABOUT_CONTENT.techStack.join(', '));
              showToast('success', 'Reset form fields to default template.');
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
        <LoadingState message="Loading About Us configuration…" />
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* ── Hero Section ─────────────────────────────────────────────── */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-brand-600">
              1. Hero &amp; Introduction
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Eyebrow Kicker"
                value={content.eyebrow}
                onChange={(e) => setContent({ ...content, eyebrow: e.target.value })}
              />
              <Input
                label="Page Heading *"
                value={content.heading}
                onChange={(e) => setContent({ ...content, heading: e.target.value })}
                required
              />
              <Input
                label="Highlighted Heading Accent"
                value={content.highlight}
                onChange={(e) => setContent({ ...content, highlight: e.target.value })}
              />
            </div>

            <div className="mt-4 flex flex-col gap-1.5">
              <label htmlFor="about-introduction" className="text-xs font-bold text-[#344258]">
                Introduction Paragraph *
              </label>
              <textarea
                id="about-introduction"
                rows={3}
                value={content.introduction}
                onChange={(e) => setContent({ ...content, introduction: e.target.value })}
                className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            <div className="mt-4">
              <ImageUploader
                label="Hero Background Image (optional)"
                value={content.heroImageUrl}
                onChange={(url) => setContent({ ...content, heroImageUrl: url })}
                folder="about"
              />
            </div>
          </section>

          {/* ── Company Story, Mission & Vision ──────────────────────────── */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-brand-600">
              2. Company Story, Mission &amp; Vision
            </h2>

            <Input
              label="Story Section Heading"
              value={content.storyTitle}
              onChange={(e) => setContent({ ...content, storyTitle: e.target.value })}
            />

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="about-story-p1" className="text-xs font-bold text-[#344258]">
                  Story Paragraph 1
                </label>
                <textarea
                  id="about-story-p1"
                  rows={4}
                  value={content.storyParagraph1}
                  onChange={(e) => setContent({ ...content, storyParagraph1: e.target.value })}
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="about-story-p2" className="text-xs font-bold text-[#344258]">
                  Story Paragraph 2
                </label>
                <textarea
                  id="about-story-p2"
                  rows={4}
                  value={content.storyParagraph2}
                  onChange={(e) => setContent({ ...content, storyParagraph2: e.target.value })}
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="about-mission" className="text-xs font-bold text-[#344258]">
                  Our Mission
                </label>
                <textarea
                  id="about-mission"
                  rows={3}
                  value={content.mission}
                  onChange={(e) => setContent({ ...content, mission: e.target.value })}
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="about-vision" className="text-xs font-bold text-[#344258]">
                  Our Vision
                </label>
                <textarea
                  id="about-vision"
                  rows={3}
                  value={content.vision}
                  onChange={(e) => setContent({ ...content, vision: e.target.value })}
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-4">
              <Input
                label="Capabilities & Technology Stack Chips (comma-separated)"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
              />
            </div>
          </section>

          {/* ── Core Values ──────────────────────────────────────────────── */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-brand-600">
                3. Core Values &amp; Guiding Principles
              </h2>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setContent({
                    ...content,
                    values: [
                      ...content.values,
                      {
                        icon: '◈',
                        title: 'New Value',
                        description: 'Describe this guiding principle.',
                        tags: ['Integrated'],
                      },
                    ],
                  })
                }
              >
                <Plus size={14} /> Add Value Card
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {content.values.map((val, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-500">
                      Value Card #{idx + 1}
                    </span>
                    {content.values.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setContent({
                            ...content,
                            values: content.values.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs font-bold text-red-600 hover:underline"
                      >
                        <Trash2 size={13} className="inline" /> Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <Input
                      label="Icon"
                      value={val.icon}
                      onChange={(e) => updateValueItem(idx, 'icon', e.target.value)}
                    />
                    <div className="col-span-2">
                      <Input
                        label="Title"
                        value={val.title}
                        onChange={(e) => updateValueItem(idx, 'title', e.target.value)}
                      />
                    </div>
                  </div>
                  <Input
                    label="Description"
                    value={val.description}
                    onChange={(e) => updateValueItem(idx, 'description', e.target.value)}
                  />
                  <Input
                    label="Tags (comma-separated)"
                    value={val.tags.join(', ')}
                    onChange={(e) => updateValueItem(idx, 'tags', e.target.value)}
                  />
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save size={15} /> Save &amp; Publish About Us
            </Button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}
