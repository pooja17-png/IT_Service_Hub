# IT Service Hub
## Enterprise AI-Powered IT Self-Service Platform
### Product Requirements Document, Software Architecture & UX Blueprint

---

| Field | Value |
|---|---|
| **Document Type** | Single Source of Truth (SSOT) |
| **Document Class** | PRD + Software Architecture + UX/UI Blueprint |
| **Product Codename** | IT Service Hub |
| **Version** | 1.0 (Foundation Release) |
| **Status** | Approved for Engineering Foundation |
| **Audience** | Product, Frontend, Backend, AI/ML, DevOps, QA, Leadership |
| **Classification** | Internal — Enterprise Confidential |
| **Owner** | Principal Architecture Office |

> **Purpose of this document.** This is the definitive blueprint for the IT Service Hub. Every subsequent phase — Frontend, Backend, AI, and Deployment — must conform to the decisions recorded here. Where this document and later implementation disagree, this document wins until it is formally revised. It contains **no code**; it is a design, planning, and UX authority.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Business Problem](#2-business-problem)
3. [Project Vision](#3-project-vision)
4. [Business Goals](#4-business-goals)
5. [Non-Goals](#5-non-goals)
6. [User Personas](#6-user-personas)
7. [User Journey](#7-user-journey)
8. [Admin Journey](#8-admin-journey)
9. [Functional Requirements](#9-functional-requirements)
10. [Non-Functional Requirements](#10-non-functional-requirements)
11. [Information Architecture](#11-information-architecture)
12. [Navigation Flow](#12-navigation-flow)
13. [Screen Inventory](#13-screen-inventory)
14. [Feature Breakdown](#14-feature-breakdown)
15. [AI Workflow](#15-ai-workflow)
16. [Search Workflow](#16-search-workflow)
17. [Analytics Workflow](#17-analytics-workflow)
18. [UI Strategy](#18-ui-strategy)
19. [UX Strategy](#19-ux-strategy)
20. [Design System Recommendations](#20-design-system-recommendations)
21. [Component Inventory](#21-component-inventory)
22. [Suggested Folder Structure](#22-suggested-folder-structure)
23. [Suggested Tech Stack](#23-suggested-tech-stack)
24. [Security Recommendations](#24-security-recommendations)
25. [Scalability Recommendations](#25-scalability-recommendations)
26. [Performance Recommendations](#26-performance-recommendations)
27. [Accessibility Guidelines](#27-accessibility-guidelines)
28. [Responsive Strategy](#28-responsive-strategy)
29. [Future Roadmap](#29-future-roadmap)
30. [Risks](#30-risks)
31. [Success Metrics](#31-success-metrics)
32. [Product Differentiators](#32-product-differentiators)
33. [Presentation Strategy](#33-presentation-strategy)

---

## 1. Executive Summary

**IT Service Hub** is an enterprise-grade, AI-powered IT self-service platform for internal employees. Its purpose is to deflect repetitive, low-complexity IT support requests by giving employees an intelligent, trustworthy, self-service experience — while giving IT administrators a single console to publish and govern the knowledge that powers it.

The centerpiece is an **AI Knowledge Assistant** — deliberately *not* a generic chatbot. It answers **only** from an enterprise-owned, curated knowledge corpus (KB articles, training video transcripts, IT alerts, newsletters). Every answer is **grounded** in retrieved enterprise content and cites its sources. This design choice is what makes the product safe to deploy inside a multinational enterprise: it cannot hallucinate policy, invent procedures, or leak external knowledge.

The application is structured around a confidence-building flow — **Landing → Login → Authentication → Role-Based Dashboard → User Portal or Admin Portal** — and is designed to look and feel like a premium 2026-era enterprise SaaS product, not an internal tool.

**Why this matters (reasoning).** IT support volume in large organizations is dominated by a small set of recurring, self-answerable questions (password resets, VPN setup, software access, policy lookups). Every such ticket carries a fully-loaded cost and a productivity drag on the employee waiting for a human. A grounded AI assistant plus a well-designed knowledge experience converts that cost center into an always-available capability, and — critically — produces the analytics that tell IT *what employees actually struggle with*, closing the loop between demand and content.

**What this document delivers:** a complete PRD, information architecture, navigation model, screen inventory, feature breakdown, the AI/search/analytics workflows, a full design system, a component inventory, and the non-functional foundations (security, scalability, performance, accessibility, responsiveness) required for enterprise adoption.

---

## 2. Business Problem

### 2.1 The core problem

Internal IT support teams are overwhelmed by **repetitive, low-value requests** that employees could resolve themselves if the right knowledge were discoverable, trustworthy, and instantly available. Instead, that knowledge is scattered across wikis, shared drives, email threads, and the heads of senior IT staff.

### 2.2 Problem decomposition

| Dimension | Current State (Pain) | Consequence |
|---|---|---|
| **Discoverability** | Knowledge is fragmented across many systems | Employees can't find answers, so they open tickets |
| **Trust** | Documents are stale, unversioned, unowned | Employees don't trust self-service, so they escalate |
| **Speed** | Human triage introduces hours-to-days of latency | Productivity loss; frustration |
| **Cost** | Every repetitive ticket consumes agent time | High cost-per-resolution for trivial issues |
| **Visibility** | No data on *why* employees ask | IT is reactive, not proactive |
| **Experience** | Existing portals feel dated and bureaucratic | Low adoption; employees route around the system |

### 2.3 Why existing solutions fall short

- **Generic chatbots** hallucinate and cannot be trusted with enterprise policy.
- **Static wikis** have no intelligence, poor search, and decay silently.
- **Traditional ticketing tools** solve *tracking*, not *deflection*.
- **Public LLMs** are ungrounded, non-compliant, and cannot see internal content.

### 2.4 Problem statement (formal)

> Employees lack a single, trustworthy, intelligent, self-service surface to resolve common IT needs; consequently, IT support absorbs a high volume of repetitive requests, employees lose productive time, and the organization has no systematic visibility into recurring IT pain points.

---

## 3. Project Vision

> **"Every employee gets an expert IT colleague, available instantly, that only ever tells them what the enterprise has actually approved."**

### 3.1 Vision pillars

| Pillar | Meaning | Design implication |
|---|---|---|
| **Grounded Intelligence** | The AI answers only from curated enterprise knowledge, always with citations | RAG-first architecture; no open-ended generation |
| **Self-Service First** | Resolution before escalation | Deflection metrics are primary success signals |
| **Enterprise Trust** | It looks, feels, and behaves like official software | Premium design system; governance built-in |
| **Closed Feedback Loop** | Usage data continuously informs content strategy | Analytics is a first-class portal, not an afterthought |
| **Future-Ready** | Clean, modular, scalable foundation | Modular architecture; no premature complexity |

### 3.2 The North Star

A single number that captures success: **Self-Service Resolution Rate** — the percentage of IT information needs resolved through the Hub without a human agent. Every feature is justified by whether it moves this metric.

---

## 4. Business Goals

| # | Goal | Target Outcome | Rationale |
|---|---|---|---|
| G1 | **Reduce repetitive IT tickets** | Measurable deflection of common request categories | Primary cost driver |
| G2 | **Increase employee self-sufficiency** | High self-service resolution rate | Productivity and satisfaction |
| G3 | **Centralize IT knowledge** | Single authoritative corpus | Eliminates fragmentation |
| G4 | **Deliver grounded, trustworthy AI** | Zero-hallucination policy answers with citations | Enterprise safety requirement |
| G5 | **Give IT proactive visibility** | Analytics on demand, gaps, and content performance | Enables proactive IT |
| G6 | **Establish a premium product experience** | High adoption; positive perception | Adoption is prerequisite to value |
| G7 | **Build a scalable foundation** | Architecture supports growth without rewrite | Protects investment |

**Reasoning:** Goals are deliberately outcome-oriented and few. A short, sharp goal set keeps the roadmap disciplined and prevents scope creep — consistent with the "quality over quantity" mandate.

---

## 5. Non-Goals

Explicitly out of scope for the foundation release. Naming non-goals is as important as naming goals — it protects focus.

| # | Non-Goal | Why it is excluded |
|---|---|---|
| N1 | **Full ITSM ticketing / workflow engine** | The Hub *deflects*; it is not a replacement for the ticketing system of record. It may *integrate* later. |
| N2 | **Open-domain / general-purpose chatbot** | Directly contradicts the grounded-answers principle. |
| N3 | **Customer-facing (external) support** | This is an internal employee product. |
| N4 | **HR, Finance, or non-IT domains** | Focus on IT self-service; other domains dilute the corpus and the brand. |
| N5 | **Automated remediation / device actions** | Executing changes on endpoints is a high-risk future capability, not foundation. |
| N6 | **Multi-tenant SaaS for external orgs** | Single-enterprise deployment model for v1. |
| N7 | **Real-time human live-chat** | Escalation hands off to existing channels; live agent chat is not built here. |
| N8 | **Mobile native apps** | Responsive web first; native is a roadmap consideration. |

---

## 6. User Personas

### 6.1 Primary Personas

#### Persona A — "Priya, the Everyday Employee"
| Attribute | Detail |
|---|---|
| **Role** | Non-technical knowledge worker (Sales, Marketing, Operations) |
| **Goal** | Solve an IT problem *now* and get back to work |
| **Tech comfort** | Low–medium |
| **Frustrations** | Jargon, dead-end wikis, waiting on tickets |
| **Needs** | Plain-language answers, one obvious search box, confidence it's correct |
| **Success looks like** | "I asked, I got the answer with a source, I was done in a minute." |

#### Persona B — "David, the Power User"
| Attribute | Detail |
|---|---|
| **Role** | Engineer / technical staff |
| **Goal** | Fast, precise, deep answers; jump straight to the source doc |
| **Tech comfort** | High |
| **Frustrations** | Over-simplified answers; slow interfaces; no keyboard nav |
| **Needs** | Powerful search, citations, ability to open the full article/transcript |
| **Success looks like** | "I found the exact KB section and video timestamp instantly." |

### 6.2 Administrative Personas

#### Persona C — "Maria, the IT Knowledge Admin"
| Attribute | Detail |
|---|---|
| **Role** | IT content owner / support lead |
| **Goal** | Publish and maintain trustworthy knowledge; keep it fresh |
| **Tech comfort** | Medium–high |
| **Frustrations** | No visibility into what's missing; manual, error-prone publishing |
| **Needs** | Simple content management, versioning, gap analytics |
| **Success looks like** | "I saw a rising unanswered topic and published an article that killed those tickets." |

#### Persona D — "Sam, the IT Manager / Sponsor"
| Attribute | Detail |
|---|---|
| **Role** | IT leadership / budget owner |
| **Goal** | Prove ROI; reduce cost; demonstrate modernization |
| **Tech comfort** | Medium |
| **Frustrations** | Can't quantify deflection; hard to justify tooling spend |
| **Needs** | Executive analytics, trend lines, deflection and cost metrics |
| **Success looks like** | "I can show the board a graph proving tickets dropped." |

### 6.3 System Persona

#### Persona E — "Atlas, the AI Knowledge Assistant" (system actor)
The AI is treated as a first-class persona with a defined character: **grounded, concise, honest about uncertainty, always cites sources, never invents.** When it doesn't know, it says so and offers to escalate. This persona definition governs prompt design and tone.

---

## 7. User Journey

### 7.1 First-time journey (confidence-building)

```
┌────────────┐   ┌──────────┐   ┌────────────────┐   ┌───────────────┐
│  Landing   │──▶│  Login   │──▶│ Authentication │──▶│  Dashboard    │
│  Page      │   │  Page    │   │  (SSO/role)    │   │  (User role)  │
└────────────┘   └──────────┘   └────────────────┘   └───────┬───────┘
  Builds trust     Premium         Identity +                │
  before login     entry           role resolved             ▼
                                                    ┌──────────────────┐
                                                    │  User Portal      │
                                                    └──────────────────┘
```

### 7.2 Core task journey — "I have an IT question"

```
Dashboard
   │
   ├─(A)─▶ Ask AI Assistant ──▶ Grounded answer + citations ──▶ Open source ──▶ Resolved ✔
   │                                    │
   │                                    └─(not confident)──▶ Suggest related ──▶ or Escalate
   │
   ├─(B)─▶ Global Search ──▶ Unified results (KB/Video/Alert/Newsletter) ──▶ Open ──▶ Resolved ✔
   │
   └─(C)─▶ Browse Knowledge Base ──▶ Category ──▶ Article ──▶ Resolved ✔
```

### 7.3 Journey principles

| Principle | Application |
|---|---|
| **Three doors, one goal** | Ask (AI), Search, or Browse — all lead to resolution |
| **Never a dead end** | Every result offers a next action (related content or escalation) |
| **Progressive depth** | Simple answer first; "explain more" / "open full article" on demand |
| **Trust signals everywhere** | Citations, freshness dates, source badges |

### 7.4 Journey map (emotional arc)

| Stage | User thought | Design response |
|---|---|---|
| Arrive | "Is this legit?" | Premium landing + branded login |
| Ask | "Will it actually help?" | Fast, grounded answer with sources |
| Verify | "Can I trust this?" | Visible citations + freshness |
| Resolve | "That was easy." | Clear success state + optional feedback |
| Return | "I'll come here first next time." | Personalized dashboard, recent items |

---

## 8. Admin Journey

### 8.1 Knowledge lifecycle journey

```
┌─────────┐   ┌─────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐
│ Create  │──▶│ Review  │──▶│ Publish  │──▶│  Serve    │──▶│ Measure  │──▶│ Improve  │
│ content │   │ /version│   │ (govern) │   │ (AI+search)│  │(analytics)│  │(close gap)│
└─────────┘   └─────────┘   └──────────┘   └──────────┘   └──────────┘   └────┬─────┘
     ▲                                                                          │
     └──────────────────────── feedback loop ──────────────────────────────────┘
```

### 8.2 Admin task journeys

| Journey | Steps | Outcome |
|---|---|---|
| **Publish a KB article** | Dashboard → Knowledge Mgmt → New → Draft → Review → Publish | Article live + indexed for AI/search |
| **Add a training video** | Video Mgmt → Upload/link → Transcript attached → Categorize → Publish | Video searchable incl. inside transcript |
| **Broadcast an IT alert** | Alerts Mgmt → New alert → Severity → Audience → Publish | Alert visible in portal + AI-aware |
| **Send a newsletter** | Newsletter Mgmt → Compose → Schedule/Publish | Newsletter archived + searchable |
| **Close a knowledge gap** | Analytics → "Unanswered/low-confidence topics" → Create article → Publish | Gap converted to content |
| **Manage users/roles** | User Mgmt → Assign role → Save | Correct access enforced |

### 8.3 Governance principle

Every content item has an **owner, a version history, a status (draft/published/archived), and a freshness date.** Nothing enters the AI corpus without an explicit **Published** state. This is the trust backbone.

---

## 9. Functional Requirements

Legend: **P0** = must-have foundation, **P1** = important, **P2** = later.

### 9.1 Authentication & Access
| ID | Requirement | Priority |
|---|---|---|
| FR-A1 | Public landing page accessible without auth | P0 |
| FR-A2 | Secure login with enterprise SSO (SAML/OIDC) support | P0 |
| FR-A3 | Role-based access control: User, Admin (extensible) | P0 |
| FR-A4 | Session management with secure timeout | P0 |
| FR-A5 | Role-based routing to correct portal after login | P0 |

### 9.2 User Portal
| ID | Requirement | Priority |
|---|---|---|
| FR-U1 | Personalized dashboard (recent, recommended, alerts) | P0 |
| FR-U2 | AI Knowledge Assistant (grounded, cited answers) | P0 |
| FR-U3 | Global unified search across all content types | P0 |
| FR-U4 | Knowledge Base browse (categories, article view) | P0 |
| FR-U5 | Training Videos library with transcript search | P0 |
| FR-U6 | Newsletters archive | P1 |
| FR-U7 | IT Alerts feed (severity-ranked) | P0 |
| FR-U8 | Profile view/edit | P1 |
| FR-U9 | Settings (theme, notifications, accessibility prefs) | P1 |
| FR-U10 | Feedback on answers/content (helpful / not helpful) | P1 |

### 9.3 AI Assistant (functional)
| ID | Requirement | Priority |
|---|---|---|
| FR-AI1 | Answer **only** from published enterprise corpus | P0 |
| FR-AI2 | Always return citations to source items | P0 |
| FR-AI3 | Search across KB, videos, alerts, newsletters | P0 |
| FR-AI4 | Recommend related content | P1 |
| FR-AI5 | Summarize long documents on request | P1 |
| FR-AI6 | Explain technical content in simple language | P1 |
| FR-AI7 | Search inside video transcripts (with timestamps) | P1 |
| FR-AI8 | Graceful "I don't have that" + escalation offer | P0 |
| FR-AI9 | Preserve conversation context within a session | P1 |

### 9.4 Admin Portal
| ID | Requirement | Priority |
|---|---|---|
| FR-AD1 | Admin dashboard (system + content health) | P0 |
| FR-AD2 | User management (roles, status) | P0 |
| FR-AD3 | Knowledge management (CRUD, versioning, publish states) | P0 |
| FR-AD4 | Video management (upload/link, transcript, metadata) | P0 |
| FR-AD5 | Newsletter management (compose, schedule, archive) | P1 |
| FR-AD6 | Alerts management (create, severity, audience, expiry) | P0 |
| FR-AD7 | Analytics (usage, deflection, gaps, content performance) | P0 |
| FR-AD8 | Content governance (owner, review, audit trail) | P0 |

### 9.5 Cross-cutting
| ID | Requirement | Priority |
|---|---|---|
| FR-X1 | Notifications (in-app) for alerts and updates | P1 |
| FR-X2 | Audit logging of admin actions | P0 |
| FR-X3 | Consistent empty/loading/error states everywhere | P0 |

---

## 10. Non-Functional Requirements

| Category | Requirement | Target / Principle |
|---|---|---|
| **Performance** | Perceived responsiveness | First meaningful paint fast; skeletons within ~100ms; search results streamed |
| **AI Latency** | Assistant responsiveness | Stream tokens; show retrieval state; first token quickly |
| **Availability** | Uptime | High-availability target appropriate to internal-critical tooling |
| **Scalability** | Concurrent users & corpus growth | Horizontal scale of stateless services; vector index scales with corpus |
| **Security** | Enterprise-grade | SSO, RBAC, least privilege, encryption in transit & at rest |
| **Privacy** | Data handling | AI operates only on internal corpus; PII minimization; no external model training on enterprise data |
| **Reliability** | Graceful degradation | If AI is unavailable, search & browse still work |
| **Maintainability** | Clean architecture | Modular, documented, testable; clear separation of concerns |
| **Observability** | Insight into system | Logging, metrics, tracing, AI answer quality telemetry |
| **Accessibility** | WCAG 2.2 AA | Keyboard, screen reader, contrast, focus management |
| **Internationalization** | Ready for future locales | Externalized strings; layout tolerant of translation |
| **Compliance** | Enterprise policy | Audit trails; data residency configurable |
| **Portability** | Deployment flexibility | Containerized; cloud-agnostic where feasible |

**Reasoning on graceful degradation:** the assistant is the star, but it must never be a single point of failure for finding knowledge. Search and browse are independent, always-available fallbacks — this is what makes IT comfortable deploying it.

---

## 11. Information Architecture

### 11.1 Content taxonomy

```
Enterprise Knowledge Corpus
│
├── Knowledge Base Articles
│     ├── Category (e.g., Access & Accounts, Network/VPN, Devices, Software, Security, How-To)
│     ├── Tags
│     ├── Version / Freshness
│     └── Owner + Status (Draft | Published | Archived)
│
├── Training Videos
│     ├── Category
│     ├── Transcript (time-coded, searchable)
│     ├── Duration / Thumbnail
│     └── Owner + Status
│
├── IT Alerts
│     ├── Severity (Info | Warning | Critical)
│     ├── Audience / Scope
│     ├── Active window (start/expiry)
│     └── Status
│
└── Newsletters
      ├── Issue / Date
      ├── Topics
      └── Archive status
```

### 11.2 Content model principles

| Principle | Rationale |
|---|---|
| **One corpus, many types** | The AI and search treat everything as citable "knowledge units" |
| **Every unit is governed** | Owner + status + freshness = trust |
| **Only Published units are indexed** | Prevents drafts leaking into AI answers |
| **Everything is categorized + tagged** | Enables browse, filter, and retrieval quality |

### 11.3 Top-level IA map

```
IT Service Hub
├── Public
│    ├── Landing
│    └── Login
│
├── User Portal
│    ├── Dashboard
│    ├── AI Assistant
│    ├── Search
│    ├── Knowledge Base
│    ├── Videos
│    ├── Newsletters
│    ├── Alerts
│    ├── Profile
│    └── Settings
│
└── Admin Portal
     ├── Dashboard
     ├── User Management
     ├── Knowledge Management
     ├── Video Management
     ├── Newsletter Management
     ├── Alerts Management
     └── Analytics
```

---

## 12. Navigation Flow

### 12.1 Global navigation model

- **Public zone:** minimal top nav (logo, Learn More, Login).
- **User Portal:** persistent **left sidebar** (primary nav) + **top bar** (global search, notifications, profile). The AI Assistant is reachable from *everywhere* (persistent entry point).
- **Admin Portal:** same shell pattern, different nav set, visually distinguished (admin accent + label) so admins always know which context they're in.

### 12.2 Route-level flow

```
/                     Landing (public)
/login                Login (public)
   │  auth + role
   ▼
if role = user  ──▶  /app/dashboard  (User shell)
if role = admin ──▶  /admin/dashboard (Admin shell)

User shell routes:        Admin shell routes:
/app/dashboard            /admin/dashboard
/app/assistant            /admin/users
/app/search               /admin/knowledge
/app/knowledge            /admin/videos
/app/videos               /admin/newsletters
/app/newsletters          /admin/alerts
/app/alerts               /admin/analytics
/app/profile
/app/settings
```

### 12.3 Navigation rules

| Rule | Reason |
|---|---|
| AI Assistant is one action away from any screen | It's the primary value; never bury it |
| Global search is always in the top bar | Search is a core "door" to resolution |
| Admin and User shells are visually distinct | Prevents context confusion; supports users who hold both roles |
| Breadcrumbs on deep content (KB article, video) | Orientation and easy back-tracking |
| Unauthorized route → redirect to login (or 403) | Security + clarity |

---

## 13. Screen Inventory

### 13.1 Public
| # | Screen | Purpose | Key elements |
|---|---|---|---|
| S1 | **Landing** | Build trust, introduce product | Hero, product intro, AI highlight, feature cards, benefits, Login/Learn More, footer |
| S2 | **Login** | Secure premium entry | Split layout, branded visual, SSO/login, subtle motion |

### 13.2 User Portal
| # | Screen | Purpose | Key elements |
|---|---|---|---|
| S3 | **User Dashboard** | Personalized home | Ask-AI entry, quick search, recommended, recent, active alerts |
| S4 | **AI Assistant** | Grounded Q&A | Conversation, streamed answers, citations, related content, escalate |
| S5 | **Global Search** | Unified discovery | Search bar, type filters, ranked results, previews |
| S6 | **Knowledge Base** | Browse articles | Categories, list, filters; **KB Article** detail (S6a) with citations/related |
| S7 | **Videos** | Training library | Grid, categories; **Video Detail** (S7a) with player + searchable transcript |
| S8 | **Newsletters** | Archive | Issue list; **Newsletter Detail** (S8a) |
| S9 | **Alerts** | IT alerts feed | Severity-sorted list; **Alert Detail** (S9a) |
| S10 | **Profile** | Identity | View/edit profile, role display |
| S11 | **Settings** | Preferences | Theme, notifications, accessibility |

### 13.3 Admin Portal
| # | Screen | Purpose | Key elements |
|---|---|---|---|
| S12 | **Admin Dashboard** | Ops overview | Content health, usage snapshot, gaps, quick actions |
| S13 | **User Management** | Access control | User table, roles, status |
| S14 | **Knowledge Management** | KB CRUD | List + editor, versioning, publish states, owner |
| S15 | **Video Management** | Video CRUD | Upload/link, transcript, metadata, status |
| S16 | **Newsletter Management** | Newsletter CRUD | Composer, schedule, archive |
| S17 | **Alerts Management** | Alerts CRUD | Create, severity, audience, expiry |
| S18 | **Analytics** | Insight | Usage, deflection, gaps, content performance, trends |

### 13.4 System states (apply to all screens)
Loading (skeletons), Empty, Error, Success, Unauthorized, Offline/Degraded (AI down).

---

## 14. Feature Breakdown

### 14.1 AI Knowledge Assistant *(flagship)*
| Capability | Description | Value |
|---|---|---|
| Grounded answers | Responds only from published corpus, with citations | Trust + safety |
| Multi-source search | Retrieves across KB, videos, alerts, newsletters | Completeness |
| Related recommendations | Surfaces adjacent knowledge | Discovery |
| Summarization | Condenses long docs | Speed |
| Simplify/explain | Rewrites technical content plainly | Inclusivity |
| Transcript search | Finds moments inside videos w/ timestamps | Depth |
| Honest fallback | Admits gaps; offers escalation | Trust |

### 14.2 Global Search
Unified, typo-tolerant, type-filterable search with previews and relevance ranking; hybrid keyword + semantic.

### 14.3 Knowledge Base
Categorized, tagged, versioned articles with freshness and owner; readable article view with related content.

### 14.4 Training Videos
Video library with time-coded, searchable transcripts; jump-to-moment.

### 14.5 IT Alerts
Severity-ranked operational notices with active windows; AI-aware so the assistant can reference current incidents.

### 14.6 Newsletters
Archived, searchable IT communications.

### 14.7 Admin Content Management
Governed CRUD for all content types with draft/published/archived lifecycle, versioning, ownership, and audit trail.

### 14.8 Analytics
Deflection, usage, knowledge-gap detection, and content performance — the proactive-IT engine.

### 14.9 Feature prioritization matrix

```
Impact
  ▲
H │  AI Assistant      Global Search
  │  Knowledge Base    Analytics
  │
M │  Videos            Alerts        Admin CMS
  │
L │  Newsletters       Settings/Profile
  └───────────────────────────────────────▶ Effort
```

---

## 15. AI Workflow

### 15.1 Grounded RAG pipeline (conceptual)

```
User question
   │
   ▼
[1] Intent & safety check ──▶ (off-scope? → polite redirect)
   │
   ▼
[2] Query understanding (rewrite / expand)
   │
   ▼
[3] Retrieve from corpus  ── hybrid (semantic + keyword) over PUBLISHED units only
   │      across KB · video transcripts · alerts · newsletters
   ▼
[4] Rank & filter (relevance + freshness + severity)
   │
   ▼
[5] Grounded generation ── answer STRICTLY from retrieved passages
   │      + attach citations (source unit + location/timestamp)
   ▼
[6] Confidence gate
   │        ├─ high  ──▶ stream answer + citations + related
   │        └─ low   ──▶ "I don't have a confident answer" + best links + escalate
   ▼
[7] Feedback capture (helpful?) ──▶ Analytics / gap detection
```

### 15.2 Grounding guarantees (non-negotiable design rules)

| Rule | Enforcement |
|---|---|
| No answer without retrieved evidence | If retrieval returns nothing relevant → fallback path |
| Every claim maps to a citation | Citations rendered inline / as source cards |
| Only Published content is retrievable | Index excludes drafts/archived |
| No external knowledge | Model constrained to provided context |
| Honest uncertainty | Low-confidence path is explicit, not hidden |

### 15.3 AI states (UX)
Idle → Understanding → Retrieving → Composing (streaming) → Answered (with citations) → Low-confidence fallback → Error/degraded. Each has a distinct, calm visual state.

### 15.4 Feedback loop
Every answer captures thumbs up/down and (optionally) reason. Low-confidence and "not helpful" events feed the **knowledge gap** analytics that drive admin content creation — closing the loop from Section 3.

---

## 16. Search Workflow

### 16.1 Unified search flow

```
Query
  │
  ▼
Normalize (typo tolerance, synonyms)
  │
  ▼
Hybrid retrieval  ── keyword (exact/precision) + semantic (meaning/recall)
  │
  ▼
Merge + rank  (relevance · freshness · type-weight · severity for alerts)
  │
  ▼
Group by type  [KB] [Videos] [Alerts] [Newsletters]
  │
  ▼
Render results  ── title · snippet · type badge · freshness · quick preview
  │
  ▼
Zero results  ──▶ suggestions + "Ask the AI Assistant" CTA
```

### 16.2 Search principles
| Principle | Reason |
|---|---|
| Hybrid (keyword + semantic) | Precision *and* recall |
| Type-filterable | Users often know the format they want |
| Never a dead end | Zero-results always offers the AI + suggestions |
| Preview before commit | Reduces wasted clicks |
| Search and AI are complementary | Search = explore; AI = answer |

---

## 17. Analytics Workflow

### 17.1 Analytics pipeline

```
Events (asks, searches, opens, feedback, escalations)
        │
        ▼
   Aggregation & metrics
        │
        ├─▶ Usage & adoption (active users, sessions, top content)
        ├─▶ Deflection (self-resolved vs escalated)  ── North Star
        ├─▶ Knowledge gaps (low-confidence, zero-result, "not helpful")
        └─▶ Content performance (views, helpfulness, staleness)
        │
        ▼
   Admin & Executive dashboards
        │
        ▼
   Action: create/update content ──▶ (feeds back into corpus)
```

### 17.2 Metric families

| Family | Example indicators | Consumer |
|---|---|---|
| **Adoption** | Active users, return rate, sessions | Sponsor |
| **Deflection** | Self-resolution rate, escalations avoided | Sponsor / IT lead |
| **Gaps** | Top unanswered/low-confidence topics, zero-result queries | Knowledge Admin |
| **Content health** | Most/least useful, stale items, helpfulness score | Knowledge Admin |
| **AI quality** | Confidence distribution, citation coverage, feedback ratio | Product / AI team |

### 17.3 Analytics principle
Analytics exists to **generate action**, not vanity metrics. Every dashboard answers a decision: *What should IT publish next? Is adoption growing? Are we deflecting tickets?*

---

## 18. UI Strategy

### 18.1 Design intent
A **premium, minimal, AI-first enterprise SaaS** experience — calm, confident, and modern (2026-era). It should feel like an *official product*, not an internal tool, without tipping into marketing flashiness.

### 18.2 UI pillars
| Pillar | Expression |
|---|---|
| **Clarity first** | Generous whitespace, strong hierarchy, one primary action per screen |
| **Calm surfaces** | Neutral canvas, restrained color, purposeful accent |
| **AI as a presence** | A consistent, recognizable assistant identity across the app |
| **Trust cues** | Citations, freshness, source badges, status chips |
| **Motion with meaning** | Subtle transitions that explain, never decorate for its own sake |
| **Consistency** | One design system; every component from the same kit |

### 18.3 Surface treatment by screen
| Screen | Visual treatment |
|---|---|
| **Landing** | Cinematic hero, soft gradient mesh, abstract geometry, layered depth, confident typography |
| **Login** | Split layout: brand visual (animated gradient + geometric abstraction, tasteful glassmorphism) + focused form |
| **Dashboard** | Card-based, data-light, action-forward; prominent "Ask AI" |
| **AI Assistant** | Focused conversation canvas; distinct assistant styling; citation cards |
| **Knowledge Base** | Editorial, readable, generous line length; strong article typography |
| **Videos** | Media-forward grid; transcript panel beside player |
| **Analytics** | Clean data-viz, restrained palette, clear labels, no chartjunk |

---

## 19. UX Strategy

### 19.1 UX principles
| Principle | Application |
|---|---|
| **Fast to value** | Ask/Search reachable in one action from anywhere |
| **Predictable** | Consistent layouts, patterns, and terminology |
| **Forgiving** | Clear errors, easy recovery, no dead ends |
| **Transparent** | Show AI state (retrieving/composing); show sources |
| **Progressive disclosure** | Short answer first; details on demand |
| **Inclusive** | Accessible by default; plain-language option |

### 19.2 Interaction standards
- Every action gives immediate feedback (optimistic UI, skeletons, toasts).
- Destructive admin actions require confirmation and are auditable.
- Keyboard-first: global search shortcut, focus order, escape to close.
- Empty states teach (what this is + how to start), never blank.
- Loading uses **skeletons** matching final layout (prevents layout shift).

### 19.3 Content & tone
Plain, respectful, confident. The assistant is helpful and honest, never gimmicky. Microcopy reduces anxiety ("Answering only from your organization's approved knowledge").

---

## 20. Design System Recommendations

> A single, cohesive, **brand-inspired** design system. Values below are *design tokens and guidance* (no code). Exact hex values are illustrative recommendations to be finalized against final brand.

### 20.1 Color Palette

| Token | Role | Guidance |
|---|---|---|
| `brand/primary` | Primary actions, links, AI identity | Deep, confident blue (trust, enterprise) — e.g. indigo-blue family |
| `brand/primary-emphasis` | Hover/active of primary | One step darker |
| `accent` | Highlights, AI accents | Complementary teal/violet used sparingly |
| `neutral/canvas` | App background | Near-white (light) / near-black (dark) |
| `neutral/surface` | Cards, panels | Slightly elevated from canvas |
| `neutral/border` | Dividers, outlines | Low-contrast neutral |
| `text/primary` | Main text | High-contrast neutral |
| `text/secondary` | Supporting text | Mid-contrast neutral |
| `semantic/success` | Success | Green |
| `semantic/warning` | Warning (alert severity) | Amber |
| `semantic/danger` | Errors/critical | Red |
| `semantic/info` | Informational | Blue |

**Reasoning:** a restrained neutral canvas with one confident brand color and a single accent reads as premium and enterprise-safe; semantic colors are reserved strictly for meaning (esp. alert severity), never decoration.

### 20.2 Typography
| Token | Use | Guidance |
|---|---|---|
| Font family | UI | One modern, highly legible sans (e.g. Inter-like) |
| Display / H1–H2 | Landing, page titles | Confident, tight tracking |
| Headings H3–H5 | Section titles | Clear scale steps |
| Body | Content | Comfortable size + line height for reading (esp. KB) |
| Mono | Code snippets in KB | Legible monospace |
| Scale | Consistent modular scale | Predictable rhythm |

### 20.3 Spacing System
4px base unit; steps: 4, 8, 12, 16, 24, 32, 48, 64. **Reasoning:** an 8-point-friendly scale yields consistent rhythm and easy responsive math.

### 20.4 Grid System
12-column responsive grid; max content width for readability; app shell = fixed sidebar + fluid content. Consistent gutters from the spacing scale.

### 20.5 Border Radius
| Token | Use |
|---|---|
| `radius/sm` | Inputs, chips |
| `radius/md` | Buttons, cards |
| `radius/lg` | Panels, modals |
| `radius/full` | Avatars, pills |

Soft, modern rounding — friendly but not playful.

### 20.6 Elevation & Shadows
Layered elevation (0–4): flat canvas → subtle surface → cards → popovers/modals. Soft, diffuse shadows (low opacity, generous blur) — premium, never harsh. Dark mode uses elevation via surface lightness, not heavy shadows.

### 20.7 Core Components (guidance)
| Component | Key states / notes |
|---|---|
| **Buttons** | Primary, secondary, tertiary, ghost, destructive; states: default/hover/active/focus/disabled/loading |
| **Cards** | Surface, header/body/footer; interactive (hover-lift) vs static |
| **Inputs** | Label, placeholder, help, error, disabled; clear focus ring |
| **Dropdowns/Select** | Keyboard nav, search within, multi-select variant |
| **Tables** | Sortable, paginated, sticky header, row actions; used in admin |
| **Badges/Chips** | Status (draft/published), severity, type badges |
| **Tabs** | Underline style; keyboard accessible |
| **Sidebar** | Collapsible, active state, section grouping, role-aware |
| **Top Nav** | Global search, notifications, profile menu |
| **Chat components** | User bubble, assistant bubble, citation card, typing/streaming, related-content chips, feedback control |
| **Forms** | Grouped fields, inline validation, save/cancel patterns |
| **Search** | Prominent field, filters, result item, preview, zero-state |
| **Notifications** | Toasts + notification center; severity-aware |
| **Loading** | Spinners for actions, **skeletons** for content |
| **Empty states** | Illustration + explanation + primary action |
| **Error states** | Clear message, cause, recovery action |
| **Modals/Drawers** | Focus trap, escape-to-close, backdrop |

### 20.8 Motion, Hover, Transitions
- Durations: micro 120–160ms, standard 200–260ms, entrance 280–360ms.
- Easing: standard ease-out for entrances; ease-in-out for movement.
- Hover: subtle lift/shade on cards, color shift on buttons — never jarring.
- Respect `prefers-reduced-motion` (disable non-essential motion).

### 20.9 Dark Mode Recommendation
**Ship dark mode from day one** as a first-class theme (not an inverted afterthought). Use tokenized theming so light/dark share one component set. **Reasoning:** technical staff and 2026 enterprise expectations make dark mode table-stakes; token-driven theming also future-proofs branding.

### 20.10 Accessibility Guidelines (design-system level)
WCAG 2.2 AA minimum: contrast ratios enforced in tokens, visible focus states on every interactive element, semantic structure, keyboard operability, motion-reduction support, and never conveying meaning by color alone (pair severity color with icon + label).

---

## 21. Component Inventory

### 21.1 Foundation (tokens)
Color tokens · typography scale · spacing · radius · elevation · motion · breakpoints · z-index scale · iconography set (single consistent line-icon family).

### 21.2 Primitives (atoms)
Button · IconButton · Input · Textarea · Select · Checkbox · Radio · Switch · Slider · Badge · Chip · Tag · Avatar · Tooltip · Divider · Spinner · Skeleton · ProgressBar · Link · Label.

### 21.3 Composite (molecules)
FormField (label+input+error) · SearchBar · DropdownMenu · Tabs · Breadcrumbs · Pagination · Card · StatCard (KPI) · ToastNotification · Modal · Drawer · Accordion · FilterBar · Table (sortable) · UserMenu · SeverityBadge · SourceCitationCard · RelatedContentChips.

### 21.4 Organisms
AppShell (Sidebar + TopBar + Content) · AdminShell · DashboardWidgets · AssistantConversation (message list + composer + streaming + citations + feedback) · SearchResultsList · KBArticleView · VideoPlayerWithTranscript · AlertsFeed · NewsletterList · AnalyticsChartSet · ContentEditor (admin) · UserTable (admin) · ContentListWithStatus (admin).

### 21.5 Templates (page layouts)
PublicLayout (Landing/Login) · UserPortalLayout · AdminPortalLayout · DetailLayout (article/video/alert) · SettingsLayout.

### 21.6 System-state components
EmptyState · ErrorState · LoadingState (skeleton sets) · UnauthorizedState · DegradedAIState.

**Reasoning:** organized as atomic-design tiers so the frontend team can build bottom-up, guarantee reuse, and ensure every screen composes from the same governed kit.

---

## 22. Suggested Folder Structure (high level only)

> Illustrative *organizational* guidance — not prescriptive of framework specifics.

```
it-service-hub/
├── apps/
│   ├── web/                 # Frontend application
│   │   ├── public/          # Static assets
│   │   └── src/
│   │       ├── app/         # Routing / shells (public, user, admin)
│   │       ├── features/    # Feature modules (assistant, search, kb, videos, alerts, newsletters, analytics, admin, auth)
│   │       ├── components/  # Design-system + shared UI (atoms→organisms)
│   │       ├── design-system/ # Tokens, theme, primitives
│   │       ├── hooks/       # Reusable logic
│   │       ├── services/    # API clients / data access
│   │       ├── stores/      # Client state
│   │       ├── utils/       # Helpers
│   │       └── assets/      # Images, illustrations, icons
│   │
│   └── api/                 # Backend application
│       └── src/
│           ├── modules/     # Domain modules (auth, users, knowledge, videos, alerts, newsletters, ai, search, analytics)
│           ├── core/        # Config, security, middleware, errors
│           ├── integrations/# SSO, storage, model provider, vector store
│           └── shared/      # Cross-cutting utilities
│
├── ai/                      # AI pipeline (retrieval, grounding, prompts, evaluation)
│   ├── ingestion/           # Content → chunks → embeddings
│   ├── retrieval/           # Hybrid search logic
│   ├── grounding/           # Prompt templates, citation, guardrails
│   └── evaluation/          # Answer-quality tests
│
├── packages/                # Shared libs (types, design tokens, config)
├── infra/                   # Deployment, IaC, environments
├── docs/                    # This SSOT + ADRs + specs
└── tests/                   # E2E / integration suites
```

**Reasoning:** a modular monorepo separates frontend, backend, and AI concerns while sharing types and design tokens — supporting parallel team workstreams and future extraction of services without a rewrite.

---

## 23. Suggested Tech Stack (high level only)

> Recommendations with reasoning. Final choices are an engineering decision recorded via ADR; the *shape* is what matters here.

| Layer | Recommendation | Reasoning |
|---|---|---|
| **Frontend** | Modern React + TypeScript + component framework; token-driven design system | Enterprise-standard, strong ecosystem, type safety, accessibility support |
| **Styling** | Utility + tokenized theming (light/dark) | Consistency + fast delivery of the design system |
| **State/Data** | Server-state cache + light client state | Predictable data flow, caching, optimistic UX |
| **Backend** | Python (FastAPI) *or* Node — API-first, modular | Strong AI/ML ecosystem (Python) favored for the assistant |
| **AI Orchestration** | RAG pipeline using latest Claude models (e.g., Claude Opus / Sonnet family) | Best-in-class grounded reasoning; strong instruction-following for citation discipline |
| **Vector store** | Managed/embedded vector database | Semantic retrieval over the corpus |
| **Search** | Hybrid: keyword engine + vector | Precision + recall (Section 16) |
| **Primary datastore** | Relational DB | Governed content, users, audit, analytics |
| **Object storage** | Blob/object store | Videos, assets, attachments |
| **Auth** | Enterprise SSO (OIDC/SAML) + RBAC | Non-negotiable for enterprise |
| **Deployment** | Containerized, cloud-agnostic; CI/CD | Portability + reliable delivery |
| **Observability** | Logging + metrics + tracing + AI telemetry | Operability + answer-quality insight |

**Note on AI:** the assistant should target the **latest and most capable Claude models** for grounded reasoning and citation discipline, with model choice tunable per workload (fast model for retrieval/formatting, most capable model for synthesis).

---

## 24. Security Recommendations

| Area | Recommendation | Reasoning |
|---|---|---|
| **Identity** | Enterprise SSO (OIDC/SAML), MFA via IdP | Central, compliant identity |
| **Authorization** | RBAC (User/Admin, extensible); enforce server-side | Least privilege; never trust the client |
| **Session** | Short-lived tokens, secure refresh, idle timeout | Reduce hijack risk |
| **Transport** | TLS everywhere | Confidentiality/integrity |
| **At rest** | Encrypt datastore, object storage, vector index | Data protection |
| **Data isolation** | AI restricted to internal corpus; no external training on enterprise data | Prevents leakage; compliance |
| **Input handling** | Validate/sanitize all inputs; guard prompt injection in ingested content | RAG-specific threat |
| **Content governance** | Only Published content indexed; audit trail on admin actions | Trust + traceability |
| **Secrets** | Central secret management; no secrets in code | Standard hygiene |
| **Audit & logging** | Immutable audit of admin/content changes; access logs | Compliance + forensics |
| **Privacy** | PII minimization; data residency configurable | Multinational compliance |
| **Least exposure** | Admin routes segmented; server-side role checks on every admin API | Defense in depth |

**RAG-specific reasoning:** because the assistant ingests documents, **prompt-injection via content** is a real threat (a malicious/poisoned doc instructing the model). Guardrails: treat retrieved content as data not instructions, restrict tool/actions, and govern who can publish.

---

## 25. Scalability Recommendations

| Dimension | Approach | Reasoning |
|---|---|---|
| **Compute** | Stateless services behind a load balancer; horizontal scale | Scale with user concurrency |
| **AI throughput** | Queue + concurrency controls; cache frequent answers/retrievals | Manage model latency/cost |
| **Corpus growth** | Vector index that scales with content; incremental re-indexing | Corpus will grow continuously |
| **Search** | Separately scalable search tier | Search load ≠ app load |
| **Data** | Read replicas / partitioning as data grows | Analytics + read-heavy patterns |
| **Media** | Object storage + CDN for videos/assets | Offload heavy media |
| **Modularity** | Domain modules extractable into services later | Grow from modular monolith → services without rewrite |
| **Multi-region (future)** | Config-driven residency | Multinational readiness |

**Reasoning:** start as a well-structured modular monolith (fast to build, easy to operate), but keep module boundaries clean so high-load domains (AI, search) can be pulled out independently as demand grows — avoiding both premature microservice complexity *and* a future big-bang rewrite.

---

## 26. Performance Recommendations

| Area | Technique | Reasoning |
|---|---|---|
| **Perceived speed** | Skeletons, optimistic UI, streaming AI tokens | Perception matters as much as raw speed |
| **Frontend** | Code-splitting per route/feature, lazy-load heavy views (video, analytics) | Fast initial load |
| **Assets** | Image optimization, CDN, cache headers | Landing + media performance |
| **Search/AI** | Cache hot queries + retrievals; pre-embed on publish | Cut repeat latency/cost |
| **Data** | Indexed queries, pagination, avoid over-fetching | Backend responsiveness |
| **AI first-token** | Stream; show retrieval state | Feels fast even if full answer takes time |
| **Rendering** | Virtualize long lists/tables (admin) | Smooth at scale |
| **Budgets** | Set performance budgets + monitor | Prevent regression |

---

## 27. Accessibility Guidelines

Target: **WCAG 2.2 AA**.

| Requirement | Detail |
|---|---|
| **Keyboard** | All flows fully keyboard-operable; logical focus order; visible focus |
| **Screen readers** | Semantic structure, ARIA where needed, labeled controls, live regions for AI streaming |
| **Contrast** | AA contrast enforced via tokens; verify in both themes |
| **Color independence** | Never color-only meaning (severity = color + icon + text) |
| **Motion** | Honor `prefers-reduced-motion` |
| **Text** | Resizable, readable line lengths, plain-language option in AI |
| **Forms** | Clear labels, inline errors, error summaries |
| **Media** | Video captions + transcripts (already core to the product) |
| **Targets** | Adequate touch/click target sizes |
| **Testing** | Automated a11y checks in CI + manual audits |

**Reasoning:** accessibility is both a compliance requirement in multinationals and directly aligned with the product's inclusivity goal (Persona A). Transcripts and plain-language answers double as accessibility features.

---

## 28. Responsive Strategy

| Breakpoint tier | Target | Behavior |
|---|---|---|
| **Mobile** (~ up to 640px) | Phones | Single column; sidebar → drawer/bottom nav; AI full-screen; search prominent |
| **Tablet** (~641–1024px) | Tablets | Two-column where useful; collapsible sidebar |
| **Desktop** (~1025–1440px) | Primary work surface | Full app shell (sidebar + top bar + content) |
| **Wide** (~1440px+) | Large monitors | Max content width; extra columns in dashboards/analytics |

Principles: **mobile-usable, desktop-optimized** (primary usage is desktop for employees at work, but the assistant and search must work on mobile). Fluid grids, flexible cards, no fixed pixel layouts, touch-friendly targets, and no horizontal scroll. Admin data tables gracefully adapt (horizontal scroll / stacked rows on small screens).

---

## 29. Future Roadmap

```
Phase 1 — Foundation (this SSOT)
   Landing · Login · Auth/RBAC · Design System · Core shells
   AI Assistant (grounded) · Global Search · KB · Videos · Alerts · Newsletters
   Admin CMS · Analytics core

Phase 2 — Intelligence & Insight
   Proactive recommendations · Advanced gap analytics · AI answer-quality dashboards
   Personalization · Saved items / history

Phase 3 — Integration & Reach
   Ticketing system integration (escalation handoff)
   Chat platform integration (Teams/Slack surface for the assistant)
   Native mobile · Notifications (push/email)

Phase 4 — Advanced AI
   Multi-turn task guidance · Guided troubleshooting flows
   (Guarded) actionable self-service (e.g., trigger approved workflows)
   Multilingual assistant

Phase 5 — Enterprise Scale
   Multi-region / data residency · Multi-department expansion
   Federated knowledge domains
```

**Reasoning:** the roadmap defers integrations and actionable automation (higher risk, dependency-heavy) until the grounded knowledge core has proven adoption — protecting the trust foundation before expanding surface area.

---

## 30. Risks

| # | Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|---|
| R1 | **AI hallucination / ungrounded answers** | High (trust collapse) | Medium | Strict RAG grounding, citations, confidence gate, eval suite |
| R2 | **Poor/stale knowledge corpus** | High (bad answers) | High | Governance, freshness dates, gap analytics, content ownership |
| R3 | **Low adoption** | High (no ROI) | Medium | Premium UX, fast value, executive visibility, change management |
| R4 | **Prompt injection via ingested content** | High (security) | Medium | Treat content as data, publish governance, guardrails |
| R5 | **Over-scoping / complexity creep** | Medium (delivery risk) | Medium | Non-goals enforced; quality-over-quantity mandate |
| R6 | **AI latency/cost** | Medium | Medium | Caching, model tiering, streaming, concurrency controls |
| R7 | **Data privacy / compliance gaps** | High | Low–Med | SSO, RBAC, encryption, audit, residency config |
| R8 | **Search relevance poor** | Medium | Medium | Hybrid search, tuning, feedback-driven ranking |
| R9 | **Accessibility non-compliance** | Medium (legal/UX) | Low | WCAG AA baked in + CI checks |
| R10 | **Vendor/model lock-in** | Medium | Medium | Abstract model provider behind an interface |

---

## 31. Success Metrics

### 31.1 North Star
**Self-Service Resolution Rate** — % of IT information needs resolved via the Hub without human escalation.

### 31.2 Supporting KPIs
| Category | Metric | Direction |
|---|---|---|
| **Deflection** | Repetitive-ticket volume for covered categories | ↓ |
| **Adoption** | Weekly/Monthly active employees; return rate | ↑ |
| **AI quality** | Citation coverage; low-confidence rate; helpfulness ratio | ↑ / ↓ |
| **Search** | Zero-result rate; result click-through | ↓ / ↑ |
| **Content** | Coverage of top topics; % fresh content | ↑ |
| **Speed** | Time-to-answer; time-to-resolution | ↓ |
| **Satisfaction** | Answer feedback score; CSAT/NPS (internal) | ↑ |
| **Gap closure** | Time from detected gap → published content | ↓ |

### 31.3 Guardrail metrics
Escalation quality (no wrong self-resolutions), accessibility conformance, performance budgets, uptime.

**Reasoning:** pairing a single North Star with guardrails prevents optimizing deflection at the cost of correctness — a bad answer that avoids a ticket is worse than the ticket.

---

## 32. Product Differentiators

| # | Differentiator | Why it wins |
|---|---|---|
| D1 | **Grounded, cited AI (not a chatbot)** | Trustworthy enough for enterprise policy; the core moat |
| D2 | **One corpus, four content types, one assistant** | Unified knowledge experience competitors fragment |
| D3 | **Closed feedback loop (gaps → content)** | The product *improves IT*, not just answers questions |
| D4 | **Premium, 2026-grade enterprise design** | Adoption driver; feels like an official product |
| D5 | **Transcript-level video intelligence** | Finds the exact moment in training content |
| D6 | **Graceful, honest AI** | Admits uncertainty + escalates — earns long-term trust |
| D7 | **Analytics as a first-class portal** | Turns IT reactive → proactive; proves ROI to leadership |
| D8 | **Degradation-resilient** | Search/browse survive if AI is down — enterprise-safe |

---

## 33. Presentation Strategy

> How to demonstrate IT Service Hub effectively to enterprise leadership.

### 33.1 Narrative arc (the demo story)
```
1. The Pain      → "IT drowns in repetitive tickets; employees wait."  (1 slide, 1 stat)
2. The Vision    → "An expert IT colleague, instant, always accurate."
3. The Moment    → LIVE: Employee asks the AI a real question →
                   grounded answer + citations in seconds.
4. The Trust     → Show the citation, the freshness, the "I don't know" honesty.
5. The Loop      → Admin sees a knowledge gap in Analytics → publishes an
                   article → the gap closes. (This is the "wow".)
6. The Proof     → Analytics dashboard: deflection & adoption trending up.
7. The Ask       → Rollout plan + ROI.
```

### 33.2 Demo principles
| Principle | Why |
|---|---|
| **Lead with a live grounded answer** | The differentiator must be *felt*, not described |
| **Show the citation explicitly** | Trust is the whole story for leadership |
| **Demonstrate the honest fallback** | Turns a "weakness" into a trust proof point |
| **Close the loop on stage** | Gap → content → deflection is the ROI narrative |
| **End on the analytics** | Leadership buys outcomes and numbers |

### 33.3 Audience-tailored framing
| Audience | Lead with |
|---|---|
| **CIO / IT leadership** | Deflection, ROI, proactive IT, security/compliance posture |
| **CISO / Security** | Grounding, data isolation, RBAC, audit, no external training |
| **Employees / Champions** | Speed, ease, "get back to work" |
| **Finance** | Cost-per-ticket reduction, adoption trajectory |

### 33.4 Assets to prepare
- A **90-second "golden path"** live demo (ask → grounded answer → open source).
- A **pre-seeded realistic corpus** so answers are impressive and true.
- **Before/after** ticket-volume story with the analytics dashboard.
- A **one-page executive summary** (problem, solution, differentiators, ROI).
- A **security one-pager** (grounding, SSO/RBAC, data handling).

### 33.5 Presentation golden rule
> **Never demo an ungrounded answer.** The entire enterprise value proposition is trust. Every demonstrated answer must be correct and cited — rehearse against the seeded corpus so nothing is left to chance.

---

## Appendix A — Design Decisions Log (foundational rationale)

| Decision | Rationale |
|---|---|
| Grounded RAG over open chatbot | Enterprise trust & safety are non-negotiable |
| Landing before login | Build confidence; product perception |
| Dark mode from day one | 2026 expectation; token theming future-proofs branding |
| Modular monolith first | Speed now, service extraction later without rewrite |
| Analytics as a portal, not a report | Drives the proactive-IT feedback loop |
| Non-goals explicitly documented | Protects focus and delivery |
| Degradation resilience | AI must not be a single point of failure for knowledge |

---

## Appendix B — Glossary

| Term | Meaning |
|---|---|
| **Grounding** | Constraining AI answers strictly to retrieved enterprise content |
| **RAG** | Retrieval-Augmented Generation |
| **Corpus** | The governed body of published enterprise knowledge |
| **Deflection** | A support need resolved without human escalation |
| **Knowledge gap** | A topic users need but the corpus doesn't cover well |
| **Confidence gate** | Logic that routes low-confidence questions to an honest fallback |
| **Knowledge unit** | Any citable content item (article, video, alert, newsletter) |

---

*End of Document — IT Service Hub Product Architecture & UX Blueprint v1.0.*
*This is the Single Source of Truth. All development phases conform to this document until formally revised.*
