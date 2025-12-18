# 🤖 AI Ops Triage — n8n Workflow (WhatsApp Simulation)

> **Operational AI Triage System built with n8n**
> Classifies, prioritizes, enriches and routes incoming messages to the correct operational queue.

---

## 📌 Overview

**AI Ops Triage** is an operational decision layer designed for companies that receive messages from multiple channels (WhatsApp, webchat, forms, etc.) and need to quickly:

* Understand what the user needs
* Assign priority, risk and SLA
* Route the case to the correct business queue
* Enrich context using external APIs (zero-cost)
* Keep decisions explainable and auditable

This project focuses on **system design, decision logic and adaptability**, not on a specific messaging tool.

---

## ⚠️ WhatsApp / Evolution API Limitation

The original requirement was to test the workflow via **WhatsApp using Evolution API**.

However, the provided **n8n test environment does not support Evolution API** due to version limitations.

### ✅ Implemented Solution

A **Livechat HTML simulator** was built to interact with the same **n8n Webhook**.

* The workflow remains **channel-agnostic**
* WhatsApp can be connected later **without modifying the core logic**
* This approach follows the evaluator’s recommendation and demonstrates **technical adaptability**

---

## 🧠 What This System Is (and Is Not)

### ✅ This *is*:

* An **AI-powered operational triage system**
* **Deterministic decision logic** (no LLM dependency)
* A **real-world automation design**
* **Explainable and production-oriented** architecture

### ❌ This is *not*:

* A conversational chatbot
* A demo-only text classifier
* A UI-centric project

--- 

## 🧠 AI Decision Design (No Prompt Dependency)

This system intentionally avoids LLM-based prompting.

### Why?
- Deterministic behavior is required in operational environments
- Decisions must be explainable and auditable
- SLAs and routing cannot depend on probabilistic outputs

### How intelligence is implemented
- Rule-based classification using keyword detection
- Explicit scoring logic for priority, risk and impact
- Confidence scoring per decision
- Human-readable reasoning stored in metadata

This design ensures:
- Predictable behavior
- Low operational cost
- Easy extensibility
- Full transparency for audits and debugging

### AI Agent Prompt Design (Logical Prompt)

This project does not rely on a traditional LLM-based prompt.
Instead, the AI Agent was designed using a deterministic logical prompt,
implemented through explicit business rules and decision logic.

The agent’s “prompt” is composed of:

- Keyword-based intent classification
- Explicit scoring logic for priority, risk, and impact
- Deterministic routing decisions based on severity
- Structured and explainable response generation
- A strict limit of maximum two clarification questions

This design was intentionally chosen for operational environments where
predictable behavior, auditability, SLA enforcement and low operational
cost are required.

The architecture remains fully compatible with future LLM integration
without requiring structural changes to the workflow.

---

## 🏗️ High-Level Architecture

```
[Webhook Trigger]
      |
      v
[Edit Fields / Normalize Input]
      |
      v
[Detect Command]
      |
      v
+---------------------+
| IF: is command?     |
+---------------------+
   | TRUE                       | FALSE
   v                            v
[Command Handler]         [Brain (AI Ops Triage)]
      |                            |
      v                            v
[Ticket Update]             +------------------------+
      |                     | IF: needs_enrichment?  |
      v                     +------------------------+
[Final Response]                 | TRUE         | FALSE
      |                          v              v
      v                   [HTTP Request]     [Fallback]
[Respond to Webhook]            |               |
                               v                |
                            [Apis]              |
                               |                |
                               v                |
                        [Simulated Queue]  < < <|
                               |
                               v
                         [Ticket Update]
                               |
                               v
                         [Final Response]
                               |
                               v
                      [Respond to Webhook]

```
## 🔁 Workflow Explanation (Node by Node)

1. **Webhook Trigger**
   Receives incoming messages from any channel (WhatsApp, Webchat, etc.).

2. **Edit Fields**
   Normalizes input fields (message, user, channel).

3. **Detect Command**
   Identifies operational commands such as `cerrar` or `escalar`.

4. **IF: is command?**
   Routes commands to the command handler, otherwise continues to triage.

5. **Command Handler**
   Processes ticket lifecycle actions (close, escalate).

6. **Brain (AI Ops Triage)**
   Core decision engine: classification, priority, routing and SLA.

7. **IF: needs_enrichment?**
   Determines if external context (city) is required.

8. **HTTP Request (Open-Meteo)**
   Enriches location data when applicable.

9. **Simulated Queue**
   Assigns queue and SLA.

10. **Ticket Update**
    Updates ticket state.

11. **Respond to Webhook**
    Returns the final response to the channel.

---

## 🧩 Core Features

### 1️⃣ AI Ops Triage (Decision Brain)

**Message classification categories:**

* `incidencia_operativa`
* `lead_comercial`
* `finanzas_facturacion`
* `soporte_general`

**Capabilities:**

* Priority, risk and impact scoring
* SLA calculation based on severity
* Generates actionable next steps
* Asks **a maximum of two clarifying questions**

