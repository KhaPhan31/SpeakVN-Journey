# SpeakVN Journey

> **An AI-powered EdTech platform for standard Vietnamese pronunciation correction**  
> Capstone Project · FPT Software Academy (SP26SE049)  
> **Author:** Phan Hoàng Duy Kha · Senior IT Business Analyst Student · FPT University Ho Chi Minh City

[![Spring Boot](https://img.shields.io/badge/Backend-Spring%20Boot%203-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/Web-React%20%2B%20Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Expo](https://img.shields.io/badge/Mobile-React%20Native%20(Expo)-000020?logo=expo)](https://expo.dev/)
[![AI](https://img.shields.io/badge/AI-Groq%20LLM%20%2B%20Local%20ASR-412991)](https://groq.com/)

---

## 1. Project Overview

**SpeakVN Journey** is a full-stack pronunciation coaching platform designed to help Vietnamese learners **correct non-standard speech patterns**—not to teach regional dialects as an end goal, but to guide learners toward **clear, nationally intelligible Vietnamese**.

The platform targets high-frequency phonetic confusions that vary by region, including:

| Error Category | Example Confusion | Learning Objective |
|----------------|-------------------|--------------------|
| **N / L** | *năm* vs *lăm* | Standardize initial consonants |
| **S / X** | *sáu* vs *xáu* | Reduce regional sibilant drift |
| **TR / CH** | *trời* vs *chời* | Clarify retroflex vs affricate |
| **D / GI / R** | *dạ* vs *giạ* / *rạ* | Normalize onset distinctions |
| **Tone & vowel** | Interrogative tone, vowel quality | Improve prosodic accuracy |

Learners progress through a **voice-first assessment pipeline**: audio is captured in **`.webm` format**, transcribed by a **local ASR engine** (Parakeet-based), and evaluated by **Groq Cloud LLM** for pedagogical, error-specific feedback. Administrators operate the content and AI stack; educators monitor learners and design custom remediation paths; learners practice through quizzes, roadmaps, tournaments, and gamified mini-games.

**Core value proposition:** Turn subjective pronunciation coaching into a **measurable, scalable, data-driven learning system** with real-time AI feedback and role-based operational control.

---

## 2. Live Demo & Previews

### Deployed Environments (Google Cloud Run)

| Service | URL | Notes |
|---------|-----|-------|
| **Web Frontend** | `https://[YOUR-FRONTEND-APP].asia-southeast1.run.app` | Admin · Educator · Learner portals |
| **Backend API** | `https://[YOUR-BACKEND-APP].asia-southeast1.run.app/api/v1` | REST API base path |
| **Swagger UI** | `https://[YOUR-BACKEND-APP].asia-southeast1.run.app/swagger-ui.html` | Interactive API documentation |
| **Admin — AI Monitor** | `https://[YOUR-FRONTEND-APP].asia-southeast1.run.app/admin/ai-monitor` | ASR + Groq latency dashboard |
| **Admin — AI Config** | `https://[YOUR-FRONTEND-APP].asia-southeast1.run.app/admin/ai-config` | Prompt & model configuration |
| **Learner — Quiz** | `https://[YOUR-FRONTEND-APP].asia-southeast1.run.app/learner/quiz/[quiz-id]` | Voice practice with `.webm` upload |

> **Tip:** Replace `[YOUR-FRONTEND-APP]` and `[YOUR-BACKEND-APP]` with your actual Cloud Run service hostnames before publishing.

### UI Screenshots

_Add screenshots to `docs/screenshots/` and update the paths below._

| Admin AI Monitor (`/admin/ai-monitor`) | Learner Speaking Quiz (`/learner/quiz/:id`) |
|:--:|:--:|
| ![Admin AI Monitor — real-time ASR & Groq latency dashboard](./docs/screenshots/admin-ai-monitor.png) | ![Learner Quiz — voice recording & AI pronunciation feedback](./docs/screenshots/learner-quiz.png) |
| *GIÁM SÁT AI: practice volume, Parakeet ASR latency, Groq LLM latency, accuracy rate* | *Interactive speaking quiz: record `.webm` → ASR transcript → Groq pedagogical feedback* |

---

## 3. My Role & Contributions (IT Business Analyst)

**Phan Hoàng Duy Kha** served as **IT Business Analyst & Product Owner** for this capstone at **FPT University Ho Chi Minh City** (Senior IT Business Analyst program, FPT Software Academy SP26SE049).

Rather than following a traditional handoff model—static mockups → developer interpretation—I pioneered a **Prompt-Driven System Design** methodology that compressed the analysis-to-implementation cycle while preserving requirement rigor. My role evolved from documenting *what* to build into **governing how AI-generated software must behave**.

### The AI-Driven BA Methodology

```text
Business Rules & Constraints  →  Curated Component Library  →  Structured AI Prompts  →  Generated UI  →  BA-Led Review & UAT
         (BA owns)                    (BA + Tech curate)           (BA authors)         (AI assists)        (BA validates)
```

**What we deliberately did *not* do:** manual pixel-pushing in Figma or Canva for production screens.  
**What we did instead:** treat the frontend as a **governed generation problem**—where the BA defines the rules of the game, and the AI code assistant executes within those boundaries.

#### 1. Curated UI Component Library (Design System as Code)

Before any screen generation, I co-defined a **pre-approved component inventory** that AI assistants were required to compose from:

- **React + TypeScript** module structure (`/admin`, `/educator`, `/learner`)
- **Shadcn-UI** primitives and patterns (forms, cards, dialogs, data tables)
- **Ant Design** enterprise components where density and admin workflows demanded it
- Shared layout shells, role-based routing guards, and reusable feedback patterns (loading, empty, error states)

This library acted as the **single source of UI truth**—eliminating one-off styling drift and ensuring every generated interface remained on-brand and maintainable.

#### 2. Prompt-Driven System Design (BA as AI Orchestrator)

For each feature, I authored **structured generation briefs** that specified:

| Prompt Dimension | BA-Defined Content |
|----------------|-------------------|
| **Actor & permission** | `ADMIN` / `EDUCATOR` / `USER` route scope |
| **UI constraints** | Which components from the library; layout grid; mobile breakpoints |
| **System states** | Loading, empty, validation error, success, unauthorized |
| **Business rules** | Field validation, workflow guards, API contract expectations |
| **Acceptance criteria** | Testable conditions for sign-off |

I operated as the **human-in-the-loop bridge** between stakeholders and the AI code assistant—translating workshop outcomes into precise prompts, reviewing diffs for requirement drift, and rejecting outputs that violated predefined constraints (e.g., missing `.webm` validation messaging, incorrect error-tag taxonomy).

**Outcome:** ~faster iteration cycles, consistent UX across 12+ Admin modules, and a traceable line from user story → prompt spec → shipped component.

### Requirement Analysis (Business Logic Layer)

- **Codified non-negotiable system constraints** as acceptance criteria:
  - Speaking pipelines accept **`.webm` audio only** (`WebmAudioValidator` enforced server-side).
  - AI scoring compares **`rawText` (ASR)** vs **`targetText` (canonical)**—never inverted in prompts.
  - Pronunciation errors use **standardized DB tags** (`L_N`, `S_X`, `CH_TR`, `V_D_CONFUSION`)—not free-text labels.
- **Authored user stories** across three actors (`ADMIN`, `EDUCATOR`, `USER`) with Given/When/Then acceptance criteria and testable sign-off conditions.
- **Mapped business rules to entities**: `learning_unit`, `challenge_bank`, `error_tag`, `speaking_attempt`, `system_config`, `custom_learning_path`.

### System Design (Architecture & Process Layer)

- **4-Pillar Admin Operations Architecture**

  | Pillar | Capability | Business Outcome |
  |--------|------------|------------------|
  | **Content Lifecycle** | Chapter → Quiz → Question Bank, Entry Test, Achievements, Minigames | Curriculum owned by ops, not developers |
  | **Identity & Access** | User/role management (`ADMIN`, `EDUCATOR`, `USER`) | Segregated duties per actor |
  | **AI Operations** | AI Config (prompts, Groq models) + AI Monitor (latency, accuracy logs) | Tunable AI without redeployment |
  | **Quality & Engagement** | Regional error tags, feedback, analytics | Continuous improvement loop |

- **Educator Custom Path Rules** — Entry-test accuracy by error category → AI roadmap feedback → auto-assigned LEVEL units by `errorTag` + difficulty.
- **Unified Excel Templates** — One Speaking/Writing header schema for Admin import/export and API parity.
- **Learner Funnel** — Registration → Region onboarding → Entry Test → Personalized Roadmap → Daily Challenge → Tournament/Leaderboard → Achievements.

### BA Tool Stack — Modern, AI-Augmented Workflow

| Category | Tool / Practice | Role in This Project |
|----------|-----------------|----------------------|
| **Process Modeling** | **Lucidchart** · **Draw.io** | Actor–feature maps, swimlane flows (Admin/Educator/Learner), ASR→Groq sequence diagrams, deployment sketches |
| **Component Governance** | **Shadcn-UI** · Ant Design · TypeScript modules | Predefined design-system inventory that bounded all AI-generated UI output |
| **AI Prompts & Generation** | **Cursor AI** · Prompt-Driven System Design | Structured generation briefs → Admin/Educator/Learner interfaces composed strictly from the curated component library |

> **Note on traditional UI tools:** Figma and Canva were **not** used for manual screen design. Visual consistency was achieved through **component-library governance + AI-assisted generation**, with the BA retaining final authority on layout logic, states, and business-rule compliance.

### Before vs After — Traditional BA vs AI-Augmented BA

| Dimension | Traditional BA Approach | AI-Augmented BA Approach *(This Project)* |
|-----------|-------------------------|-------------------------------------------|
| **UI delivery** | Static mockups in design tools → dev handoff → interpretation gaps | **Prompt-driven generation** from a curated React + Shadcn-UI library under BA-defined constraints |
| **Design artifacts** | High-fidelity Figma/Canva screens per page | **Component inventory + generation briefs** (actor, states, rules, acceptance criteria) |
| **BA–Dev handoff** | PDF/spec pack → waiting for implementation | **Human-in-the-loop review** of AI-generated diffs; reject on requirement drift |
| **Consistency control** | Style guide PDFs; manual QA for UI drift | **Design system as code** — AI may only compose pre-approved components |
| **Iteration speed** | Multi-day cycles per screen revision | **Same-day prompt → generate → validate** loops across 12+ Admin modules |
| **Process documentation** | Lucidchart/Draw.io swimlanes (unchanged) | Lucidchart/Draw.io for flows **plus** prompt specs as living UI requirements |
| **Requirement traceability** | Story → mockup → ticket → code | Story → **prompt spec** → generated component → UAT |
| **BA value-add** | Document *what* to build | **Govern *how* AI-built software must behave** — constraints, states, business rules |
| **Risk management** | Review finished UI late in sprint | **Early constraint enforcement** (e.g., `.webm`-only uploads, standardized error tags) embedded in prompts |
| **Skill signal for employers** | Wireframing · documentation · workshop facilitation | **Prompt-Driven System Design** · component governance · AI orchestration · next-gen SDLC fluency |

**Keywords for ATS:** IT Business Analyst · **Prompt-Driven System Design** · **AI-Driven UI Generation** · Requirement Analysis · User Stories · Acceptance Criteria · Component Library Governance · **Shadcn-UI** · **Cursor AI** · **Lucidchart** · **Draw.io** · Human-in-the-Loop · UAT · Stakeholder Management · AI-Augmented SDLC

---

## 4. Core System Flows

> _Insert process flow diagrams (Lucidchart / Draw.io exports) in the sections below._

### 4.1 Admin Flow — System Operations & Content Lifecycle

```
Login (ADMIN) → Dashboard Overview
    → Content: Challenge Bank | Chapters | Quizzes | Entry Test | Minigames
    → Taxonomy: Regional Error Tags (N/L, S/X, …)
    → AI Ops: Configuration (Groq keys, prompts) | Monitor (ASR + LLM latency)
    → Governance: Users & Roles | Achievements | Feedback | Settings
```

**Key steps:**

1. **Curate error taxonomy** — Admin maintains `ERROR_TAG` records linked to regional pronunciation patterns.
2. **Build curriculum** — Create chapters (levels), attach quizzes, import speaking/writing items via Excel templates.
3. **Configure AI** — Set Groq model, fallback chain, and pronunciation system prompts (with `{availableErrorTags}` injection from DB).
4. **Publish & observe** — Learner attempts write to `speaking_attempt`; Admin reviews AI Monitor metrics and adjusts prompts/models without code changes.
5. **Reward design** — Attach achievements to quiz completion; manage minigame content pools.

---

### 4.2 Educator Flow — Progress Monitoring & Custom Learning Paths

```
Login (EDUCATOR) → Student Roster
    → View learner profile & pronunciation history
    → Review entry-test / quiz performance
    → Design Custom Path (per student or cohort rules)
    → Manage content subset: Challenge Bank | Chapters | Quizzes | Roadmap Rules
    → Interact: Messages / feedback threads
```

**Key steps:**

1. **Monitor** — Track which error categories (N/L, S/X, …) each learner struggles with.
2. **Diagnose** — Use speaking attempt logs and ASR transcripts to validate AI feedback quality.
3. **Intervene** — Open Custom Path Designer to reorder or emphasize specific LEVEL units.
4. **Communicate** — Send guidance via educator messaging module.
5. **Iterate** — Adjust roadmap rules (if-this-then-that placement logic) based on cohort analytics.

---

### 4.3 Learner Flow — Pronunciation Practice & Gamification Roadmap

```
Register / Login (USER) → Region Onboarding
    → Entry Test (voice, .webm) → ASR + Groq analysis
    → AI Roadmap Feedback + Custom Learning Path assigned
    → Roadmap / Quiz Practice (Speaking: record .webm → ASR → Groq feedback)
    → Gamification: Daily Challenge | Tournament | Leaderboard | Achievements
    → Minigames: Word Challenge | Matching Pairs | Sentence Completion | …
    → Profile | Friends | Mailbox | Feedback
```

**Key steps:**

1. **Baseline assessment** — Entry test captures pronunciation samples; system maps errors to standardized tags.
2. **Personalized path** — Learner receives AI-generated summary and a sequenced level roadmap.
3. **Deliberate practice** — Each speaking item runs: **Record → Validate `.webm` → Local ASR → Groq pedagogical feedback → Score & progress**.
4. **Retention loop** — Streaks, badges, tournaments, and mini-games reinforce daily practice.
5. **Consent & telemetry** — Optional audio storage (Firebase) and `speaking_attempt` logging power educator/admin analytics.

---

## 5. System Architecture & Technologies

### Repository Structure

```text
Capstone_git_real/
├── BE_SP26SE049/                          # Spring Boot API
├── FE_SP26SE049/                          # React Web Portal (Admin · Educator · Learner)
├── CAPSTONE-SP26SE049-REACTNATIVE_SP26SE049/  # Expo Mobile App
└── README.md
```

### Frontend (Web)

| Technology | Purpose |
|------------|---------|
| **React 18 + Vite** | Admin, Educator, and Learner web portals |
| **TypeScript / Ant Design** | Type-safe UI with modular role-based layouts |
| **React Router v6** | Protected routes per role (`/admin`, `/educator`, `/learner`) |
| **Firebase Storage SDK** | Learner audio artifact upload (env-driven config) |
| **Framer Motion / Recharts** | UX polish and analytics visualization |

### Mobile

| Technology | Purpose |
|------------|---------|
| **React Native (Expo)** | Cross-platform learner experience |
| **Expo Router** | File-based navigation (auth, tabs, entry test) |
| **Async Storage** | Token and session persistence |

### Backend

| Technology | Purpose |
|------------|---------|
| **Spring Boot 3** | REST API, security, service layer |
| **PostgreSQL + Liquibase** | Relational schema with versioned migrations |
| **Spring Security + JWT** | Role-based access (`ROLE_ADMIN`, `ROLE_EDUCATOR`, `ROLE_USER`) |
| **Firebase Admin SDK** | Server-side audio storage to Firebase bucket |
| **Apache POI** | Excel template generation & bulk import for question banks |
| **OpenAPI / Swagger** | API documentation for cross-team integration |

### AI / ML Pipeline

| Component | Role |
|-----------|------|
| **Local ASR (Parakeet / HF Space)** | Vietnamese speech-to-text + word-level alignment |
| **Groq Cloud LLM** | Real-time pronunciation feedback, quiz explanations, entry-test summaries |
| **`system_config` table** | Runtime AI prompts & model selection (no hardcoded secrets) |
| **`speaking_attempt` telemetry** | ASR latency, Groq latency, accuracy rate for AI Monitor |
| **`.webm` enforcement** | `WebmAudioValidator` on all upload endpoints |

### Gamification

| Layer | Implementation |
|-------|----------------|
| **Roadmap visualization** | Interactive level map (web) with progress states |
| **Mini-games** | Word Challenge, Matching Pairs, Sentence Completion, Conversation Sim, Word Guess |
| **Competitive play** | Tournaments, leaderboards, daily challenges |
| **Reward system** | Achievements, badges, XP, quiz-attached rewards |
| **Godot / game engine integration** | Immersive pronunciation modules & roadmap nodes (API-Godot integration branch) |

---

## 6. Setup Instructions

### Prerequisites

- **Java 17+**, **Maven 3.9+**
- **Node.js 18+**, **npm**
- **PostgreSQL** (local or cloud)
- API keys via `.env` (see `.env.example` in each sub-project): `JWT_SECRET`, `GROQ_API_KEY`, `PGPASSWORD`, Firebase credentials, OAuth client IDs, etc.

### Backend

```bash
cd BE_SP26SE049
cp .env.example .env          # Fill in secrets locally — never commit .env
mvn spring-boot:run           # Default port: 8082
# Swagger UI: http://localhost:8082/swagger-ui.html
```

### Frontend (Web)

```bash
cd FE_SP26SE049
cp .env.example .env.local      # VITE_API_URL, VITE_FIREBASE_*, VITE_GOOGLE_CLIENT_ID, …
npm install
npm run dev                     # Default: http://localhost:5173
```

### Mobile (Expo)

```bash
cd CAPSTONE-SP26SE049-REACTNATIVE_SP26SE049
cp .env.example .env            # EXPO_PUBLIC_API_URL, OAuth IDs
npm install
npx expo start
```

### Quick Verification Checklist

- [ ] Backend starts with valid `JWT_SECRET` (required — no fallback)
- [ ] Admin can log in at `/admin` and load AI Config page
- [ ] Learner speaking quiz rejects non-`.webm` uploads
- [ ] Groq feedback returns JSON with `accuracy`, `feedback`, `isCorrect`
- [ ] `.env` files are **not** tracked by Git

---

## Security & Configuration Notes

- All secrets are **environment-driven**; see `.env.example` templates in each repository.
- `firebase-service-account.json` must remain local and gitignored.
- Rotate any credentials previously committed before publishing to a **public** GitHub repository.

---

## License & Attribution

Capstone academic project by **Phan Hoàng Duy Kha** — FPT University Ho Chi Minh City · FPT Software Academy, SP26SE049.  
For portfolio and interview demonstration purposes.

---

<p align="center">
  <strong>SpeakVN Journey</strong> — From regional error patterns to measurable pronunciation mastery.
</p>
