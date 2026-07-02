# Business Requirements Document

## Document Information

| Field               | Value                                                        |
| ------------------- | ------------------------------------------------------------ |
| **Project Name**    | SpeakVN Journey                                              |
| **Version**         | 1.1                                                          |
| **Author**          | Phan Hoàng Duy Kha (Business Analyst)                        |
| **Date**            | 29 June 2026                                                 |
| **Status**          | Draft — academic capstone deliverable; pending mentor review |
| **Context**         | FPT Capstone (SP26SE049), FPT University Ho Chi Minh City    |
| **Source of Truth** | Feature Inventory (FI-001 → FI-071)                          |

This BRD documents the **intended business scope and requirements** of a university capstone prototype. It does not represent a deployed enterprise product or verified production operations unless explicitly stated.

---

## 1. Executive Summary

SpeakVN Journey is an AI-assisted EdTech platform developed as a **capstone software project** to help Vietnamese learners practice pronunciation toward **clear, nationally intelligible Vietnamese**. The system addresses region-specific phonetic confusions through structured assessment, learning paths, educator oversight features, and gamified practice modules.

The implemented prototype supports three roles—**Learner**, **Educator**, and **Administrator**—each with distinct capabilities verified in the Feature Inventory. Learners complete voice-based assessments and practice activities; educator-facing features support progress review and path design; administrator-facing features support content, user, reward, and AI configuration management within the project scope.

The **intended value** of the system is to demonstrate how pronunciation practice, AI-assisted feedback, role-based portals, and progress visibility can be combined in a single full-stack application. Requirements in this document were derived from verified repository artifacts and the Feature Inventory, and were discussed and refined with the **project mentor** and **development team** during the capstone lifecycle.

---

## 2. Business Background

Vietnamese learners frequently retain pronunciation patterns associated with their region of origin. Confusion categories documented in the project include N/L, S/X, TR/CH, and D/GI/R distinctions, as well as tone and vowel quality issues. These patterns can reduce intelligibility in standard Vietnamese communication contexts.

Traditional pronunciation coaching often relies on one-to-one human instruction, which is difficult to repeat consistently and hard to observe across many learners in a structured way. The capstone team identified a need to **prototype** a digital platform that could:

- Establish a pronunciation baseline for a learner
- Deliver repeatable, structured practice
- Provide feedback aligned to recognized error categories
- Demonstrate educator review and intervention features
- Demonstrate administrator management of curriculum and AI settings through application interfaces

SpeakVN Journey was initiated as a **Capstone project** (FPT Software Academy, SP26SE049) to explore these needs through a multi-role, voice-first learning application with AI-assisted evaluation and gamification features.

---

## 3. Problem Statement

The problem domain this capstone project aims to address includes:

1. **Inconsistent pronunciation practice support** — Learners lack a standardized, repeatable digital way to identify and practice region-influenced speech errors.
2. **Limited demonstration of scalable coaching concepts** — The project seeks to show how digital tools could reduce reliance on ad hoc one-to-one instruction, without claiming real-world deployment at institutional scale.
3. **Limited structured progress visibility** — Without assessment and logging features, it is difficult to demonstrate how learner progress could be tracked in a software system.
4. **Limited educator visibility in digital form** — Educator features are needed to show how progress, error patterns, and remediation paths could be reviewed in a prototype.
5. **High change cost for content and AI settings** — The project aims to show that authorized admin users can manage curriculum and AI configuration through the application rather than only through code changes.
6. **Need for engagement mechanisms in a practice app** — Gamification and social features are included to support repeated practice within the capstone demonstration scope.

---

## 4. Business Objectives

The following objectives describe the **intended value** the system is designed to demonstrate. They do not claim achieved business results in a live production environment.

| ID    | Objective                                                                                                        | Evidence Basis                                                   |
| ----- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| BO-01 | Demonstrate a learner journey for assessing and practicing pronunciation toward intelligible standard Vietnamese | README — product purpose; FI-047, FI-048, FI-069                 |
| BO-02 | Demonstrate AI-assisted pronunciation feedback across speaking activities                                        | README — voice-first pipeline; FI-069                            |
| BO-03 | Demonstrate personalized learning paths based on assessment and educator input                                   | README — learner funnel; FI-035, FI-047, FI-050                  |
| BO-04 | Support learner engagement through gamification and social features in the prototype                             | README — daily challenge, tournament, leaderboard; FI-053–FI-063 |
| BO-05 | Demonstrate educator capabilities to review learners and define remediation paths                                | README — educator flow; FI-032–FI-046                            |
| BO-06 | Demonstrate administrator capabilities to manage content, users, rewards, and AI settings                        | README — admin pillars; FI-014–FI-031                            |
| BO-07 | Demonstrate progress tracking and analytics views within the application                                         | FI-025, FI-034, FI-049, FI-024                                   |
| BO-08 | Demonstrate secure, role-appropriate access to platform capabilities                                             | FI-001–FI-007; RoleCode: USER, EDUCATOR, ADMIN                   |

