---
title: Technical Specification — Integration, Microsoft SSO Authentication, and Project Lead Assignment for ReleaseTracker
lang: en
version: 1.0
date: 2026-10-12
author: Jhon Orellana
reviewers: Ameet Mehta, Yarhoslav Muñoz, Luis Herrera Paitan
status: Technical Proposal / Under Review
---

# Technical Specification — Integration, Microsoft SSO Authentication, and Project Lead Assignment

**Product:** ReleaseTracker (Project & Release Control)  
**Target System:** Jira Analytics Dashboard (`https://jira-analytics.payevo.com`)  
**Identity Platform:** Microsoft Entra ID (Azure AD) — PaymentEvolution Domain  
**Technical Audience:** Ameet Mehta, Yarhoslav Muñoz, Luis Herrera Paitan, Jhon Orellana  

---

## 1. Introduction and Purpose

This document formalizes the technical specifications required for the evolution and integration of **ReleaseTracker**, in compliance with the agreements derived from the meeting with Ameet Mehta:

* **Commitment #3:** Prepare the specification to allow sign-in (*login*) using PaymentEvolution corporate Microsoft credentials.
* **Commitment #4:** Prepare the specification to assign a *Project Lead* to each project, defining their relationship with the authenticated user and their permissions model.
* **Commitment #5:** Document and evaluate the architectural alternatives for integrating ReleaseTracker within the **Jira Analytics Dashboard** platform.
* **Commitment #6:** Establish the technical basis for coordination and joint evaluation with **Yarhoslav Muñoz (Yarhos)** and **Luis Herrera Paitan**.

> [!NOTE]
> **Immediate Delivery Scope:**  
> According to Ameet's clarification, this deliverable constitutes the **formal technical architecture and design specification**. The purpose is to leave a complete, transferable, and validated technical definition before the vacation period, allowing the team to evaluate or continue the implementation autonomously.

---

## 2. Application Ecosystem Context

Two complementary systems currently coexist within PaymentEvolution's engineering area:

```mermaid
flowchart LR
    subgraph JA [Jira Analytics Dashboard]
        JA_Auth[Microsoft Entra ID SSO]
        JA_Admin[User & Role Management: Exec, Viewer]
        JA_Boards[Connection to Jira Boards: ADMNAPI, RPS, etc.]
        JA_Metrics[Agile Metrics: Sprints, Velocity, Predictability]
    end

    subgraph RT [ReleaseTracker]
        RT_Matrix[Multi-Environment Matrix: MOJA, TATU, SITA, PROD]
        RT_Health[Real-Time Health Calculation: Blocked, At Risk]
        RT_Client[Decoupled Commercial Activation: Growth, Basic, Plus Plans]
        RT_Follow[Tracking of Actions, Owners, and Blockers]
    end

    JA -. "Integration Opportunity" .- RT
```

1. **Jira Analytics Dashboard (`https://jira-analytics.payevo.com`):**
   * Production corporate application aimed at delivery visibility and agile flow (Sprints, Velocity, Predictability, Carryover, Cycle Time).
   * Already has federated authentication through **Microsoft SSO** (`@paymentevolution.com` and `@corp.paymentevolution.com` accounts).
   * Already has an administration module with a user directory, roles (`Exec`, `Viewer`), and linking to Jira identities.
2. **ReleaseTracker:**
   * System specialized in **deployment and release control**.
   * Solves the gap that Jira does not cover: the physical state of artifacts across the infrastructure pipeline (`MOJA` → `TATU` → `SITA` → `PROD`), sign-off control (QA and PO), decoupled commercial activation by plans, and resolution of operational blockers.

---

## 3. Authentication Specification: Microsoft SSO (Commitment #3)

### 3.1 Corporate Identity Architecture
ReleaseTracker authentication will be integrated with PaymentEvolution's **Microsoft Entra ID (Azure AD)** tenant using the **OAuth 2.0 / OpenID Connect (OIDC)** protocol.

* **Tenant ID:** PaymentEvolution corporate directory.
* **Authorized email domains:**
  - `*@paymentevolution.com`
  - `*@corp.paymentevolution.com`
* **Access restriction:** Access will be denied to any external or personal Microsoft account.

### 3.2 Recommended Authentication Flow

