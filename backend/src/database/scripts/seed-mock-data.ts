#!/usr/bin/env ts-node
/**
 * seed-mock-data.ts — Unified, idempotent database seeder for INTAM SOLUTIONS.
 *
 * Usage:
 *   npm run db:seed:mock
 *
 * Seeds all showcase & admin data in a single script:
 *   1. Admin user (when ADMIN_PASSWORD is set in .env)
 *   2. 6 Products
 *   3. 6 Services
 *   4. CMS Pages (1 About page + 1 Footer page + 5 Blog articles)
 *   5. 5 Career postings
 *   6. 3 Featured Projects
 *   7. 4 Sample Client Enquiries
 *
 * Safe to run multiple times — uses upserts / existence checks without duplicating rows.
 */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

// ── 1. Products ──────────────────────────────────────────────────────────────

interface SeedProduct {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  features: string[];
  imageUrl: string;
  sortOrder: number;
  status: 'published';
}

const PRODUCTS: SeedProduct[] = [
  {
    name: 'INTAM VisionPro 4K ColorVu AI NVR Kit',
    slug: 'intam-visionpro-4k-colorvu-nvr',
    shortDescription:
      '8MP full-color night surveillance cameras paired with an AI perimeter NVR for 24/7 zero-blind-spot visibility.',
    description:
      'Engineered for commercial campuses, warehouses, and gated residences, the INTAM VisionPro 4K ColorVu suite delivers crisp full-color video even in 0.0005 lux near-darkness.\n\nBuilt-in deep-learning analytics distinguish human and vehicle movement from rain, foliage, or stray animals—eliminating false alarms while indexing footage for instant playback via mobile and desktop.',
    features: [
      '8MP 4K Ultra-HD sensors with F1.0 warm-light ColorVu optics',
      'AI human & vehicle perimeter classification with instant push alerts',
      '130 dB True WDR for harsh gate glare and backlit loading bays',
      'H.265+ smart compression with dual-SATA RAID NVR redundancy',
      'IP67 weatherproof & IK10 vandal-resistant metal housing',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=1200&q=80',
    sortOrder: 1,
    status: 'published',
  },
  {
    name: 'INTAM BioGate Face & Palm Access Terminal',
    slug: 'intam-biogate-face-palm-terminal',
    shortDescription:
      'Sub-0.3s touchless dual-IR facial, palm vein, and encrypted Mifare DESFire access & time-attendance terminal.',
    description:
      'Replace shared passcodes and manual visitor registers with hygienic, high-throughput biometric verification. INTAM BioGate combines anti-spoofing dual-lens IR facial recognition with contactless palm-vein scanning and encrypted smart-card support.\n\nIntegrates directly with electromagnetic locks, turnstiles, fire-alarm emergency release relays, and cloud HRMS/payroll attendance APIs.',
    features: [
      '0.25-second touchless facial & palm-vein verification (up to 50,000 templates)',
      'Live liveness anti-spoofing against printed photos, videos, and masks',
      'OSDP v2 encrypted RS-485, Wiegand, TCP/IP & Wi-Fi connectivity',
      'Automatic fire-panel fail-safe unlock & tamper alarm relay',
      'Real-time attendance sync with ERP, HRMS & INTAM CommandHub',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80',
    sortOrder: 2,
    status: 'published',
  },
  {
    name: 'INTAM AutoSlide 1500 Heavy-Duty Gate Automation',
    slug: 'intam-autoslide-1500-gate-motor',
    shortDescription:
      'Brushless DC motorized sliding gate & boom barrier drive with ANPR camera trigger, safety photocells, and app control.',
    description:
      'Designed for continuous duty cycles at industrial plants, apartment entrances, and logistics parks, INTAM AutoSlide 1500 handles gates up to 1,500 kg with smooth soft-start/soft-stop torque control.\n\nSupports RFID windshield tags, ANPR license-plate whitelisting, guardhouse push-buttons, and encrypted mobile app opening with battery backup during grid outages.',
    features: [
      '24V Brushless DC continuous-duty motor rated up to 1,500 kg gate leaf',
      'Dual infrared safety photocells & obstacle auto-reverse protection',
      'Seamless integration with long-range UHF RFID & ANPR cameras',
      'Integrated lithium backup battery for uninterrupted power-cut operation',
      'Mobile app remote control with timestamped vehicle entry logs',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80',
    sortOrder: 3,
    status: 'published',
  },
  {
    name: 'INTAM SafeSense Addressable Fire & Intrusion Panel',
    slug: 'intam-safesense-fire-intrusion-panel',
    shortDescription:
      'Intelligent dual-loop smoke, heat, gas, and perimeter intrusion control panel with GSM/IP cloud alerting.',
    description:
      'Protect life and critical infrastructure with pinpoint zone diagnostics. INTAM SafeSense unifies photoelectric smoke detectors, rate-of-rise thermal sensors, beam detectors, and magnetic shutter contacts on a supervised addressable loop.\n\nDuring an incident, the panel triggers zoned voice evacuation sirens, unlocks access-controlled exits, and dispatches instant SMS/app notifications to facility managers.',
    features: [
      'Up to 250 addressable smoke, heat, gas & intrusion points per loop',
      'Pinpoint sensor dirtiness & fault pre-warning diagnostics',
      'Automated interlock with access control doors, elevators & HVAC',
      'Redundant Ethernet + 4G GSM communicator for instant mobile alerts',
      'EN54 / NFPA-aligned event log memory (10,000+ timestamped events)',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=1200&q=80',
    sortOrder: 4,
    status: 'published',
  },
  {
    name: 'INTAM NetCore 24-Port Industrial Managed PoE++ Switch',
    slug: 'intam-netcore-24-industrial-poe-switch',
    shortDescription:
      '370W Layer-2+ Gigabit PoE++ rack switch with 250m extended CCTV mode, AI PoE watchdog, and 6KV surge immunity.',
    description:
      'Surveillance and biometric uptime depends on rock-solid network power. INTAM NetCore delivers 24 Gigabit 802.3af/at/bt PoE+ ports plus 4 × 10G SFP+ fiber uplinks for campus backbone aggregation.\n\nIts hardware AI PoE Watchdog automatically detects frozen IP cameras and power-cycles the individual port without technician intervention.',
    features: [
      '24 × Gigabit PoE+/PoE++ ports (370W budget) + 4 × 10G SFP+ fiber uplinks',
      'Automated PoE Watchdog auto-reboots unresponsive cameras 24/7',
      'One-touch VLAN isolation & 250m long-range CCTV transmission mode',
      '6KV lightning & ESD surge protection engineered for Indian power grids',
      'SNMP v3, RSTP ring redundancy & cloud topology telemetry',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1200&q=80',
    sortOrder: 5,
    status: 'published',
  },
  {
    name: 'INTAM CommandHub Unified Site & AMC Platform',
    slug: 'intam-commandhub-site-suite',
    shortDescription:
      'Enterprise web & mobile command center unifying multi-site CCTV health, biometric attendance, visitor passes, and AMC SLAs.',
    description:
      'Built in-house on NestJS, Next.js, and PostgreSQL, INTAM CommandHub eliminates fragmented vendor apps across multi-branch organizations.\n\nOperations teams get a single glass pane to monitor camera/NVR online health, approve QR visitor gate passes, export automated payroll shifts, and track preventive Annual Maintenance Contract (AMC) tickets.',
    features: [
      'Live multi-branch NVR, camera & controller heartbeat monitoring',
      'Digital QR visitor management with host WhatsApp/email approval',
      'Automated biometric shift, overtime & payroll CSV/API connectors',
      'Built-in AMC preventive checklist & SLA ticket escalation workflow',
      'Role-based access control (RBAC) with full audit trail encryption',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    sortOrder: 6,
    status: 'published',
  },
];

// ── 2. Services ──────────────────────────────────────────────────────────────

interface SeedService {
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  status: 'active';
}

const SERVICES: SeedService[] = [
  {
    name: 'IP Video Surveillance & Central Monitoring',
    slug: 'ip-video-surveillance-monitoring',
    description:
      'End-to-end optical coverage design, PoE/fiber backbone cabling, 4K ColorVu/ANPR camera installation, and NVR storage sizing (30–180 days retention).\n\nDeliverables include CAD camera placement maps, blind-spot elimination audits, mobile/VMS remote viewing setup, and encrypted multi-branch central monitoring.',
    icon: 'ShieldCheck',
    sortOrder: 1,
    status: 'active',
  },
  {
    name: 'Biometric Access Control & Time Attendance',
    slug: 'biometric-access-time-attendance',
    description:
      'Turnkey deployment of facial recognition, palm-vein, fingerprint, and smart-card readers across server rooms, offices, turnstiles, and factory floors.\n\nIncludes fail-safe electromagnetic/drop-bolt locking, fire-alarm break-glass interlocks, multi-shift attendance rules, and direct HRMS/ERP payroll integration.',
    icon: 'Cpu',
    sortOrder: 2,
    status: 'active',
  },
  {
    name: 'Smart Gate, Boom Barrier & Building Automation',
    slug: 'smart-gate-building-automation',
    description:
      'Automated entry and facility control for commercial complexes, gated communities, and industrial logistics yards.\n\nWe engineer motorized sliding/swing gates, high-speed toll boom barriers, UHF/ANPR vehicle whitelisting, video door phones, and scheduled perimeter lighting.',
    icon: 'Building2',
    sortOrder: 3,
    status: 'active',
  },
  {
    name: 'Structured Cabling & Enterprise PoE Networking',
    slug: 'structured-cabling-poe-networking',
    description:
      'Standards-compliant Cat6/Cat6A copper cabling, armored outdoor optical fiber splicing, rack dressing, and managed PoE+ switching.\n\nEvery link is Fluke/OTDR tested, machine-labeled, and segmented onto dedicated security VLANs for uninterrupted video and data throughput.',
    icon: 'Network',
    sortOrder: 4,
    status: 'active',
  },
  {
    name: 'Custom Enterprise Web & IoT Software Engineering',
    slug: 'enterprise-web-iot-software',
    description:
      'Full-stack web platforms, custom ERP workflows, visitor management portals, and IIoT telemetry dashboards built with Next.js, NestJS, and PostgreSQL.\n\nWe bridge on-site hardware controllers with cloud APIs so leadership gets actionable operational visibility from any device.',
    icon: 'Code2',
    sortOrder: 5,
    status: 'active',
  },
  {
    name: 'Preventive Annual Maintenance Contracts (AMC)',
    slug: 'preventive-amc-lifecycle-support',
    description:
      'Comprehensive & non-comprehensive AMC plans covering quarterly preventive health audits, camera lens & IR cleaning, HDD SMART diagnostics, firmware patching, and priority on-site SLA dispatch.\n\nWe also take over and rehabilitate legacy multi-vendor CCTV and access installations.',
    icon: 'Wrench',
    sortOrder: 6,
    status: 'active',
  },
];

// ── 3. CMS Pages (About + Footer + Blog Articles) ────────────────────────────

interface SeedPage {
  title: string;
  slug: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
  status: 'published';
  publishedAt: string;
}

const PAGES: SeedPage[] = [
  {
    title: 'About INTAM SOLUTIONS',
    slug: 'about',
    content: JSON.stringify({
      eyebrow: 'About INTAM SOLUTIONS',
      heading: 'Security, automation & software,',
      highlight: 'engineered as one system',
      introduction:
        'We partner with commercial campuses, industrial facilities, and modern residences to design, install, and maintain electronic security, smart automation, and custom enterprise software around how each site actually operates.',
      storyTitle: 'Built for Real-World Site Reliability',
      storyParagraph1:
        'INTAM SOLUTIONS was founded to bridge a gap we saw on site after site: organizations were forced to juggle separate vendors for CCTV, biometric access, gate automation, networking, and operational software—leaving blind spots and finger-pointing whenever systems needed to work together.',
      storyParagraph2:
        'Today, our multidisciplinary team of field security engineers, network specialists, and full-stack software developers delivers cohesive turnkey deployments backed by disciplined documentation and responsive Annual Maintenance Contracts (AMC).',
      mission:
        'Deliver dependable, vendor-neutral electronic security, intelligent building automation, and tailored enterprise software with single-point engineering accountability.',
      vision:
        'Be South India’s most trusted engineering partner for connected, safe, and effortlessly managed residential, commercial, and industrial spaces.',
      heroImageUrl:
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80',
      values: [
        {
          icon: '⌖',
          title: 'Site-First Engineering',
          description:
            'Every recommendation starts with an honest survey of your floor plan, lighting conditions, choke points, and daily people flow.',
          tags: ['Blueprint Audits', 'Zero Blind Spots'],
        },
        {
          icon: '◈',
          title: 'Connected Architecture',
          description:
            'Surveillance, biometrics, fire safety, motorized gates, and cloud dashboards are designed to interoperate seamlessly.',
          tags: ['Unified Control', 'Vendor Neutral'],
        },
        {
          icon: '↻',
          title: 'Lifecycle AMC Care',
          description:
            'Installation is only day one—quarterly preventive checks, firmware hardening, and priority SLA dispatch keep uptime high.',
          tags: ['Quarterly Audits', 'Rapid SLA'],
        },
        {
          icon: '⚡',
          title: 'Clean Craftsmanship',
          description:
            'Labeled Cat6/fiber terminations, surge-protected racks, and well-tested TypeScript/PostgreSQL software built to last.',
          tags: ['ISO-Aligned', 'Enterprise Grade'],
        },
      ],
      team: [
        { name: 'Mohammed Irfan', role: 'Founder & Lead Systems Architect', initials: 'MI' },
        { name: 'Thouseef Ahmed', role: 'Principal Full-Stack Engineer', initials: 'TA' },
        { name: 'Aneesa Fathima', role: 'Product UI/UX & Client Operations', initials: 'AF' },
        { name: 'Nabil Rahman', role: 'Network, Cloud & DevOps Lead', initials: 'NR' },
        { name: 'Karthik Subramanian', role: 'Head of Field Security & AMC', initials: 'KS' },
        { name: 'Divya Krishnan', role: 'Automation & Embedded IoT Specialist', initials: 'DK' },
      ],
      techStack: [
        '4K ColorVu IP CCTV',
        'OSDP Biometric Access',
        'ANPR & Gate Automation',
        'Addressable Fire Panels',
        'Industrial PoE++ & Fiber',
        'Next.js 14',
        'React & TypeScript',
        'NestJS Microservices',
        'PostgreSQL',
        'Docker & Cloud Run',
        'IIoT Edge Telemetry',
        '24/7 Preventive AMC',
      ],
    }),
    metaTitle: 'About INTAM SOLUTIONS — Security, Automation & Enterprise Software',
    metaDescription:
      'Learn how INTAM SOLUTIONS engineers integrated electronic security, smart building automation, and custom enterprise software with 24/7 AMC support.',
    status: 'published',
    publishedAt: '2026-10-01T00:00:00.000Z',
  },
  {
    title: 'Global Site Footer',
    slug: 'footer',
    content: JSON.stringify({
      brandName: 'INTAM SOLUTIONS',
      taglineLine1: 'Smart Security.',
      taglineLine2: 'Intelligent Automation.',
      brandDescription:
        'Providing top-tier electronic security, enterprise software, and intelligent automation solutions across residential, commercial, and industrial spaces.',
      contactTitle: 'Speak With an Engineering Specialist',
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
    }),
    metaTitle: 'INTAM SOLUTIONS Footer Configuration',
    metaDescription: 'Managed contact details, navigation links, and social profiles for INTAM SOLUTIONS.',
    status: 'published',
    publishedAt: '2026-10-01T00:00:00.000Z',
  },
  {
    title: 'Designing Zero-Blind-Spot IP CCTV Architectures for Industrial Campuses',
    slug: 'designing-zero-blind-spot-ip-cctv-campuses',
    content: JSON.stringify({
      category: 'Electronic Security',
      tags: ['IP CCTV', 'Site Survey', 'ColorVu', 'Network Design', 'Industrial Security'],
      author: 'Mohammed Irfan · Lead Systems Architect',
      readTime: '6 min read',
      featuredImage:
        'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=1400&q=80',
      excerpt:
        'Buying high-megapixel cameras alone rarely prevents blind spots. Learn how field engineers balance focal length, DORI pixel density, 130 dB WDR, and fiber PoE rings.',
      body: [
        'When industrial facilities upgrade from legacy analog DVRs to IP surveillance, the most common mistake is swapping cameras one-for-one without re-evaluating lens geometry and lighting.',
        '1. Engineer Around DORI (Detect, Observe, Recognize, Identify)\nA wide 2.8 mm lens over a 25-meter loading bay gives situational awareness, but plates and faces blur beyond 6 meters. Pairing wide perimeter overview cameras with 6 mm or varifocal 2.8–12 mm choke-point lenses guarantees forensic clarity where vehicles and personnel actually pass.',
        '2. Solve Gate Glare & Zero-Lux Perimeters\nEntry gates face oncoming headlights at night and harsh sun reflection by day. Selecting 120–130 dB True WDR sensors for gates and F1.0 ColorVu / Starlight optics along boundary walls preserves color evidence—such as vehicle paint and clothing—around the clock.',
        '3. Segment the Network & Size Storage Honestly\nSurveillance streams should always run on an isolated VLAN powered by surge-protected PoE+ switches, with outdoor spans over 90 meters terminated on armored single-mode fiber. Size NVR storage using H.265+ bitrates with a 20% safety buffer and S.M.A.R.T. disk health alerts so footage is never missing during an audit.',
      ].join('\n\n'),
    }),
    metaTitle: 'Zero-Blind-Spot IP CCTV Campus Design Guide | INTAM SOLUTIONS',
    metaDescription:
      'A practical engineering checklist covering DORI pixel density, harsh gate WDR lighting, fiber ring backbones, and RAID NVR retention calculations.',
    status: 'published',
    publishedAt: '2026-11-24T09:00:00.000Z',
  },
  {
    title: 'Touchless Biometrics vs. RFID Credentials: Modernizing Facility Access',
    slug: 'touchless-biometrics-vs-mobile-credentials',
    content: JSON.stringify({
      category: 'Electronic Security',
      tags: ['Biometrics', 'Access Control', 'OSDP', 'Time Attendance', 'Zero Trust'],
      author: 'Nabil Rahman · Systems & DevOps Engineer',
      readTime: '5 min read',
      featuredImage:
        'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1400&q=80',
      excerpt:
        'Legacy 125 kHz proximity cards can be cloned in seconds, and wet or dusty fingers slow shift changes. Here is how multi-modal terminals solve both security and speed.',
      body: [
        'Shift bottlenecks and tailgating at office or factory entrances usually trace back to outdated reader hardware.',
        'Why Legacy Proximity Cards Fail Security Audits\nUnencrypted 125 kHz RFID cards transmit a static badge number that handheld cloners can duplicate effortlessly—and cards are frequently loaned between coworkers.',
        'Dual-IR Facial + Palm Vein + Mifare DESFire\nModern multi-modal terminals combine live infrared depth anti-spoofing with contactless palm-vein recognition in under 0.3 seconds, even when staff wear helmets, glasses, or gloves. For contractor badges, upgrading from Wiegand + 125 kHz to OSDP v2 + 13.56 MHz Mifare DESFire EV3 closes physical wire-tapping and card-cloning vectors.',
        'Critical Safety Interlocks\nEvery access-controlled door must include an emergency break-glass call point in series with the lock power and a dry-contact relay from the Fire Alarm Control Panel (FACP) so all egress routes unlock automatically during an evacuation.',
      ].join('\n\n'),
    }),
    metaTitle: 'Touchless Biometrics vs RFID Access Control | INTAM SOLUTIONS',
    metaDescription:
      'Comparing dual-IR facial recognition, palm-vein terminals, and OSDP encrypted smart cards for high-throughput offices and cleanrooms.',
    status: 'published',
    publishedAt: '2026-11-18T10:30:00.000Z',
  },
  {
    title: 'Integrating ANPR Cameras with Motorized Boom Barriers & Visitor Workflows',
    slug: 'integrating-anpr-motorized-boom-barriers',
    content: JSON.stringify({
      category: 'Smart Automation',
      tags: ['Gate Automation', 'ANPR', 'Boom Barriers', 'Visitor Management'],
      author: 'Mohammed Irfan · Lead Systems Architect',
      readTime: '5 min read',
      featuredImage:
        'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1400&q=80',
      excerpt:
        'Manual paper gate registers slow logistics trucks and frustrate residents. Discover how dual-verification ANPR + UHF automation cuts entry time to under 2 seconds.',
      body: [
        'Vehicle entry lanes are the frontline of perimeter security—yet many facilities still rely on handwritten ledgers that are illegible in the rain and impossible to audit.',
        '1. Lane Geometry & Shutter Tuning\nReliable Automatic Number Plate Recognition (ANPR) requires mounting a dedicated capture camera within a 15–25 degree horizontal angle of the approach lane, paired with a loop detector or radar trigger and motorized barrier.',
        '2. Dual-Factor Fleet & Resident Whitelisting\nCombining ANPR plate matching with encrypted windshield UHF tags ensures instant hands-free opening for authorized vehicles while holding unknown plates for guardhouse or QR visitor verification.',
        '3. Safety First on Every Cycle\nDual infrared safety photocells and loop sensors prevent barrier arms or heavy sliding gates from closing while a vehicle or pedestrian is in the transit zone.',
      ].join('\n\n'),
    }),
    metaTitle: 'ANPR Camera & Boom Barrier Integration | INTAM SOLUTIONS',
    metaDescription:
      'How automated license plate recognition, UHF tags, and digital QR visitor passes eliminate gate queues at commercial and residential complexes.',
    status: 'published',
    publishedAt: '2026-11-10T08:45:00.000Z',
  },
  {
    title: 'Why Preventive AMC Cuts Security Hardware Downtime by Over 70%',
    slug: 'preventive-amc-cuts-security-downtime',
    content: JSON.stringify({
      category: 'Smart Automation',
      tags: ['AMC', 'Preventive Maintenance', 'SLA', 'Uptime'],
      author: 'Aneesa Fathima · Client Experience & Operations',
      readTime: '4 min read',
      featuredImage:
        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1400&q=80',
      excerpt:
        'The worst moment to discover a failed surveillance hard drive or corroded PoE connector is right after an incident. See what a disciplined quarterly AMC covers.',
      body: [
        'Electronic security systems run 24 hours a day, 365 days a year—often in dusty warehouses, humid coastal air, and high-heat server closets.',
        'The Hidden Causes of Silent Failure\n• NVR surveillance drives degrading without active S.M.A.R.T. email alerts\n• Moisture ingress in unsealed outdoor junction boxes corroding PoE pins\n• Backup batteries in fire panels and gate motors losing charge capacity after 24 months\n• Dust and cobwebs reflecting IR night-vision LEDs into whiteout glare',
        'Our Quarterly AMC Protocol\nEvery INTAM preventive visit audits recording retention days, verifies NTP clock accuracy across all NVRs and biometric terminals, tests emergency lock release relays, cleans optical domes, and delivers a signed health scorecard to management.',
      ].join('\n\n'),
    }),
    metaTitle: 'Preventive Security AMC Best Practices | INTAM SOLUTIONS',
    metaDescription:
      'Silent NVR hard-drive failures, oxidized RJ45 connectors, and spiderwebs over IR LEDs cause most security blind spots—here is our quarterly AMC checklist.',
    status: 'published',
    publishedAt: '2026-10-29T11:15:00.000Z',
  },
  {
    title: 'Unifying Multi-Branch Site Telemetry with NestJS, PostgreSQL & Edge IoT',
    slug: 'unifying-multi-branch-telemetry-nestjs-iot',
    content: JSON.stringify({
      category: 'Enterprise Software',
      tags: ['NestJS', 'PostgreSQL', 'Next.js', 'IoT Architecture', 'Dashboards'],
      author: 'Thouseef Ahmed · Senior Full-Stack Engineer',
      readTime: '7 min read',
      featuredImage:
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=80',
      excerpt:
        'When an enterprise scales from one facility to twenty, jumping between isolated device IPs breaks down. Here is how we architect centralized command portals.',
      body: [
        'Physical security hardware generates rich operational telemetry—door events, attendance punches, camera online states, and alarm triggers—that rarely reaches business decision-makers in a usable format.',
        '1. Edge Buffering & Resilient Sync\nBranch offices experience ISP blips. Lightweight edge agents queue biometric punches and device heartbeats locally, syncing idempotently over TLS to our NestJS API once connectivity resumes.',
        '2. Indexing Time-Series & JSONB Payloads in PostgreSQL\nBy combining composite B-tree indexes on (status, createdAt DESC) with GIN-indexed JSONB metadata columns, multi-branch dashboards render sub-50ms health summaries without full-table scans.',
        '3. Defense-in-Depth RBAC\nRegional facility managers see only their assigned branches, HR exports verified shift logs, and security admins receive instant webhook/email escalations when critical hardware drops offline.',
      ].join('\n\n'),
    }),
    metaTitle: 'Enterprise Site Telemetry with NestJS & PostgreSQL | INTAM SOLUTIONS',
    metaDescription:
      'Architectural patterns for aggregating NVR heartbeats, biometric attendance streams, and alarm events into a fast, role-secured web dashboard.',
    status: 'published',
    publishedAt: '2026-10-18T14:00:00.000Z',
  },
];

// ── 4. Careers ───────────────────────────────────────────────────────────────

interface SeedCareer {
  title: string;
  department: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'remote';
  description: string;
  requirements: string[];
  salary: string;
  isRemote: boolean;
  status: 'active';
}

const CAREERS: SeedCareer[] = [
  {
    title: 'Senior Electronic Security & CCTV Project Engineer',
    department: 'Field Engineering',
    location: 'Coimbatore, Tamil Nadu',
    type: 'full-time',
    description:
      'Lead end-to-end site surveys, camera & access-control architecture, structured cabling supervision, and NVR/VMS commissioning across industrial and commercial client sites.',
    requirements: [
      '3+ years deploying IP CCTV (Hikvision/Dahua/Axis), NVRs, and PoE+ VLAN networks',
      'Hands-on expertise with biometric access panels (Wiegand/OSDP), EM locks, and turnstiles',
      'Ability to read AutoCAD floor plans, prepare BOQs, and lead 4–6 field technicians',
      'Strong troubleshooting skills with Fluke cable testers, fiber media converters, and VLANs',
    ],
    salary: '₹6.5L – ₹9.5L LPA',
    isRemote: false,
    status: 'active',
  },
  {
    title: 'Full-Stack Software Engineer (Next.js & NestJS)',
    department: 'Software Engineering',
    location: 'Coimbatore / Hybrid',
    type: 'full-time',
    description:
      'Architect and ship customer-facing enterprise web portals, IoT site health dashboards, visitor management workflows, and ERP integrations on our TypeScript monorepo.',
    requirements: [
      '2–5 years building production apps with React 18, Next.js App Router, and TypeScript',
      'Strong backend fundamentals in NestJS, TypeORM, REST APIs, and PostgreSQL indexing',
      'Experience with JWT RBAC security, automated Jest/Playwright testing, and Docker',
      'Bonus: familiarity with MQTT, WebSockets, or hardware webhook integrations',
    ],
    salary: '₹8.0L – ₹13.0L LPA',
    isRemote: true,
    status: 'active',
  },
  {
    title: 'Smart Gate & Building Automation Specialist',
    department: 'Automation & IoT',
    location: 'Chennai, Tamil Nadu',
    type: 'full-time',
    description:
      'Install, calibrate, and commission motorized sliding/swing gates, high-speed boom barriers, UHF long-range readers, ANPR triggers, and smart lighting controllers.',
    requirements: [
      '2+ years hands-on experience with sliding gate motors, boom barriers, and safety photocells',
      'Solid understanding of AC/DC control boards, relay logic, loop detectors, and UPS backups',
      'Experience integrating RFID/ANPR controllers with barrier dry-contact inputs',
      'Valid two/four-wheeler license and commitment to on-site electrical safety standards',
    ],
    salary: '₹4.5L – ₹6.8L LPA',
    isRemote: false,
    status: 'active',
  },
  {
    title: 'Cloud & IIoT Systems Integration Architect',
    department: 'Software Engineering',
    location: 'Remote (India)',
    type: 'remote',
    description:
      'Design resilient edge-to-cloud telemetry pipelines connecting multi-branch NVR clusters, biometric attendance controllers, and alarm panels to INTAM CommandHub.',
    requirements: [
      '5+ years in distributed backend systems, Node.js/TypeScript, PostgreSQL, and cloud infra',
      'Deep experience with device protocols (ONVIF, ISAPI, OSDP, MQTT, or Modbus/TCP)',
      'Track record of designing multi-tenant RBAC, observability, and zero-downtime CI/CD',
      'Clear architectural writing and ability to mentor full-stack & field engineers',
    ],
    salary: '₹14.0L – ₹20.0L LPA',
    isRemote: true,
    status: 'active',
  },
  {
    title: 'AMC Operations & Technical Support Coordinator',
    department: 'Operations & AMC',
    location: 'Coimbatore, Tamil Nadu',
    type: 'contract',
    description:
      'Coordinate quarterly preventive maintenance schedules, remote NVR health diagnostics, technician dispatch SLAs, and client AMC renewal reports.',
    requirements: [
      '1–3 years coordinating technical field support, IT helpdesk, or security AMC contracts',
      'Working familiarity with CCTV VMS clients, remote health checks, and ticket tracking',
      'Clear communication in English and Tamil with strong documentation discipline',
      'Proficiency in spreadsheets, SLA reporting, and spare-inventory coordination',
    ],
    salary: '₹3.6L – ₹5.0L LPA',
    isRemote: false,
    status: 'active',
  },
];

// ── 5. Featured Projects ─────────────────────────────────────────────────────

interface SeedProject {
  title: string;
  slug: string;
  client: string;
  description: string;
  technologies: string[];
  imageUrl: string;
  status: 'published';
  isFeatured: boolean;
  startDate: string;
  endDate: string;
}

const PROJECTS: SeedProject[] = [
  {
    title: 'Apex Precision Industrial Park — 140-Camera 4K AI Perimeter & ANPR',
    slug: 'apex-industrial-park-ai-surveillance-anpr',
    client: 'Apex Precision Manufacturing Pvt. Ltd.',
    description:
      'Engineered a fiber-ring campus surveillance and automated logistics gate system spanning 18 acres, integrating 140 ColorVu 4K cameras, dual ANPR boom barriers, and redundant RAID-6 NVRs.',
    technologies: [
      '4K ColorVu CCTV',
      'Armored Fiber Ring',
      'ANPR Boom Barriers',
      'Industrial PoE++',
      'Central VMS',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
    status: 'published',
    isFeatured: true,
    startDate: '2026-04-01T00:00:00.000Z',
    endDate: '2026-06-15T00:00:00.000Z',
  },
  {
    title: 'MedCore Multi-Specialty Hospital — Touchless Biometric & Fire Interlock',
    slug: 'medcore-hospital-touchless-biometrics-safety',
    client: 'MedCore Healthcare Group',
    description:
      'Deployed hygienic touchless facial/palm access across ICUs, pharmacies, and server rooms for 900+ clinical staff, interlocked with addressable fire panels and automated HRMS shift payroll.',
    technologies: [
      'Touchless Face/Palm',
      'OSDP v2 Encryption',
      'Fire Panel Interlock',
      'HRMS API Sync',
      '24/7 AMC',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80',
    status: 'published',
    isFeatured: true,
    startDate: '2026-06-20T00:00:00.000Z',
    endDate: '2026-08-10T00:00:00.000Z',
  },
  {
    title: 'CrestView Luxury Enclave — Unified Smart Gate, VDP & CommandHub Portal',
    slug: 'crestview-enclave-smart-gate-commandhub',
    client: 'CrestView Developers',
    description:
      'Delivered heavy-duty brushless sliding gates, UHF resident tags, IP video door phones across 120 villas, and a custom INTAM CommandHub QR visitor approval app.',
    technologies: [
      'AutoSlide Gate Motors',
      'UHF Windshield RFID',
      'IP Video Intercom',
      'Next.js & NestJS',
      'QR Visitor Pass',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
    status: 'published',
    isFeatured: true,
    startDate: '2026-08-15T00:00:00.000Z',
    endDate: '2026-10-05T00:00:00.000Z',
  },
];

// ── 6. Sample Enquiries ──────────────────────────────────────────────────────

interface SeedEnquiry {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  serviceType: string;
  status: 'new' | 'read' | 'replied' | 'archived';
}

const ENQUIRIES: SeedEnquiry[] = [
  {
    name: 'Rajeshwari Natarajan',
    email: 'rajeshwari.n@kovaitextiles.in',
    phone: '+91 98422 44110',
    subject: '64-Camera IP Surveillance & Fiber Upgrade for Spinning Mill',
    message:
      'We are looking to upgrade two factory sheds and our main weighbridge gate in Peelamedu to 4K ColorVu IP cameras with 60-day RAID NVR retention. Please schedule a site survey this week.',
    serviceType: 'IP Video Surveillance & Central Monitoring',
    status: 'new',
  },
  {
    name: 'Arvind Menon',
    email: 'arvind.menon@emeraldheights.org',
    phone: '+91 99401 77823',
    subject: 'ANPR Boom Barrier & UHF Tags for 180-Apartment Community',
    message:
      'Our residents association wants dual-lane boom barriers with fastag/UHF windshield tags and visitor QR approval at the main gate. Kindly share a ballpark BOQ and warranty details.',
    serviceType: 'Smart Gate, Boom Barrier & Building Automation',
    status: 'new',
  },
  {
    name: 'Sneha Prakash',
    email: 'hr-ops@velanmedtech.com',
    phone: '+91 97890 31209',
    subject: 'Touchless Facial Attendance Terminal + Payroll API Sync',
    message:
      'We have 320 employees working across three shifts and need 4 touchless face/palm terminals integrated with cleanroom door locks and monthly CSV/REST attendance export.',
    serviceType: 'Biometric Access Control & Time Attendance',
    status: 'read',
  },
  {
    name: 'Vikramaditya Rao',
    email: 'facilities@southernlogistics.co.in',
    phone: '+91 98450 88912',
    subject: 'Comprehensive Annual Maintenance Contract (AMC) Takeover',
    message:
      'We operate 3 warehouses around Coimbatore and Hosur with ~95 existing IP cameras and 8 biometric doors. Looking for a single AMC partner with quarterly preventive visits.',
    serviceType: 'Preventive Annual Maintenance Contracts (AMC)',
    status: 'replied',
  },
];

// ── Main Runner ──────────────────────────────────────────────────────────────

async function seedMockData(): Promise<void> {
  console.log('[seed-mock] Connecting to PostgreSQL...');
  await AppDataSource.initialize();

  try {
    await AppDataSource.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    console.log('[seed-mock] Ensuring pending migrations are applied...');
    await AppDataSource.runMigrations();

    // 0. Optional Admin User (seeded when ADMIN_PASSWORD is provided in .env)
    const adminPassword = process.env.ADMIN_PASSWORD ?? '';
    if (adminPassword && adminPassword !== 'REPLACE_WITH_STRONG_ADMIN_PASSWORD') {
      const adminEmail     = process.env.ADMIN_EMAIL      ?? 'admin@intamsolutions.com';
      const adminFirstName = process.env.ADMIN_FIRST_NAME ?? 'Admin';
      const adminLastName  = process.env.ADMIN_LAST_NAME  ?? 'User';
      const hashed         = await bcrypt.hash(adminPassword, 12);

      const adminRes = await AppDataSource.query(
        `INSERT INTO "users" ("firstName", "lastName", "email", "password", "role", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, 'admin', true, NOW(), NOW())
         ON CONFLICT ("email") DO NOTHING
         RETURNING "id", "email"`,
        [adminFirstName, adminLastName, adminEmail, hashed],
      );
      if (adminRes.length > 0) {
        console.log(`[seed-mock] ✓ Created admin user (${adminEmail})`);
      } else {
        console.log(`[seed-mock] ✓ Admin user already exists (${adminEmail})`);
      }
    }

    // 1. Products
    for (const p of PRODUCTS) {
      await AppDataSource.query(
        `INSERT INTO "products" ("name", "slug", "shortDescription", "description", "features", "imageUrl", "sortOrder", "status", "publishedAt", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, NOW(), NOW(), NOW())
         ON CONFLICT ("slug") DO UPDATE SET
           "name" = EXCLUDED."name",
           "shortDescription" = EXCLUDED."shortDescription",
           "description" = EXCLUDED."description",
           "features" = EXCLUDED."features",
           "imageUrl" = EXCLUDED."imageUrl",
           "sortOrder" = EXCLUDED."sortOrder",
           "status" = EXCLUDED."status",
           "publishedAt" = COALESCE("products"."publishedAt", NOW()),
           "updatedAt" = NOW()`,
        [
          p.name,
          p.slug,
          p.shortDescription,
          p.description,
          JSON.stringify(p.features),
          p.imageUrl,
          p.sortOrder,
          p.status,
        ],
      );
    }
    console.log(`[seed-mock] ✓ Upserted ${PRODUCTS.length} products`);

    // 2. Services
    for (const s of SERVICES) {
      await AppDataSource.query(
        `INSERT INTO "services" ("name", "slug", "description", "icon", "sortOrder", "status", "publishedAt", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW(), NOW())
         ON CONFLICT ("slug") DO UPDATE SET
           "name" = EXCLUDED."name",
           "description" = EXCLUDED."description",
           "icon" = EXCLUDED."icon",
           "sortOrder" = EXCLUDED."sortOrder",
           "status" = EXCLUDED."status",
           "updatedAt" = NOW()`,
        [s.name, s.slug, s.description, s.icon, s.sortOrder, s.status],
      );
    }
    console.log(`[seed-mock] ✓ Upserted ${SERVICES.length} services`);

    // 3. Pages (About + Footer + 5 Blogs)
    for (const pg of PAGES) {
      await AppDataSource.query(
        `INSERT INTO "pages" ("title", "slug", "content", "metaTitle", "metaDescription", "status", "publishedAt", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz, NOW(), NOW())
         ON CONFLICT ("slug") DO UPDATE SET
           "title" = EXCLUDED."title",
           "content" = EXCLUDED."content",
           "metaTitle" = EXCLUDED."metaTitle",
           "metaDescription" = EXCLUDED."metaDescription",
           "status" = EXCLUDED."status",
           "publishedAt" = EXCLUDED."publishedAt",
           "updatedAt" = NOW()`,
        [
          pg.title,
          pg.slug,
          pg.content,
          pg.metaTitle,
          pg.metaDescription,
          pg.status,
          pg.publishedAt,
        ],
      );
    }
    console.log(`[seed-mock] ✓ Upserted 1 About page + 1 Footer page + ${PAGES.length - 2} blog articles`);

    // 4. Careers (no unique slug column on CareerEntity — match by title)
    for (const c of CAREERS) {
      const existing = await AppDataSource.query(
        `SELECT "id" FROM "careers" WHERE "title" = $1 LIMIT 1`,
        [c.title],
      );
      if (existing.length > 0) {
        await AppDataSource.query(
          `UPDATE "careers"
              SET "department" = $2,
                  "location" = $3,
                  "type" = $4::"careers_type_enum",
                  "description" = $5,
                  "requirements" = $6::jsonb,
                  "salary" = $7,
                  "isRemote" = $8,
                  "status" = $9,
                  "updatedAt" = NOW()
            WHERE "id" = $1`,
          [
            existing[0].id,
            c.department,
            c.location,
            c.type,
            c.description,
            JSON.stringify(c.requirements),
            c.salary,
            c.isRemote,
            c.status,
          ],
        );
      } else {
        await AppDataSource.query(
          `INSERT INTO "careers" ("title", "department", "location", "type", "description", "requirements", "salary", "isRemote", "status", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4::"careers_type_enum", $5, $6::jsonb, $7, $8, $9, NOW(), NOW())`,
          [
            c.title,
            c.department,
            c.location,
            c.type,
            c.description,
            JSON.stringify(c.requirements),
            c.salary,
            c.isRemote,
            c.status,
          ],
        );
      }
    }
    console.log(`[seed-mock] ✓ Upserted ${CAREERS.length} career postings`);

    // 5. Projects
    for (const prj of PROJECTS) {
      await AppDataSource.query(
        `INSERT INTO "projects" ("title", "slug", "client", "description", "technologies", "imageUrl", "status", "isFeatured", "startDate", "endDate", "publishedAt", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9::timestamptz, $10::timestamptz, NOW(), NOW(), NOW())
         ON CONFLICT ("slug") DO UPDATE SET
           "title" = EXCLUDED."title",
           "client" = EXCLUDED."client",
           "description" = EXCLUDED."description",
           "technologies" = EXCLUDED."technologies",
           "imageUrl" = EXCLUDED."imageUrl",
           "status" = EXCLUDED."status",
           "isFeatured" = EXCLUDED."isFeatured",
           "startDate" = EXCLUDED."startDate",
           "endDate" = EXCLUDED."endDate",
           "updatedAt" = NOW()`,
        [
          prj.title,
          prj.slug,
          prj.client,
          prj.description,
          JSON.stringify(prj.technologies),
          prj.imageUrl,
          prj.status,
          prj.isFeatured,
          prj.startDate,
          prj.endDate,
        ],
      );
    }
    console.log(`[seed-mock] ✓ Upserted ${PROJECTS.length} featured projects`);

    // 6. Sample Enquiries (match by email + subject for idempotency)
    for (const enq of ENQUIRIES) {
      const existingEnq = await AppDataSource.query(
        `SELECT "id" FROM "enquiries" WHERE "email" = $1 AND "subject" = $2 LIMIT 1`,
        [enq.email, enq.subject],
      );
      if (existingEnq.length > 0) {
        await AppDataSource.query(
          `UPDATE "enquiries"
              SET "name" = $2,
                  "phone" = $3,
                  "message" = $4,
                  "serviceType" = $5
            WHERE "id" = $1`,
          [existingEnq[0].id, enq.name, enq.phone, enq.message, enq.serviceType],
        );
      } else {
        await AppDataSource.query(
          `INSERT INTO "enquiries" ("name", "email", "phone", "subject", "message", "serviceType", "status", "createdAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7::"enquiries_status_enum", NOW())`,
          [
            enq.name,
            enq.email,
            enq.phone,
            enq.subject,
            enq.message,
            enq.serviceType,
            enq.status,
          ],
        );
      }
    }
    console.log(`[seed-mock] ✓ Upserted ${ENQUIRIES.length} sample enquiries`);

    console.log('[seed-mock] All showcase mock data seeded successfully!');
  } finally {
    await AppDataSource.destroy();
  }
}

seedMockData().catch((err) => {
  console.error('[seed-mock] Failed:', err);
  process.exit(1);
});