Quantitative business targets (e.g., market adoption, measured pronunciation improvement): **Need BA confirmation**.

---

## 5. Project Scope

This section defines the **business scope** of the SpeakVN Journey capstone prototype. Capabilities below are verified in the Feature Inventory (FI-001 → FI-071) and describe what the system is intended to enable from a business perspective. Detailed functions will be specified in later SRS and Functional Specification documents.

### In Scope

The capstone prototype is intended to demonstrate the following business capabilities:

| Business Capability | Business Description | Feature Inventory Reference |
|-------------------|----------------------|----------------------------|
| **User Identity & Authentication** | Enable users to establish accounts, verify identity, sign in securely, manage profiles, and access capabilities aligned with their role (Learner, Educator, Administrator). | FI-001–FI-007, FI-052 |
| **Personalized Learning Journey** | Guide each learner through a structured path from onboarding to sequenced practice, including placement-informed progression, educator-defined learning paths, pronunciation-focused practice, and foundational learning reference data. | FI-008–FI-012, FI-035, FI-047–FI-051, FI-067–FI-068 |
| **AI-Assisted Pronunciation Practice** | Support spoken Vietnamese practice with AI-driven evaluation and feedback to help learners improve pronunciation. | FI-013, FI-023, FI-048, FI-069, FI-070 |
| **Learning Assessment & Progress Tracking** | Determine initial learner proficiency and track learning advancement over time for learners and authorized stakeholders. | FI-047, FI-049, FI-051, FI-038 |
| **Gamification & Learner Engagement** | Encourage sustained participation through interactive learning activities, competition, recognition, peer connection, and in-application interaction. | FI-029, FI-053–FI-066 |
| **Educator Learning Management** | Enable educators to support assigned learners through progress review, instructional guidance, permitted content management, and learner communication. | FI-032–FI-046, FI-064 |
| **Administrative Content Management** | Enable administrators to govern users, learning content, engagement materials, AI-related settings, and learner-submitted platform feedback within the capstone prototype. | FI-014–FI-031, FI-027, FI-028, FI-065 |
| **Progress Monitoring** | Enable educators and administrators to review learner activity, learning progress, and pronunciation-related performance for capstone demonstration purposes. | FI-025, FI-034, FI-045, FI-053, FI-024 |

### Out of Scope

The following capabilities are intentionally outside the business objectives of this capstone project:

| Business Exclusion | Rationale |
|--------------------|-----------|
| **Commercial payment and subscription management** | No verified billing or monetization capability in the Feature Inventory. |
| **Integration with external Learning Management Systems (LMS)** | No verified LMS integration in the Feature Inventory. |
| **Production deployment and ongoing operational support** | The project is an academic capstone prototype; live production operations are not within verified scope. |
| **Enterprise reporting and business analytics** | Capstone-level progress monitoring is in scope; enterprise-grade business intelligence is not. |
| **Regional dialect specialization as a primary learning outcome** | README states the platform aims toward nationally intelligible Vietnamese, not dialect mastery as the end goal. |
| **Native desktop applications** | Not verified as a business delivery objective in the Feature Inventory. |

---

## 6. Stakeholders

Stakeholders below reflect the **academic capstone project context**. Only verified or directly evidenced roles are listed.

| Stakeholder          | Role                                                | Responsibilities                                                                                                                                                                                                                                                                    | Interest in the Project                                                                           |
| -------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Mentor**           | Academic / project supervisor                       | Review capstone scope, provide guidance on requirements and documentation quality, support demonstration readiness                                                                                                                                                                  | Ensure the project meets academic standards and presents a defensible BA and software deliverable |
| **Development Team** | Capstone implementation team                        | Build and integrate web, mobile, and backend features according to agreed scope; clarify technical feasibility with the BA                                                                                                                                                          | Deliver a working prototype aligned with verified features                                        |
| **Learner**          | End user (`USER`) in the prototype                  | Register and authenticate; complete Entry Test; follow roadmap and custom paths; practice speaking quizzes; use gamification and social features; manage profile; submit platform feedback; receive educator feedback                                                               | Experience the learner journey designed for pronunciation practice                                |
| **Educator**         | Instructional role (`EDUCATOR`) in the prototype    | View learners; monitor progress and pronunciation-related data; design custom learning paths and roadmap rules; use permitted content tools; send messages and structured feedback; review speaking attempts; create lesson plans; use assignment-related features where applicable | Demonstrate educator oversight and remediation support                                            |
| **Administrator**    | Platform management role (`ADMIN`) in the prototype | Manage users and educator accounts; maintain content, rewards, entry tests, error tags, and minigames; configure and monitor AI settings; triage user feedback; use bulk import/export and tournament admin features                                                                | Demonstrate operational management within the capstone application                                |

The BA author (Phan Hoàng Duy Kha) contributed requirement analysis and traceability documentation as part of the capstone team. This role is not listed separately as a runtime system stakeholder.