The *Authorization Code Flow with PKCE* is specified, compatible with ReleaseTracker's current architecture (Angular SPA Frontend + Laravel REST API Backend):

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Browser)
    participant Angular as Frontend (Angular)
    participant Laravel as Backend (Laravel API)
    participant Azure as Microsoft Entra ID (IdP)
    participant DB as MySQL Database

    User->>Angular: Click on "Sign in with Microsoft"
    Angular->>Azure: OAuth2 / Authorize Redirect (Client ID, Redirect URI, Scopes)
    Azure->>User: Microsoft corporate login screen (MFA / SSO)
    User->>Azure: Valid credentials
    Azure->>Angular: Redirect with Authorization Code (Auth Code)
    Angular->>Laravel: POST /api/v1/auth/microsoft/callback (code)
    Laravel->>Azure: Exchange Auth Code for Access Token + ID Token
    Azure-->>Laravel: Validated tokens (email, name, oid)
    Laravel->>DB: Sync / Find user by email in 'people' and 'users' tables
    Laravel->>DB: Generate Sanctum token (personal_access_tokens)
    Laravel-->>Angular: Success response + Sanctum Bearer Token + User Profile
    Angular-->>User: Session started and navigation enabled
```

### 3.3 Required Microsoft Graph Scopes
For the standard operation of ReleaseTracker, only basic read permissions without administrative privileges are required:
* `openid`: Identification compliant with OIDC.
* `profile`: Reading the user's display name (`displayName`).
* `email`: Primary corporate email address.
* `User.Read`: Reading the basic profile in Microsoft Graph.

### 3.4 Automatic Synchronization with the `people` Table
When a user authenticates for the first time with their PaymentEvolution email:
1. The backend checks whether the `email` exists in the [`people`](file:///c:/PROYECTOS/ReleaseControl_01/database/release_control_db_06.sql#L665) table.
2. **If it exists:** `display_name` is updated if there were changes in Microsoft Entra ID and the session is linked.
3. **If it does not exist:** A record is automatically created in `people` with:
   * `display_name`: Name coming from Microsoft.
   * `email`: Authenticated corporate email.
   * `is_active`: `1` (active).
4. The sign-in event is logged in [`audit_events`](file:///c:/PROYECTOS/ReleaseControl_01/database/release_control_db_06.sql#L57).

---

## 4. Specification: Project Lead Assignment and Relationship with the Authenticated User (Commitment #4)

### 4.1 Definition and Role of the *Project Lead*
The **Project Lead** is the person responsible for the lifecycle, scope, and deliveries of an engineering project in ReleaseTracker.

In the ReleaseTracker database, this role is already structured through the column:
```sql
projects.owner_person_id -> BIGINT UNSIGNED REFERENCES people(id)
```

### 4.2 Roles and Permission Levels Matrix (RBAC)

To maintain full consistency with the roles observed in the administration of *Jira Analytics Dashboard*, the following model is defined:

| System Role | Role Source | Permission Scope in ReleaseTracker |
|---|---|---|
| **`Admin`** | Assigned in administration (e.g., Jhon, Ameet, Yarhos) | Full control: Create/edit any project, modify catalogs, reassign Project Leads, configure environments. |
| **`Exec` / `Project Lead`** | User assigned in `projects.owner_person_id` | **Management of their Project:** Create and edit releases, add/modify release items, update environment states, assign follow-ups, and confirm activations for their project. |
| **`Viewer` / Collaborator** | Default authenticated corporate accounts | **Read-Only:** View dashboard, environment matrix, filters, and export. Cannot alter states or configurations. |

### 4.3 Business Rules for Project Lead Assignment

1. **Eligibility:**
   * A Project Lead must necessarily be an active user registered in `people` with a verified corporate email.
   * The dropdown list in the project configuration will only display users with `is_active = 1`.
2. **Relationship with the Authenticated User:**
   * When an authenticated user enters the application, the system evaluates:
     ```php
     $isProjectLead = ($project->owner_person_id === $authenticatedUser->person_id);
     $isAdmin = $authenticatedUser->hasRole('admin');
     ```
   * If `$isProjectLead || $isAdmin` is true, editing actions are enabled (status change buttons in the matrix, release creation, assignment of owners).
   * If false, the user views the project in **analytical read-only** mode.
3. **Personalized Views ("My Projects"):**
   * The main project selector in the frontend will include a tab or quick filter:
     * **"My Projects":** Projects where `owner_person_id == current_user_id`.
     * **"All Projects":** Full catalog of available projects.

---

## 5. Specification: Integration Alternatives in Jira Analytics Dashboard (Commitment #5)

Based on the analysis of the structure and navigation of *Jira Analytics Dashboard* (`https://jira-analytics.payevo.com`), three technical integration alternatives are evaluated:

---

### Alternative A: Subdomain Integration and Federated SSO (*Hub & Spoke* Approach) — **Recommended for Phase 1**