**Stored metadata:**

* Decision reasoning (explainability)
* Confidence score

---

### 2️⃣ Business Routing Logic

| Scenario                | Assigned Queue   |
| ----------------------- | ---------------- |
| High priority incident  | `oncall_ops`     |
| Sales / automation lead | `sales_pipeline` |
| Billing / payments      | `billing_queue`  |
| General support         | `support_queue`  |

---

### 3️⃣ External API Enrichment (Zero-Cost)

**Open-Meteo Geocoding API**

* Triggered **only when a city is detected** in the message
* Adds contextual enrichment:

  * Latitude & longitude
  * Country / region
* Includes **graceful fallback** if the API fails (non-blocking, no workflow interruption)

---

### 4️⃣ Ticket Lifecycle Simulation

The system simulates a full operational ticket lifecycle:

* Ticket creation (`ticket_id`)
* Queue assignment
* SLA exposure
* Status handling:

  * `PENDING`
  * `CLOSED`
  * `ESCALATED`

**Supported commands:**

* `cerrar TCK-...`
* `escalar TCK-...`
* `ping`

---

### 5️⃣ Livechat UI (WhatsApp Simulation)

**Single-file HTML interface** designed to simulate WhatsApp behavior.

* Connects directly to the **n8n Webhook**
* Displays:

  * Bot response
  * Ticket ID
  * Assigned queue and SLA
  * Enrichment status
* Includes an **Inspector panel** with the full JSON response for debugging and validation

---

## 🧪 Test Scenarios

The following scenarios were used to validate classification, prioritization, enrichment and routing logic.

| # | Incoming Message                                          | Expected Classification | Expected Routing | Enrichment                       |
| - | --------------------------------------------------------- | ----------------------- | ---------------- | -------------------------------- |
| 1 | Se cayó producción en Medellín, urgente                   | `incidencia_operativa`  | `oncall_ops`     | City detected (Medellín)         |
| 2 | Se cayó producción, urgente                               | `incidencia_operativa`  | `oncall_ops`     | Not applied                      |
| 3 | Necesito soporte general para Buenos Aires                | `soporte_general`       | `support_queue`  | City detected (Buenos Aires)     |
| 4 | Necesito soporte                                          | `soporte_general`       | `support_queue`  | Not applied                      |
| 5 | Es indispensable ayuda de facturación en Ciudad de México | `finanzas_facturacion`  | `billing_queue`  | City detected (Ciudad de México) |
| 6 | Información de facturación                                | `finanzas_facturacion`  | `billing_queue`  | Not applied                      |
| 7 | Necesito una cotización para automatizar ventas           | `lead_comercial`        | `sales_pipeline` | Not applied                      |
| 8 | Tengo problema con pago de factura en Bogotá              | `finanzas_facturacion`  | `billing_queue`  | City detected (Bogotá)           |

---

## 📥 Input / Output Contract

### Webhook Input

```json
{
  "message": "Production is down in Medellín, urgent",
  "user": "Samuel",
  "channel": "webchat"
}
```

### Webhook Output (Simplified)

```json
{
  "ticket_id": "TCK-...",
  "reply": "AI Ops Triage response...",
  "route": "oncall_ops",
  "priority": "high",
  "sla_hours": 4,
  "enriched": true
}
```

## 🧪 Sample Requests (Executable Examples)

The following examples can be sent directly to the n8n Webhook
(using Postman, curl or the provided Livechat UI).

### Operational incident (high priority)

```json
{
  "message": "Se cayó producción en Medellín, urgente",
  "user": "Samuel",
  "channel": "webchat"
}

Expected:

- category: incidencia_operativa

- route: oncall_ops

- priority: alta

- enrichment: enabled (city detected)


Billing / finance request
{
  "message": "Tengo problema con pago de factura en Bogotá",
  "user": "Samuel",
  "channel": "webchat"
}

Expected:

- category: finanzas_facturacion

- route: billing_queue

- enrichment: enabled

{
  "message": "Necesito una cotización para automatizar ventas",
  "user": "Samuel",
  "channel": "webchat"
}

Expected:

- category: lead_comercial

- route: sales_pipeline

- enrichment: not required
---

## 🚀 How to Run the Project

### 1️⃣ Import the n8n Workflow

1. Open **n8n**
2. Import:

   ```
   /workflow/ai_ops_triage_workflow.json
   ```
3. Activate the workflow
4. Copy the **Production Webhook URL**

---

### 2️⃣ Run the Livechat (CORS-safe)

Due to browser CORS restrictions, a small local proxy is included.

```bash
cd webchat
npm install
node server.js
```

Open in your browser:

```
http://localhost:3000
```

Update the webhook URL inside `index.html` if needed.

---

## 📦 Repository Structure

/
├── workflow/
│   └── AI Operations Assistant - Onestvision.json
├── webchat/
│   ├── index.html
│   ├── server.js
│   └── package.json
├── README.md