External email and OAuth providers support account lifecycle features but are not project stakeholders: **Need BA confirmation** for any formal third-party ownership beyond technical integration.

---

## 7. Business Processes

High-level business process domains derived from the Feature Inventory. These describe **intended process support in the prototype**, not deployed enterprise operations. No process notation (BPMN) is included per document scope.

### 7.1 User Authentication & Account Lifecycle

Prospective and existing users register, verify email, authenticate (credential or social), manage sessions, and recover passwords. Each user is assigned one of three roles that governs permitted activities in the application.

### 7.2 Learner Onboarding & Placement

New learners access the platform, optionally select or confirm regional context, and complete an **Entry Test** consisting of voice-recorded pronunciation steps. Results inform baseline error-pattern visibility and unlock subsequent learning content in the prototype.

### 7.3 Learning Journey & Practice

Learners progress through dialect-organized **roadmap levels**, complete **speaking quizzes**, and may follow **custom journeys** assigned by educators. A dedicated pronunciation practice experience supports ongoing skill rehearsal. Quiz completion can unlock rewards when defined pass criteria are met in the system.

### 7.4 AI Pronunciation Evaluation

Recorded learner speech is evaluated through a voice-first pipeline: audio validation, speech-to-text transcription, and AI-generated pedagogical feedback aligned to recognized error categories. Optional learner consent governs retention of speech samples for review. Administrators can adjust AI prompts and models through configuration features and review evaluation telemetry in the prototype.

### 7.5 Gamification & Retention

Learners can use **daily pronunciation challenges**, **weekly tournaments**, **leaderboards**, **achievements/badges**, and **minigames** (word challenge, matching pairs, sentence completion, word guess, conversation simulation) to support repeated practice within the capstone feature set.

### 7.6 Social Learning

Learners can discover peers, manage friend requests, exchange messages, and receive in-app notifications. Public friend profiles are available under verified friendship rules.

### 7.7 Educator Intervention

Educators can review learner rosters and individual profiles, analyze pronunciation and progress data, design custom learning paths, configure roadmap placement rules, manage instructional content within their scope, send messages and formal feedback, review speaking attempts, and maintain lesson plans. Assignment of learning content to learner groups is supported in the application; end-to-end classroom workflow requires BA confirmation.

### 7.8 Administration & Content Governance

Administrators can create and maintain curriculum structure (levels, quizzes, challenge banks, entry test items, error tags), rewards, and minigame content. They can manage user accounts, import/export bulk data, administer tournaments, triage learner platform feedback, and access analytics views. AI configuration and monitoring are included as capstone demonstration capabilities.

### 7.9 Feedback & Quality Loop

Learners can submit platform feedback for administrative review. Educators can send structured feedback visible in learner mailboxes. Speaking attempt history supports educator and administrative review within the prototype.

---

## 8. Business Requirements

Requirements are grouped by business domain. Priority reflects centrality to the verified learner funnel and README-stated capstone scope: **High** = core learning or security; **Medium** = engagement or educator/admin capabilities; **Low** = supplementary or partially verified capabilities.

Priorities were discussed and refined with the **project mentor** and **development team** based on capstone delivery feasibility.

---

### 8.1 Authentication & Access Control

| ID     | Title                   | Description                                                                                         | Business Rationale                                                               | Priority |
| ------ | ----------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------- |
| BR-001 | User Registration       | The system shall allow new users to register for a Learner account.                                 | Enables learner onboarding in the prototype.                                     | High     |
| BR-002 | Email Verification      | The system shall require email verification before full account use after registration.             | Supports accountable user identity in the capstone demo.                         | High     |
| BR-003 | Secure Authentication   | The system shall authenticate users via email/password and support session renewal and logout.      | Protects role-specific functions in the application.                             | High     |
| BR-004 | Social Authentication   | The system shall support sign-in via Google and Facebook.                                           | Reduces login friction in the prototype; verified in authentication feature set. | Medium   |
| BR-005 | Password Recovery       | The system shall allow users to reset forgotten passwords through email verification.               | Maintains account access without administrator intervention.                     | High     |
| BR-006 | Role-Based Access       | The system shall enforce three roles—Learner, Educator, Administrator—with segregated capabilities. | Demonstrates duty separation across capstone portals.                            | High     |
| BR-007 | Profile Management      | The system shall allow authenticated users to view and update their profile and change password.    | Supports learner context (e.g., region) for personalized content.                | Medium   |
| BR-008 | Administrator Bootstrap | The system shall support creation of an initial Administrator account for platform setup.           | Enables first-time environment setup for capstone demonstration.                 | Medium   |

---

### 8.2 Learning Journey