```mermaid
flowchart TD
    subgraph Browser [User Browser]
        Nav[Sidebar Navigation Bar]
    end

    subgraph Portal [jira-analytics.payevo.com]
        Menu1[Delivery & Predictability]
        Menu2[Flow & Cycle Time]
        MenuRT["🚀 Release Control (Link)"]
    end

    subgraph RT_App [releases.payevo.com / release-tracker.payevo.com]
        UI[ReleaseTracker Angular Frontend]
        API[Laravel API Backend]
        DB[(MySQL release_control_db)]
    end

    subgraph IdP [Microsoft Entra ID]
        Auth[Shared Corporate Session]
    end

    Browser --> Portal
    MenuRT -- "Smooth navigation / Same tab" --> UI
    Portal -. "Same IdP / SSO Cookie" .- Auth
    RT_App -. "Same IdP / SSO Cookie" .- Auth
    UI --> API --> DB
```

#### Description:
* ReleaseTracker is deployed as an independent web service under the official corporate subdomain (e.g., `https://releases.payevo.com` or `https://release-tracker.payevo.com`).
* In the Jira Analytics sidebar menu (where *Delivery & Predictability*, *Quality & Reliability*, etc. appear), a new item is added: **"Release Tracker"** or **"Release Control"**.
* Both systems share the same Azure AD configuration. Having signed in to Jira Analytics, the user seamlessly moves to ReleaseTracker via SSO without needing to authenticate again.

#### Advantages:
* **Zero regression risk:** Does not modify the internal source code or deployment of the current Jira Analytics Dashboard.
* **Technological independence:** ReleaseTracker maintains its current stack (Laravel 10 + Angular + MySQL) without forcing rewrites.
* **Immediate implementation:** Only requires registering the DNS record, deploying the container/server, and adding the link in the sidebar menu.

#### Disadvantages:
* The top navigation bar and header are rendered in the ReleaseTracker application (requires adjusting CSS styles to blend with the dark color palette of Jira Analytics).

---

### Alternative B: Integration as an Embedded Module via Iframe and *Token Bridge* — **Recommended for Phase 2**

#### Description:
* An internal route is created within Jira Analytics: `https://jira-analytics.payevo.com/dashboard/releases`.
* This view loads ReleaseTracker inside an `<iframe>` container integrated into the main layout of the dashboard.
* The host application securely transmits the authentication token via `window.postMessage`.

#### Advantages:
* Fully integrated user experience: the Jira Analytics sidebar menu and top bar remain permanently visible.
* Does not require rewriting the logic, the Angular components, or the Laravel API.

#### Technical Considerations:
* The `Content-Security-Policy: frame-ancestors 'self' https://jira-analytics.payevo.com` header must be properly configured to allow secure embedding and prevent *clickjacking* attacks.

---

### Alternative C: Native Component Integration (Micro-Frontend / Direct API) — **Long-Term Vision**

#### Description:
* The Jira Analytics frontend directly incorporates ReleaseTracker screens as native components consuming the Laravel REST API (`/api/v1/...`).
* Environment matrix and state data are queried directly from the ReleaseTracker backend.

#### Advantages:
* Absolute visual consistency and deep bidirectional integration (e.g., directly linking Jira Analytics Sprint cards with rows in the ReleaseTracker matrix).

#### Disadvantages:
* Higher development effort and code interdependence between both teams.

---

### Comparative Table of Alternatives

| Criterion | Alternative A: Subdomain + SSO | Alternative B: Embedded / Iframe | Alternative C: Native Components |
|---|:---:|:---:|:---:|
| **Delivery Time** | ⚡ **Fast (1–2 days)** | 🟡 Moderate (3–5 days) | 🔴 High (2–3 weeks) |
| **Risk to Jira Analytics** | 🟢 None | 🟢 Very low | 🟡 Medium |
| **User Experience** | 🟡 URL transition | 🟢 100% Unified | 🟢 100% Native |
| **Deployment Independence** | 🟢 Full | 🟢 Full | 🔴 Coupled |
| **Current Code Reuse** | 🟢 100% of existing code | 🟢 100% of existing code | 🟡 Backend only |

> [!TIP]
> **Strategic Recommendation:**  
> Adopt **Alternative A (Subdomain with shared SSO)** as an immediate milestone. It allows making the tool available in production right away without touching the Jira Analytics codebase, while leaving the transition to **Alternative B** planned based on feedback from Yarhos and Ameet.

---

## 6. Data Synergy between Jira and ReleaseTracker

The *Delivery & Predictability* screen of Jira Analytics (Image 4) shows that the dashboard actively monitors Jira boards identified by prefixes:
`ADMNAPI`, `BB`, `BBB`, `DAS`, `FINTC`, `ONB`, `PWRUN`, `PR`, `RPS`.

In the ReleaseTracker database:
* The [`release_items`](file:///c:/PROYECTOS/ReleaseControl_01/database/release_control_db_06.sql#L832) table already has the [`jira_key`](file:///c:/PROYECTOS/ReleaseControl_01/database/release_control_db_06.sql#L842) (e.g., `RPS-298`) and [`jira_url`](file:///c:/PROYECTOS/ReleaseControl_01/database/release_control_db_06.sql#L843) columns.
* There is full consistency between the boards monitored in Jira Analytics and ReleaseTracker items (e.g., `ADMNAPI` corresponds to item `#4` *AdminAPI Improvements*, `PWRUN` corresponds to *Payrun History*, `RPS` corresponds to *Reports*).

This alignment enables in the future:
1. Direct navigation from Jira Analytics to the environment deployment status of that ticket in ReleaseTracker.
2. Automatic detection in Jira Analytics of whether a ticket completed in a sprint is actually promoted to `PROD` and whether it is active for clients.

---

## 7. Handover and Coordination Plan with Yarhos and Luis (Commitment #6)

To facilitate technical evaluation and an orderly handover, the following *Hand-off Package* is defined:

### 7.1 Components to Provide
1. **Functional and Architecture Documentation:**
   * PRD v1.0 ([EN](file:///c:/PROYECTOS/ReleaseControl_01/Documents/PRD_Project_and_Release_Control_Local_MVP_v1.0_EN.md) / [ES](file:///c:/PROYECTOS/ReleaseControl_01/Documents/PRD_Project_and_Release_Control_Local_MVP_v1.0_ES.md)).
   * Database Design v1.0 ([EN](file:///c:/PROYECTOS/ReleaseControl_01/Documents/Database_Design_Project_Release_Control_Local_MVP_v1.0_EN.md) / [ES](file:///c:/PROYECTOS/ReleaseControl_01/Documents/Database_Design_Project_Release_Control_Local_MVP_v1.0_ES.md)).
   * This Technical Specification for Integration and SSO.
2. **Source Code Repository:**
   * Backend: Laravel 10 with 17 migrations, seeders, and tested REST API.
   * Frontend: Angular with a modern interface, multi-environment support, dropdown filter persistence, and real-time health visualization.
3. **Database Baseline:**
   * SQL dump file [`database/release_control_db_06.sql`](file:///c:/PROYECTOS/ReleaseControl_01/database/release_control_db_06.sql) ready for immediate restoration in MySQL or MariaDB.

### 7.2 Discussion Points for the Technical Session with Yarhos
* **Point 1:** Confirm whether the Azure AD application registration used by `jira-analytics.payevo.com` can share its credentials (*Client ID* and *Tenant ID*) or whether it is better to register a dedicated application for ReleaseTracker within the same tenant.
* **Point 2:** Evaluate whether they prefer to deploy ReleaseTracker on an independent subdomain (*Alternative A*) or prepare the view for internal embedding (*Alternative B*).
* **Point 3:** Review whether the MySQL database service can be shared with the current Jira Analytics server or kept on a separate instance.

---

## 8. Summary of Work Objective Deliverables (Commitment #7)

With the formulation of these specifications, the ReleaseTracker work objective is backed by the following verifiable deliverables:

```
📦 Deliverables Package — ReleaseTracker v1.0
├── 📄 PRD_Project_and_Release_Control_Local_MVP_v1.0_EN.md (Requirements and Scope in English)
├── 📄 PRD_Project_and_Release_Control_Local_MVP_v1.0_ES.md (Requirements and Scope in Spanish)
├── 📄 Database_Design_Project_Release_Control_Local_MVP_v1.0_EN.md (DB Design in English)
├── 📄 Database_Design_Project_Release_Control_Local_MVP_v1.0_ES.md (DB Design in Spanish)
├── 📄 Especificacion_Tecnica_Integracion_SSO_ReleaseTracker_ES.md (Integration, SSO, and Project Lead)
├── 🗄️ database/release_control_db_06.sql (Full DB dump with real data and seeders)
└── 💻 backend/ + frontend/ (Working source code in the repository)
```

These deliverables fully comply with the directive agreed upon with Ameet, ensuring that knowledge, specifications, and code remain well structured and ready for their next deployment or integration phase.