| ID     | Title                          | Description                                                                                                                    | Business Rationale                                                                   | Priority |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | -------- |
| BR-009 | Entry Test (Placement)         | The system shall provide a voice-based Entry Test to establish learner pronunciation baseline and unlock learning progression. | Core placement mechanism per README learner funnel.                                  | High     |
| BR-010 | Regional / Dialect Context     | The system shall support Vietnamese regional dialect context for organizing learning content.                                  | Aligns practice to learner background; verified dialect listing feature.             | High     |
| BR-011 | Learning Roadmap               | The system shall present a structured roadmap of levels/chapters with progress visibility.                                     | Guides learners through sequenced curriculum in the prototype.                       | High     |
| BR-012 | Speaking Quiz Practice         | The system shall provide speaking quizzes where learners record responses and receive evaluation outcomes.                     | Primary deliberate practice modality in the capstone.                                | High     |
| BR-013 | Quiz Completion & Rewards      | The system shall record quiz completion and grant linked achievements when defined pass criteria are met.                      | Links practice outcomes to motivation (verified pass threshold in feature evidence). | High     |
| BR-014 | Custom Learning Path (Learner) | The system shall allow learners to view and progress through educator-defined custom journeys.                                 | Demonstrates individualized remediation paths.                                       | High     |
| BR-015 | Learner Dashboard              | The system shall provide a consolidated learner home view of progress and active challenges.                                   | Improves navigation within the learner portal.                                       | Medium   |
| BR-016 | Pronunciation Practice Model   | The system shall provide a dedicated pronunciation practice experience for learners.                                           | Supports focused skill rehearsal beyond quizzes.                                     | Medium   |
| BR-017 | Error Tag Taxonomy             | The system shall maintain a catalog of standardized pronunciation error categories for reference and AI alignment.             | Enables consistent diagnosis language across regions (e.g., L_N, S_X).               | High     |

---

### 8.3 AI Pronunciation Evaluation

| ID     | Title                        | Description                                                                                         | Business Rationale                                              | Priority |
| ------ | ---------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | -------- |
| BR-018 | Voice-First Evaluation       | The system shall evaluate learner pronunciation from recorded audio and return actionable feedback. | Core differentiator of the capstone prototype.                  | High     |
| BR-019 | ASR Transcription            | The system shall transcribe learner speech as input to pronunciation evaluation.                    | Enables automated comparison against target utterances.         | High     |
| BR-020 | AI Pedagogical Feedback      | The system shall generate error-specific, pedagogical feedback (not generic pass/fail only).        | Improves learning value of each attempt in the demonstration.   | High     |
| BR-021 | Error-Category Alignment     | AI feedback shall reference standardized error tags maintained in the platform.                     | Consistent terminology for educator review and analytics views. | High     |
| BR-022 | Configurable AI Operations   | Administrators shall configure AI prompts and model selection without software redeployment.        | Demonstrates tunable AI behavior for capstone review.           | High     |
| BR-023 | AI Performance Monitoring    | Administrators shall review AI evaluation telemetry (e.g., latency, accuracy indicators).           | Supports prototype evaluation and demo explanation.             | High     |
| BR-024 | Optional Speech Data Consent | The system shall respect learner consent before retaining speech samples for dataset review.        | Demonstrates basic audio data governance in the prototype.      | Medium   |
| BR-025 | Text-to-Speech Support       | The system shall synthesize speech from text to support practice content delivery.                  | Assists learners who need model pronunciation audio.            | Medium   |
| BR-026 | Quiz Answer Explanation      | The system shall provide AI-generated explanations for quiz answers when requested.                 | Deepens understanding beyond pronunciation scoring.             | Medium   |

---

### 8.4 Gamification & Engagement

| ID     | Title                          | Description                                                                                                                                          | Business Rationale                                         | Priority |
| ------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------- |
| BR-027 | Daily Pronunciation Challenges | The system shall offer daily speaking challenges with completion tracking.                                                                           | Supports repeated practice in the capstone demo.           | High     |
| BR-028 | Weekly Tournaments             | The system shall run time-bound pronunciation tournaments with scoring and rankings.                                                                 | Demonstrates competitive practice features.                | Medium   |
| BR-029 | Leaderboards                   | The system shall display global and regional leaderboards with configurable ranking periods.                                                         | Demonstrates ranking and recognition features.             | Medium   |
| BR-030 | Achievements & Badges          | The system shall maintain an achievement catalog and track unlocked rewards per learner.                                                             | Demonstrates milestone recognition in the prototype.       | Medium   |
| BR-031 | Minigames                      | The system shall provide pronunciation-related minigames (word challenge, matching pairs, sentence completion, word guess, conversation simulation). | Adds variety to practice activities in the capstone scope. | Medium   |
| BR-032 | In-App Notifications           | The system shall deliver and manage read/unread notifications for users.                                                                             | Demonstrates in-app communication of events.               | Medium   |

---

### 8.5 Social Learning

| ID     | Title                 | Description                                                                                | Business Rationale                        | Priority |
| ------ | --------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------- | -------- |
| BR-033 | Friend Connections    | Learners shall send, accept, decline, and remove friend connections; block unwanted users. | Demonstrates peer connection features.    | Medium   |
| BR-034 | Friend Search         | Learners shall search for other users to connect with.                                     | Supports user discovery in the prototype. | Low      |
| BR-035 | Friend Messaging      | Friends shall exchange messages with conversation history.                                 | Demonstrates peer messaging capability.   | Medium   |
| BR-036 | Friend Public Profile | Learners shall view limited public profiles of confirmed friends.                          | Demonstrates controlled profile sharing.  | Low      |

---

### 8.6 Educator Operations

| ID     | Title                        | Description                                                                                    | Business Rationale                                                                                      | Priority |
| ------ | ---------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------- |
| BR-037 | Student Roster               | Educators shall view a list of assigned learners and individual profiles.                      | Foundation for educator review in the prototype.                                                        | High     |
| BR-038 | Progress Monitoring          | Educators shall access learner progress and pronunciation analytics.                           | Supports educator review during capstone demonstration.                                                 | High     |
| BR-039 | Custom Path Design           | Educators shall create and update personalized learning paths for individual learners.         | Demonstrates tailored remediation beyond default roadmap.                                               | High     |
| BR-040 | Roadmap Rules                | Educators shall define rules governing automatic level placement based on assessment patterns. | Demonstrates configurable placement logic.                                                              | Medium   |
| BR-041 | Educator Content Management  | Educators shall manage challenge banks, chapters, and quizzes within their authorized scope.   | Demonstrates delegated content management.                                                              | Medium   |
| BR-042 | Educator Messaging           | Educators shall exchange messages with learners.                                               | Demonstrates direct guidance channel.                                                                   | Medium   |
| BR-043 | Structured Educator Feedback | Educators shall send formal feedback visible in learner mailboxes.                             | Demonstrates documented instructional communication.                                                    | Medium   |
| BR-044 | Speaking Attempt Review      | Educators shall review learner speaking attempt history for quality assurance.                 | Supports review of AI feedback and learner performance.                                                 | High     |
| BR-045 | Lesson Planning              | Educators shall create and update lesson plans linked to instructional goals.                  | Demonstrates lesson planning capability.                                                                | Low      |
| BR-046 | Content Assignment           | Educators shall assign learning content to learner groups.                                     | Demonstrates assignment capability — **full workflow: Need BA confirmation** due to classroom data gap. | Low      |

---

### 8.7 Administration & Governance

| ID     | Title                           | Description                                                                                                     | Business Rationale                                                                                                     | Priority |
| ------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------- |
| BR-047 | User Administration             | Administrators shall create, view, update, and control status of user accounts including Educator provisioning. | Demonstrates identity management in the prototype.                                                                     | High     |
| BR-048 | Curriculum Administration       | Administrators shall manage levels, quizzes, challenge banks, and entry test questions.                         | Demonstrates content lifecycle management.                                                                             | High     |
| BR-049 | Reward Administration           | Administrators shall manage achievement catalog, visibility, and quiz attachments.                              | Demonstrates gamification content control.                                                                             | Medium   |
| BR-050 | Error Tag Administration        | Administrators shall create, update, and retire error tags.                                                     | Maintains diagnostic taxonomy used by the application.                                                                 | High     |
| BR-051 | Minigame Content Administration | Administrators shall manage minigame question pools by game type.                                               | Demonstrates engagement content management.                                                                            | Medium   |
| BR-052 | Bulk Data Import/Export         | Administrators shall import and export users, levels, challenge banks, and rewards via standardized templates.  | Supports efficient capstone test data setup.                                                                           | Medium   |
| BR-053 | Platform Analytics              | Administrators shall access aggregate analytics on users, progress, engagement, and error patterns.             | Supports capstone demonstration and project review.                                                                    | High     |
| BR-054 | Tournament Administration       | Administrators shall create, configure, finalize weekly tournaments and assign challenge content.               | Demonstrates governed competitive events.                                                                              | Medium   |
| BR-055 | User Feedback Triage            | Administrators shall review and update status of learner-submitted platform feedback.                           | Demonstrates feedback handling in the prototype.                                                                       | Medium   |
| BR-056 | Speaking Dataset Review         | Administrators shall review collected speech samples and summary statistics where consent applies.              | Supports capstone review of collected audio data.                                                                      | Medium   |
| BR-057 | System Health Visibility        | Administrators shall access system health indicators for operational awareness.                                 | Supports demo readiness — **note: partial mock data in verified implementation; full criteria: Need BA confirmation**. | Low      |

---

### 8.8 Learner Feedback & Communication

| ID     | Title                     | Description                                                                  | Business Rationale                                      | Priority |
| ------ | ------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------- | -------- |
| BR-058 | Learner Platform Feedback | Learners shall submit feedback about the platform for administrative review. | Captures prototype usability and defect input.          | Medium   |
| BR-059 | Learner Feedback Mailbox  | Learners shall view educator feedback in a dedicated mailbox.                | Demonstrates educator-to-learner communication channel. | Medium   |

---

### 8.9 Mobile Access

| ID     | Title                      | Description                                                                                                     | Business Rationale                                                     | Priority |
| ------ | -------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------- |
| BR-060 | Mobile Learner Application | The system shall provide a mobile learner application covering core journey, gamification, and social features. | Demonstrates multi-channel learner access in the capstone.             | Medium   |
| BR-061 | Mobile Character Creation  | Mobile onboarding shall support learner character/profile creation.                                             | Mobile-specific onboarding — **business rules: Need BA confirmation**. | Low      |

---

## 9. Business Constraints

Constraints below are verified in the Feature Inventory, README, or source evidence, or were agreed as capstone design targets through discussion with the **project mentor** and **development team**.

| ID    | Constraint                                                                                                                                                                                                                                                                                                                                                                                              | Evidence                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| BC-01 | **Role segregation** — Capabilities are restricted by Learner, Educator, or Administrator role.                                                                                                                                                                                                                                                                                                         | RoleCode enum; protected routes                                                                             |
| BC-02 | **Authentication required** — Most learning, educator, and admin functions require authenticated sessions.                                                                                                                                                                                                                                                                                              | Feature Inventory auth features                                                                             |
| BC-03 | **WebM-only audio input (design target)** — The system is intended to accept only `.webm` audio for speaking submissions to optimize upload bandwidth and web-based audio processing. The validation layer should explicitly reject `.wav` and other non-WebM formats with a clear, user-facing error. Full implementation alignment: **Need BA confirmation** (current validator behavior may differ). | Discussed with mentor and development team; aligned with README speaking pipeline; Feature Inventory FI-069 |
| BC-04 | **AI service dependency** — Pronunciation feedback depends on local ASR and Groq LLM availability.                                                                                                                                                                                                                                                                                                      | README; FI-069                                                                                              |
| BC-05 | **External storage dependency** — Audio artifacts rely on Firebase Storage configuration.                                                                                                                                                                                                                                                                                                               | README; FI-012, FI-069                                                                                      |
| BC-06 | **Email dependency** — Registration verification and password reset require email delivery.                                                                                                                                                                                                                                                                                                             | FI-001, FI-002, FI-005                                                                                      |
| BC-07 | **OAuth dependency** — Social login requires configured Google and Facebook identity providers.                                                                                                                                                                                                                                                                                                         | FI-004                                                                                                      |
| BC-08 | **Environment-based secrets** — Platform secrets (JWT, API keys, database credentials) must be supplied via environment configuration, not embedded in source.                                                                                                                                                                                                                                          | README security notes                                                                                       |
| BC-09 | **Standardized error taxonomy** — Pronunciation errors shall use platform-managed error tags, not ad hoc free-text labels as the primary classification.                                                                                                                                                                                                                                                | README; FI-011, FI-017, FI-022                                                                              |
| BC-10 | **Academic / capstone context** — Project scope is bounded by Capstone SP26SE049 deliverables and academic timeline.                                                                                                                                                                                                                                                                                    | README attribution                                                                                          |
| BC-11 | **JWT secret mandatory** — Backend operation requires a configured JWT secret with no documented fallback.                                                                                                                                                                                                                                                                                              | README setup checklist                                                                                      |

Google Cloud Run is mentioned in README as a possible deployment target; production operating constraints beyond the capstone demo: **Need BA confirmation**.

---

## 10. Assumptions

| ID    | Assumption                                                                                                                          | Evidence                                                        |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| AS-01 | Capstone reviewers and demo users have access to devices capable of recording audio for speaking activities.                        | Voice-first design across Entry Test, quizzes, daily challenges |
| AS-02 | Capstone reviewers and demo users have internet connectivity to use web and mobile clients.                                         | Client-server architecture                                      |
| AS-03 | Educator and administrator demo accounts can be prepared for capstone presentation.                                                 | Multi-role operational model in README                          |
| AS-04 | Groq and local ASR services are available during development and demonstration.                                                     | README AI pipeline                                              |
| AS-05 | Firebase Storage is available for audio artifact persistence in the project environment.                                            | README; storage features                                        |
| AS-06 | Email delivery is available for account lifecycle demonstration where required.                                                     | Verification and reset flows                                    |
| AS-07 | Curriculum content (levels, quizzes, challenges) is prepared by the capstone team for demonstration.                                | Content lifecycle features                                      |
| AS-08 | The project demonstrates practice toward intelligible standard Vietnamese rather than regional dialect mastery as the primary goal. | README project overview                                         |

Institutional adoption, market size, and post-capstone maintenance: **Need BA confirmation**.

---

## 11. Risks

Project-level risks relevant to the capstone deliverable. These are not code-quality assessments.

| ID    | Risk                                                                                                                          | Impact | Mitigation Direction                                                                                        |
| ----- | ----------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| RK-01 | **AI feedback quality variability** — Inconsistent or unhelpful AI feedback may weaken the capstone demonstration.            | High   | Admin AI config/monitor features (BR-022, BR-023); educator review (BR-044); mentor review before demo      |
| RK-02 | **Third-party AI/storage outage** — ASR, Groq, or Firebase unavailability may interrupt speaking features during demo.        | High   | Prepare fallback demo script; verify environment before presentation — **formal SLA: Need BA confirmation** |
| RK-03 | **Limited engagement during short capstone testing** — Gamification value may be hard to demonstrate with limited test users. | Medium | Use prepared test accounts and scripted demo flows (BR-027–BR-031)                                          |
| RK-04 | **Educator features under-demonstrated** — Educator analytics and custom path tools may receive limited testing time.         | Medium | Prepare educator demo scenario with mentor and development team                                             |
| RK-05 | **Data privacy concerns in academic demo** — Audio recording may raise consent and privacy questions during review.           | Medium | Consent-based retention (BR-024); explain capstone data handling to mentor                                  |
| RK-06 | **Incomplete classroom workflow** — Assignment features reference classroom grouping with unresolved data model status.       | Medium | BA confirmation and scope decision (FI-044); exclude from core demo if unresolved                           |
| RK-07 | **Scope creep from AI-augmented development** — Rapid feature growth may outpace formal BA sign-off.                          | Medium | Feature Inventory as single source of truth; traceability in Section 13                                     |
| RK-08 | **Post-capstone maintenance undefined** — Ownership after academic submission is unclear.                                     | Medium | **Need BA confirmation**                                                                                    |

---

## 12. Success Criteria

Success criteria below focus on **successful implementation and demonstration of system capabilities** within the capstone scope. They do not claim verified real-world business performance or quantitative KPIs.

| ID    | Success Criterion                                                      | Verification Approach                                                                                    | Expected Outcome                                                                                             |
| ----- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| SC-01 | Learners can complete the Entry Test and access the learning roadmap   | Demonstrate placement flow end-to-end; confirm roadmap unlock (FI-047, FI-049)                           | A registered Learner can complete the Entry Test and view an unlocked roadmap in the prototype               |
| SC-02 | Learners receive AI feedback after speaking practice                   | Demonstrate speaking quiz or evaluation flow; confirm feedback is returned (FI-069)                      | AI evaluation returns feedback after a valid speaking submission                                             |
| SC-03 | Learners can use repeat practice modalities                            | Demonstrate at least one of: daily challenge, speaking quiz, or minigame (FI-048, FI-053, FI-057–FI-061) | A Learner can complete a practice activity and see a recorded outcome in the application                     |
| SC-04 | Educators can monitor learner progress and intervene                   | Demonstrate educator analytics or custom path features (FI-034, FI-039)                                  | An Educator can view learner progress data and access at least one intervention feature                      |
| SC-05 | Administrators can manage content and AI settings without code changes | Demonstrate admin content CRUD and AI configuration screens (FI-023, FI-048)                             | An Administrator can update content or AI settings through the admin portal                                  |
| SC-06 | Role-appropriate access is enforced                                    | Demonstrate authorized and unauthorized access per role during capstone review                           | Each role can access only its permitted areas; restricted areas are blocked                                  |
| SC-07 | Platform feedback loop is operational                                  | Demonstrate learner feedback submission and admin review status update (FI-065, FI-027)                  | A Learner can submit feedback and an Administrator can view and update its status                            |
| SC-08 | Multi-channel learner access is available                              | Demonstrate critical learner journeys on web and mobile where implemented (FI-060)                       | Core learner flows are demonstrable on the web portal and/or mobile app as verified in the Feature Inventory |

Quantitative business KPIs (retention, accuracy improvement, adoption rates): **Need BA confirmation** — not evidenced in repository artifacts.

---

## 13. Traceability

Every Business Requirement maps to one or more Feature Inventory IDs.

| BR ID  | Related Feature Inventory                      | Notes                                         |
| ------ | ---------------------------------------------- | --------------------------------------------- |
| BR-001 | FI-001                                         | User Registration                             |
| BR-002 | FI-002                                         | Email Verification                            |
| BR-003 | FI-003, FI-006                                 | Login; refresh/logout                         |
| BR-004 | FI-004                                         | Social Login                                  |
| BR-005 | FI-005                                         | Forgot/Reset Password                         |
| BR-006 | FI-001–FI-007, FI-014–FI-046                   | Role enforcement across domains               |
| BR-007 | FI-052, FI-046                                 | Profile; educator settings share profile APIs |
| BR-008 | FI-007                                         | Admin Bootstrap                               |
| BR-009 | FI-047, FI-021                                 | Entry Test learner + admin                    |
| BR-010 | FI-010, FI-049                                 | Dialect listing; roadmap                      |
| BR-011 | FI-049, FI-051                                 | Roadmap; dashboard context                    |
| BR-012 | FI-048                                         | Speaking Quiz                                 |
| BR-013 | FI-048, FI-056, FI-020                         | Quiz complete; rewards                        |
| BR-014 | FI-050, FI-035                                 | Custom journey; educator path design          |
| BR-015 | FI-051                                         | Learner Dashboard                             |
| BR-016 | FI-067                                         | Pronunciation Model                           |
| BR-017 | FI-011, FI-022                                 | Public + admin error tags                     |
| BR-018 | FI-069, FI-048                                 | AI pipeline; quiz                             |
| BR-019 | FI-069                                         | ASR in pipeline                               |
| BR-020 | FI-069, FI-070                                 | AI feedback                                   |
| BR-021 | FI-011, FI-017, FI-022, FI-069                 | Error tag taxonomy                            |
| BR-022 | FI-023                                         | AI Configuration                              |
| BR-023 | FI-024, FI-025                                 | AI Monitor; analytics                         |
| BR-024 | FI-069, FI-030                                 | Consent; dataset review                       |
| BR-025 | FI-013                                         | TTS                                           |
| BR-026 | FI-070                                         | Quiz explanation                              |
| BR-027 | FI-053                                         | Daily Challenge                               |
| BR-028 | FI-054, FI-029                                 | Learner + admin tournament                    |
| BR-029 | FI-055                                         | Leaderboard                                   |
| BR-030 | FI-056, FI-020                                 | Achievements; admin rewards                   |
| BR-031 | FI-057, FI-058, FI-059, FI-060, FI-061, FI-026 | Minigames                                     |
| BR-032 | FI-066                                         | Notifications                                 |
| BR-033 | FI-062                                         | Friends                                       |
| BR-034 | FI-062                                         | Friend search                                 |
| BR-035 | FI-063                                         | Friend Chat                                   |
| BR-036 | FI-062                                         | Friend profile                                |
| BR-037 | FI-033                                         | Student roster                                |
| BR-038 | FI-034, FI-045                                 | Progress; analytics reports                   |
| BR-039 | FI-035                                         | Custom Path Designer                          |
| BR-040 | FI-036                                         | Roadmap Rules                                 |
| BR-041 | FI-037, FI-038, FI-039                         | Educator content tools                        |
| BR-042 | FI-041                                         | Educator messaging                            |
| BR-043 | FI-042, FI-064                                 | Educator feedback; learner mailbox            |
| BR-044 | FI-043                                         | Speaking attempt review                       |
| BR-045 | FI-040                                         | Lesson Plans                                  |
| BR-046 | FI-044                                         | Assignment — workflow gap noted               |
| BR-047 | FI-015, FI-016                                 | User + educator admin                         |
| BR-048 | FI-017, FI-018, FI-019, FI-021                 | Content admin                                 |
| BR-049 | FI-020                                         | Rewards                                       |
| BR-050 | FI-022                                         | Error tags admin                              |
| BR-051 | FI-026                                         | Minigame admin                                |
| BR-052 | FI-028                                         | Excel IO                                      |
| BR-053 | FI-014, FI-025                                 | Dashboard; analytics                          |
| BR-054 | FI-029                                         | Tournament admin                              |
| BR-055 | FI-027                                         | User feedback admin                           |
| BR-056 | FI-030                                         | Speaking dataset                              |
| BR-057 | FI-031, FI-009                                 | System health                                 |
| BR-058 | FI-065                                         | Learner platform feedback                     |
| BR-059 | FI-064                                         | Mailbox                                       |
| BR-060 | FI-047–FI-056, FI-062–FI-065, FI-067           | Mobile routes verified                        |
| BR-061 | FI-068                                         | Mobile character creation                     |

---

## 14. Future Enhancements

Items explicitly identified as incomplete, planned, or unresolved in repository artifacts:

| Item                                                         | Source                                            | Status                                              |
| ------------------------------------------------------------ | ------------------------------------------------- | --------------------------------------------------- |
| Feature Inventory document committed to `docs/`              | README Business Analysis Artifacts table          | Planned                                             |
| BRD formal mentor sign-off                                   | This document                                     | Pending review                                      |
| BPMN process models                                          | README artifacts table                            | Planned                                             |
| Use Case Specification                                       | README artifacts table                            | Planned                                             |
| Functional Specification                                     | README artifacts table                            | Planned                                             |
| ERD publication                                              | README artifacts table                            | Planned                                             |
| UAT test pack                                                | README artifacts table                            | Planned                                             |
| Godot / game-engine immersive modules                        | README technology section                         | **Need BA confirmation** — not in Feature Inventory |
| Full classroom management workflow                           | Feature Inventory FI-044; database migration note | **Need BA confirmation**                            |
| Production deployment on Cloud Run with live URLs            | README placeholders                               | **Need BA confirmation**                            |
| Quantitative business KPIs and production operating model    | Not evidenced in repository                       | **Need BA confirmation**                            |
| Full alignment of WebM-only audio policy with implementation | BC-03; Feature Inventory FI-069                   | **Need BA confirmation**                            |

No additional future enhancements are documented beyond the above.

---

_End of Business Requirements Document_
