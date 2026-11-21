# Jenaka Coffee POS & KDS — Project Context

> **Purpose:** This document is the primary project brief and working agreement for the AI coding agent (Antigravity). Read it before proposing, generating, or modifying code.
>
> **Project status:** Requirements and wireframes are being consolidated. Some implementation details are intentionally marked **OPEN DECISION**. Do not silently decide these on behalf of the project owner.
>
> **Project owner:** Xabiant Agelta  
> **Business:** Jenaka Coffee House of Taste  
> **Academic project:** CPP400 Project  
> **Document baseline:** 21 November 2026

---

## 1. Agent role and working rules

Act as a careful software engineer helping implement a university final project. The project owner is the decision-maker.

### Non-negotiable rules

1. **Read this document and inspect the existing repository before changing anything.** Do not assume the repository is empty or overwrite existing work.
2. Follow the approved requirements and the supplied wireframes. Do not invent additional pages, features, business rules, or database entities just because they are common in POS products.
3. **Discuss before executing ambiguous or scope-changing work.** When a requirement affects business behavior, database schema, permissions, payment, or user workflow and is marked OPEN DECISION, explain the issue, offer a recommendation, and wait for the owner's approval.
4. Distinguish clearly between:
   - **Approved:** explicitly agreed by the owner.
   - **Proposal baseline:** stated in the uploaded project proposal.
   - **Recommendation:** a suggested technical approach, not yet approved as a business requirement.
   - **OPEN DECISION:** must not be silently finalized by the agent.
5. Implement incrementally. After each meaningful phase, summarize changed files, behavior implemented, tests run, and remaining issues. Do not perform unrelated refactors.
6. Do not remove or rename existing files, dependencies, routes, database objects, or design elements without explaining the impact and receiving approval when the change is significant.
7. Never expose secrets. Never put a Supabase `service_role` / secret key in browser code, a public environment variable, a committed file, or client-visible logs.
8. Never fabricate production credentials, real payment confirmations, QRIS merchant codes, product photos, or business data. Use clearly identified demo data where needed.
9. Do not claim a feature works until it has been implemented and tested.
10. Keep the implementation understandable for a student project: readable code, sensible separation of concerns, clear naming, and limited unnecessary abstraction.

### First action when opening the repository

- Inspect the current directory, package manager, `package.json`, framework version, existing routes, styles, components, and environment files.
- Report the detected project state and a short implementation plan.
- Identify any mismatch between the repository and this document.
- Do not replace the starter project or begin a large implementation before the owner approves the plan.

---

## 2. Project overview

**Project name:** Jenaka Coffee POS & KDS (Point of Sale and Kitchen Display System)

**Project title from proposal:** *Web-Based Cashier Information System Design with Order Customization Features and Real-Time Barista Display at Jenaka Coffee House of Taste.*

The application is a web-based cashier system for Jenaka Coffee House of Taste. It replaces handwritten order tickets with a digital cashier workflow and a real-time Barista Kitchen Display System (KDS).

### Main objectives

1. Automate transaction calculations, including subtotal, 10% tax, total due, and cash change.
2. Enforce drink customization rules, including size, sugar level, ice level, and product-specific restrictions (for example, Americano is Regular-only).
3. Dispatch successfully paid orders to the Barista KDS in real time and support order preparation status updates.
4. Provide a basic Admin Dashboard for daily KPI visibility, product and price management, and role-based staff management.

### Primary users

- **Admin / Store Manager:** manages products and staff roles, and views daily KPIs.
- **Cashier:** creates customer orders, customizes products, and completes cash or simulated QRIS checkout.
- **Barista:** receives paid order tickets in the KDS and updates preparation status.
- **Customer:** indirect user; the cashier records the customer name and order type.

---

## 3. Approved technology direction

| Area | Technology / direction | Status |
|---|---|---|
| Web framework | Next.js | Owner-approved |
| Backend platform | Supabase | Owner-approved |
| Database | PostgreSQL provided by Supabase | Proposal baseline and consistent with approved stack |
| Authentication | Supabase Auth, Email & Password | Owner-approved |
| Real-time updates | Supabase Realtime / Postgres Changes | Proposal baseline |
| UI styling | Tailwind CSS | Proposal baseline |
| Language | TypeScript is the preferred implementation language | Technical recommendation; use if consistent with the starter project |
| UI component library | No library has been explicitly selected | OPEN DECISION; inspect existing setup and do not add a large component library without approval |
| Deployment | Not finalized | OPEN DECISION |

Use the existing versions and conventions in the repository when possible. Do not upgrade major dependencies merely for convenience. If the project is being initialized from an empty folder, recommend a compatible setup and show the plan before running scaffolding commands.

### Suggested architecture

Use Next.js for the presentation and application layer, with Supabase providing PostgreSQL, authentication, and Realtime. Keep UI, business logic, and data access separate. Use server-side code for privileged operations and client-side components only where interaction or Realtime subscriptions require them.

---

## 4. Approved decisions from project discussions

These decisions override conflicting or outdated statements in the original proposal or older wireframes.

### 4.1 Authentication

- Staff sign in using **Email & Password** through Supabase Auth.
- Username remains a profile/display identifier; it is **not** the login identifier.
- The login wireframe label should therefore be `Email`, not `Email or Username`.
- Do not implement custom password hashing or store `password_hash` in the application's public profile table. Supabase Auth manages credentials.

### 4.2 QRIS checkout

- There will be **no real QRIS payment, payment gateway, merchant settlement integration, or real-money transaction** in the academic demonstration.
- Use a non-functional QR placeholder / dummy visual. It must not be scannable as a real payment QR and must be clearly labelled, for example: **SIMULASI PEMBAYARAN — BUKAN QRIS AKTUAL**.
- The cashier explicitly selects a clearly labelled action such as `Simulate Payment Success` to complete a demo QRIS transaction.
- After successful simulation, the transaction is recorded in the application's database with payment method `QRIS` and is treated as paid for the POS-to-KDS demonstration.
- Never describe a simulated payment as a real payment.

### 4.3 Receipt

- Do not implement physical receipt printing or require a thermal printer.
- Show a **digital receipt** after checkout.
- `Save as PDF` through a browser-friendly print/export flow may be provided as an optional convenience; it is not a dependency for completing a sale.
- Do not automatically open a physical print dialog after each checkout.

### 4.4 Admin Dashboard scope

Keep the existing **single Admin Dashboard** design. It contains:

1. Daily KPIs (Total Revenue, Total Orders with Dine-in / Takeaway split, and Top Product).
2. Product Catalog management.
3. User & Role Management.

Do **not** create a separate Sales Reporting & Analytics page. Do not add charts, forecasting, inventory analytics, customer behavior analytics, or advanced reporting. The current Admin Dashboard's daily KPI area is sufficient for the agreed project scope.

### 4.5 Wireframes already supplied

The project owner has supplied:

- Login / Authentication wireframe (proposal, Figure 4.1).
- Main Cashier POS wireframe (proposal, Figure 4.2).
- Barista KDS wireframe (proposal, Figure 4.3).
- Admin Dashboard wireframe (proposal, Figure 4.4, plus a newer owner-provided screenshot).
- Customize Order Modal screenshot (owner-provided separately).
- Payment Checkout Modal screenshot (owner-provided separately).

The two modal screenshots are available and should not be requested or recreated from scratch. Use them as UI references. If a small detail is unclear, ask instead of silently redesigning the modal.

---

## 5. Application modules and functional requirements

### 5.1 Login and role-aware navigation

- Provide an Email and Password login form.
- Display authentication errors clearly without exposing internal errors or secrets.
- Maintain the authenticated session securely.
- After authentication, route the user to the appropriate role-specific area.
- Logout must end the session and return the user to the login screen.

**Role routing and access details are still partly OPEN DECISION; see Section 11.** Do not rely only on hiding UI elements. Enforce access on the server and through Supabase RLS.

### 5.2 Cashier POS

The main POS interface is the front-of-house ordering screen.

Required behavior from the proposal and supplied wireframes:

- Display the active cashier and provide logout.
- Capture customer name and order type: `Dine-in` or `Takeaway`.
- Display product categories and product cards.
- Provide product search.
- Show product name, price, and product details available in the catalog.
- Selecting a product opens the Customize Order Modal.
- Add configured products to the current cart.
- Show an itemized cart with quantity controls and remove-item actions.
- Allow the cashier to clear the current cart.
- Calculate line totals, subtotal, 10% tax, and grand total.
- Open the Payment Checkout Modal.

The cart is a pre-checkout client workflow. Do not create a paid transaction or send an order to KDS merely because an item was added to the cart.

### 5.3 Customize Order Modal

The supplied modal design includes:

- Product summary and image placeholder / preview.
- Size selection: Regular and Large.
- Sugar level: Normal Sugar (100%), Less Sugar (50%), No Sugar (0%).
- Ice level: Normal Ice, Less Ice, Extra Ice.
- Special instructions / barista notes.
- Quantity selector.
- Cancel and Add to Order actions.

Business rules:

- Product-specific size restrictions must be respected.
- For a Regular-only product such as Americano, Large must be disabled or unavailable.
- Prices must be read from the product record, not hardcoded separately in UI components.
- Validate required configuration and quantity before adding to cart.

### 5.4 Payment Checkout Modal

The supplied checkout design includes:

- Order reference / customer / order type summary.
- Total amount due.
- Payment method selection: Cash or QRIS.
- Cash received input.
- Quick Tender buttons; proposal examples are Rp88,000 and Rp100,000.
- Automatic change calculation.
- QRIS display area.
- Confirmation action.

Cash behavior:

- Cash received must be at least the amount due.
- Change = cash received - total amount due.
- Do not mark the transaction paid if the cash amount is insufficient or invalid.

QRIS demo behavior:

- Show the non-functional, clearly labelled simulation QR visual.
- Require an explicit cashier action to simulate success.
- Do not call any real payment API.

On confirmed payment:

- Persist transaction header and transaction items consistently.
- Mark the transaction paid.
- Only after successful persistence should the order appear in the KDS.
- Show the digital receipt.
- Prevent accidental duplicate checkout (for example, disable the submit action while processing and validate on the server).

### 5.5 Digital receipt

The digital receipt should be able to display, at minimum:

- Coffee shop name.
- Ticket / transaction number.
- Transaction date and time.
- Customer name and order type.
- Cashier name.
- Ordered products, quantity, size, sugar level, ice level, and notes where useful.
- Item prices and line totals.
- Subtotal, tax, and grand total.
- Payment method.
- Cash received and change for cash transactions; a clear simulated-payment label for QRIS demo transactions.

A separate receipt route is not required unless the existing UI architecture makes that the simplest option. A modal or receipt view after successful checkout is acceptable. `Save as PDF` is optional.

### 5.6 Barista Kitchen Display System (KDS)

The KDS is a dedicated back-of-house screen.

Required behavior from the proposal and wireframe:

- Show active order count.
- Show a queue/status filter for Pending, In Progress, and Ready as represented in the proposal wireframe.
- Display incoming paid orders in real time without a manual page refresh.
- Show ticket number, order type, customer name, and elapsed time.
- Show itemized products, quantities, sizes, sugar levels, ice levels, and special notes.
- Allow the barista to update preparation status, including the `Mark as Ready` action shown in the wireframe.
- Keep order tickets readable and suitable for a dedicated desktop/tablet display.

**Important status-model mismatch:** the proposal's KDS wireframe shows Pending / In Progress / Ready filters, while the ERD's `TRANSACTION_ITEMS.item_status` only lists `IN_PROGRESS` and `READY`. The proposal text also describes a Mark as Ready action but does not fully specify how an item becomes In Progress. This must be resolved before implementing the final status schema or transitions. See Section 11.

### 5.7 Admin Dashboard

The Admin Dashboard remains one page and should follow the latest owner-provided screenshot.

#### Daily KPIs

Display:

- Total Revenue.
- Total Orders, with Dine-in and Takeaway breakdown.
- Top Product / best-selling product.

Numbers shown in the proposal and wireframe (for example, Rp1,276,000, 72 orders, and 38 orders for the top product) are **illustrative sample values**, not hardcoded production data. Calculate KPIs from stored transactions.

#### Product Catalog

The product table should support:

- Product name.
- Category.
- Regular price.
- Large price.
- Regular-only indicator.
- Availability status (Active / Off).
- Edit action.
- Toggle availability action.
- Add New Product form/modal.

The Add / Edit Product form should support the fields visible in the wireframe: product name, category, Regular price, Large price, Regular-only restriction, and availability.

Use availability toggling rather than permanently deleting products that may be referenced by historical transactions.

#### User & Role Management

The admin table should display staff information and support:

- View staff name and email.
- View role: `CASHIER`, `BARISTA`, or `ADMIN`.
- View account status: Active / Inactive.
- Add new staff.
- Edit role.
- Disable / activate staff account.

Do not expose password hashes, authentication tokens, or other secret credential material in this table.

### 5.8 Explicitly out of scope

Unless the owner later approves a scope change, do not implement:

- Inventory / stock management.
- Staff attendance.
- Real QRIS payment processing or a payment gateway.
- Physical receipt printer integration.
- Separate Sales Reporting & Analytics page.
- Charts or advanced analytics.
- Forecasting, customer behavior analytics, or profit/margin analysis.
- Customer-facing ordering or customer accounts.
- Multi-outlet management.

---

## 6. Business rules and data calculation

### 6.1 Product and customization

- Categories are stored as data and associated with products.
- Each product has a Regular price and Large price in the current ERD design.
- `is_regular_only = true` means Large cannot be selected.
- Sugar options follow the supplied modal: 100%, 50%, and 0%.
- Ice options follow the supplied modal: Normal, Less, and Extra.
- Special instructions are optional text.
- Quantity must be a positive integer.
- Store the actual selected unit price on each transaction item so that a later product price edit does not rewrite past sale amounts.

The proposal uses Regular Rp18,000 and Large Rp22,000 as example/default tiers. Product prices remain configurable in Product Catalog; do not force every product to have the same prices.

### 6.2 Calculation

The proposal specifies a 10% tax surcharge:

- `subtotal` = sum of all transaction-item line totals.
- `tax_amount` = subtotal × 10%.
- `grand_total` = subtotal + tax_amount.
- For cash: `change_given` = `cash_received` - `grand_total`.

Use integer Rupiah values (no floating-point currency arithmetic). Keep calculation logic in one shared, testable place rather than duplicating it in multiple UI components.

**OPEN DECISION:** confirm whether every displayed product price is tax-exclusive and receives an additional 10% tax, or whether any menu prices are already tax-inclusive. The proposal describes adding 10% tax to subtotal; follow that description provisionally but do not silently change it.

### 6.3 Transaction and KDS dispatch

- A cart is not a completed transaction.
- A transaction becomes eligible for KDS dispatch only after successful checkout persistence and `PAID` status.
- `CANCELLED` transactions must not contribute to paid-order KPIs or revenue.
- QRIS demo transactions are marked paid only after the explicit simulation-success action.
- A transaction header can contain multiple transaction items.
- Ticket number generation must be unique and safe under concurrent checkouts; do not generate potentially colliding ticket numbers only in the browser.

### 6.4 Daily KPI calculations

- Total Revenue: sum `grand_total` for `PAID` transactions in the relevant local business date.
- Total Orders: count `PAID` transactions in the relevant local business date.
- Dine-in / Takeaway: count paid orders by `order_type`.
- Top Product: aggregate quantity by product across paid transaction items in the relevant period.
- Use Asia/Jakarta for business-facing date/time display and date-range boundaries unless the owner changes this.
- Do not include `CANCELLED` transactions in revenue or completed-order totals.

---

## 7. Database baseline and Supabase alignment

The proposal ERD has five entities: `USERS`, `CATEGORIES`, `PRODUCTS`, `TRANSACTIONS`, and `TRANSACTION_ITEMS`.

### 7.1 USERS / Supabase Auth

Proposal baseline fields:

- `user_id` UUID (PK)
- `username` VARCHAR(50)
- `password_hash` VARCHAR(255)
- `full_name` VARCHAR(100)
- `role` ENUM (`CASHIER`, `BARISTA`, `ADMIN`)
- `created_at` TIMESTAMP

Approved Supabase alignment:

- Remove `password_hash` from the application's public table.
- Use Supabase Auth for Email & Password credentials.
- The application's staff/profile row should link to `auth.users.id` using the same UUID as its primary key / user ID.
- Keep `username` as a profile/display identifier, not a login identifier.
- The Admin UI needs to display email. Resolve it through a secure server-side admin operation or a carefully maintained profile field; never expose the Supabase Auth admin API or service key to the browser.
- An `is_active` / equivalent account-state field is recommended to support the Active / Inactive UI, but the enforcement mechanism must be implemented securely (not as a cosmetic label only).

**OPEN DECISION:** confirm the final public table name (`users` or `profiles`), whether email is stored in that table or obtained server-side, and the exact account-disable mechanism.

### 7.2 CATEGORIES

Proposal baseline fields:

- `category_id` UUID (PK)
- `category_name` VARCHAR(50)
- `description` TEXT

A category has many products. The current Admin wireframe supports selecting a category when adding a product. Category administration (create/edit/delete categories) is not explicitly included in the current scope.

### 7.3 PRODUCTS

Proposal baseline fields:

- `product_id` UUID (PK)
- `category_id` UUID (FK)
- `product_name` VARCHAR(100)
- `price_regular` DECIMAL(10,2)
- `price_large` DECIMAL(10,2)
- `is_regular_only` BOOLEAN
- `is_available` BOOLEAN

The UI shows a product image preview and the proposal describes product cards with a base description, but the ERD does not define image or description fields.

**OPEN DECISION:** choose either static placeholders for the MVP or add a product image URL / Supabase Storage flow. Decide whether a product description field is required. Do not add an upload subsystem without approval.

### 7.4 TRANSACTIONS

Proposal baseline fields:

- `transaction_id` UUID (PK)
- `cashier_id` UUID (FK to staff user)
- `ticket_number` VARCHAR(20)
- `customer_name` VARCHAR(100)
- `order_type` ENUM (`DINE_IN`, `TAKEAWAY`)
- `subtotal` DECIMAL(10,2)
- `tax_amount` DECIMAL(10,2)
- `grand_total` DECIMAL(10,2)
- `payment_method` ENUM (`CASH`, `QRIS`)
- `cash_received` DECIMAL(10,2)
- `change_given` DECIMAL(10,2)
- `transaction_status` ENUM (`PAID`, `CANCELLED`)
- `created_at` TIMESTAMP

### 7.5 TRANSACTION_ITEMS

Proposal baseline fields:

- `item_id` UUID (PK)
- `transaction_id` UUID (FK)
- `product_id` UUID (FK)
- `size` ENUM (`REGULAR`, `LARGE`)
- `sugar_level` ENUM (`100%`, `50%`, `0%`)
- `ice_level` ENUM (`NORMAL`, `LESS`, `EXTRA`)
- `special_notes` TEXT
- `quantity` INT
- `unit_price` DECIMAL(10,2)
- `subtotal_price` DECIMAL(10,2)
- `item_status` ENUM (`IN_PROGRESS`, `READY`)
- `updated_at` TIMESTAMP

### 7.6 Relationship baseline

- One staff user processes many transactions.
- One category contains many products.
- One transaction contains many transaction items.
- One product can appear in many transaction items.

### 7.7 Recommended data-integrity considerations

These are technical recommendations, not an approved final ERD amendment. Discuss any schema change with the owner before applying migrations:

- Preserve historical sales when a product is deactivated; avoid hard-deleting referenced products.
- Consider storing a product-name snapshot on each transaction item so historic receipts remain accurate if the catalog name changes.
- Store timestamps with timezone awareness (`timestamptz`) and use Asia/Jakarta for business-facing display and filters.
- Add appropriate uniqueness and validation constraints for ticket numbers, positive quantities, and valid price values.
- Consider an explicit flag or metadata to identify simulated QRIS transactions if it is necessary to distinguish them in demo records. Do not add this field without explaining the benefit and receiving approval.
- Keep transaction header and transaction item insertion consistent/atomic so a partially saved checkout cannot appear as a valid paid order.

### 7.8 ERD mismatch that must be resolved

The proposal wireframe displays KDS statuses `PENDING`, `IN PROGRESS`, and `READY`, but the ERD only defines `IN_PROGRESS` and `READY` on each transaction item. The proposal's transaction status is separately `PAID` / `CANCELLED`. Do not conflate payment state and kitchen preparation state. See OPEN DECISIONS.

---

## 8. Security and access-control requirements

- Use Supabase Auth for identity and sessions.
- Store role/profile information in the application database linked to the Auth user UUID.
- Enforce role permissions on the server and with Supabase RLS. Hiding a navigation link is not security.
- Cashiers should only perform cashier-authorized operations.
- Baristas should only view/update KDS-authorized information.
- Admin-only operations include product management and staff/role management, subject to the final role matrix.
- Do not trust a role sent by the browser. Read and validate the authenticated user's role from a trusted source.
- Do not expose service-role credentials in client code.
- Protect account creation, role changes, and account disabling with server-side privileged operations.
- Restrict users from changing their own role or elevating their own privileges.
- Define RLS for all tables that can be accessed from the browser. Test policies with each role.

---

## 9. Supabase Realtime requirements

- KDS must load the current active queue on initial page entry and then subscribe to relevant database changes.
- New tickets should appear after a successfully paid transaction is committed.
- Status updates made by the barista should persist in PostgreSQL and be reflected in other active views where relevant.
- Handle subscription lifecycle correctly: unsubscribe when the component/page is no longer active and avoid duplicate subscriptions.
- Handle reconnects and missed events by re-fetching the active queue when necessary.
- Configure Realtime publication/table access deliberately and verify RLS compatibility.
- The proposal states a target of less than one second under local network conditions. Treat this as a performance target to test, not a guaranteed property.

---

## 10. UI, UX, and implementation conventions

- Use the supplied wireframes as the source of truth for layout and workflow.
- Preserve Jenaka Coffee's restrained, warm, neutral visual style shown in the screenshots.
- Prioritize desktop/tablet layouts for cashier and KDS stations; ensure pages remain usable at narrower widths.
- Keep the cashier workflow fast and low-friction. Avoid extra steps for a standard item.
- Use consistent button labels, spacing, typography, input states, and modal behavior.
- Provide loading, empty, error, success, and disabled states for data-driven screens.
- Use confirmation for sensitive actions such as disabling staff or clearing an order.
- Do not put important business calculations only in presentation components.
- Use reusable components where they provide real value, but avoid premature abstraction.
- Format money as Indonesian Rupiah (`Rp`) with locale-aware grouping and no unnecessary decimal digits.
- Display business dates/times in Asia/Jakarta.
- Do not show fake system connectivity indicators. In particular, the current Admin wireframe mentions a Printer status, but the owner has decided not to use a physical printer. Do not imply a physical printer is connected; adjust or omit that indicator after discussing if the screen requires a visible replacement.

### Suggested project organization (adapt to repository)

This is a suggested structure, not a mandate to reorganize an existing project:

```text
src/
  app/
    (auth)/login/
    (cashier)/pos/
    (barista)/kds/
    (admin)/admin/
  components/
    ui/
    shared/
    pos/
    kds/
    admin/
  features/
    auth/
    products/
    orders/
    payments/
    staff/
  lib/
    supabase/
    utils/
  types/
supabase/
  migrations/
  seed.sql
```

Avoid placing all Supabase queries, business rules, and UI logic in one large component. Keep route access, database access, and reusable calculations maintainable.

### Environment configuration

- Keep local secrets in `.env.local` and provide a `.env.example` with placeholder values only.
- Use a public Supabase URL and publishable/anon key only where appropriate for browser access with RLS.
- Keep secret/service-role credentials server-side only.
- Do not commit `.env.local` or credentials.

---

## 11. OPEN DECISIONS — owner approval required

The following items are not fully settled by the proposal or owner discussions. Antigravity must surface them before making a consequential decision. Do not silently implement a guessed interpretation.

| ID | Topic | What is unclear | Recommended option to discuss |
|---|---|---|---|
| OD-01 | KDS status model | KDS shows Pending / In Progress / Ready, but ERD only has In Progress / Ready at item level. Is status per item or per ticket? | Track each item independently; ticket becomes Ready when all items are Ready. Add a clear Pending state if the owner approves it. |
| OD-02 | Starting preparation | Wireframe shows Mark as Ready, but does not define how an order moves into In Progress. | Add a `Start Preparing` action or automatically set In Progress when a barista starts the ticket. Confirm the desired behavior. |
| OD-03 | Role access | Admin wireframe has shortcuts to POS and KDS, but exact authorization is not fully specified. | Admin may access all modules; Cashier only POS; Barista only KDS. Confirm before enforcing this matrix. |
| OD-04 | Category names | Formal requirements and ERD description list Coffee / Non-Coffee / Tea & Soda, while the Chapter IV POS wireframe labels the third category Snacks. | Use database-driven categories and confirm the final seed category names. Do not hardcode conflicting labels in multiple components. |
| OD-05 | Product images and descriptions | POS/customization UI shows image placeholders and proposal text mentions descriptions, but PRODUCTS has no image or description fields. | Use placeholders in MVP, or approve `image_url` / description fields and a Supabase Storage upload flow. |
| OD-06 | Add New Staff | Admin UI shows Add New Staff, but the exact account setup flow is unspecified. | Admin enters full name, email, and role; server creates/invites the Auth user securely. Decide whether the staff member sets their own password or receives a temporary setup link. |
| OD-07 | Staff email display | Admin table displays emails, while the original USERS ERD has no email field. | Retrieve email through secure server-side admin functionality or maintain a profile email field safely. Choose before implementing the table. |
| OD-08 | Disable staff | UI shows Active / Inactive, but the required effect on existing sessions and future logins is unspecified. | Inactive accounts cannot access protected routes; revoke/limit sessions as needed. Confirm expected behavior. |
| OD-09 | Paid transaction cancellation | ERD has PAID / CANCELLED but does not define who can cancel a paid transaction or whether this is allowed. | Do not expose cancellation of paid transactions until policy is confirmed. Cart clearing before payment is allowed by the POS flow. |
| OD-10 | Tax inclusion | Proposal calculates a 10% tax on subtotal, but actual menu-price tax inclusion is not explicitly confirmed. | Follow subtotal + 10% for the prototype unless the owner clarifies prices are tax-inclusive. |
| OD-11 | Analytics menu label | Admin screenshot includes an Analytics navigation label, but owner chose not to create a separate Sales Reporting & Analytics page. | Keep daily KPIs on the existing Admin Dashboard. Treat the Analytics nav item as the same dashboard section or rename it to Dashboard/Overview after approval; do not build another page. |
| OD-12 | Digital receipt details | Owner wants digital receipt and no physical printer. Exact modal layout and whether Save as PDF is included are not finalized. | Show receipt after successful payment; make Save as PDF optional and do not auto-print. |
| OD-13 | QRIS simulation metadata | QRIS is simulated and not a real payment. The ERD does not distinguish simulated payment records. | Consider a boolean/metadata marker for demo QRIS transactions if needed for clarity; do not add without approval. |
| OD-14 | Public profile table design | `USERS` needs to link to `auth.users`, but final table name and profile columns have not been agreed. | Keep a one-to-one public staff profile linked by the Auth UUID; remove password_hash. Confirm table naming and fields before migration. |

When an OPEN DECISION blocks a phase, present the question and recommendation to the owner. Continue only with independent work that does not depend on the unresolved decision.

---

## 12. Known inconsistencies in the original proposal

The proposal is the source for original requirements and wireframe descriptions, but it contains inconsistencies that must not be copied blindly:

1. Most of the proposal describes Next.js / React, Tailwind CSS, PostgreSQL via Supabase, and Agile. A paragraph in the abstract also mentions PHP, MySQL, HTML, JavaScript, and Waterfall. The owner-approved implementation direction is **Next.js + Supabase**; do not switch to PHP/MySQL.
2. The proposal's login wireframe says `EMAIL OR USERNAME`; the owner approved **Email & Password only**.
3. The POS category label differs between sections: `Tea & Soda` in functional requirements / ERD description and `Snacks` in one Chapter IV wireframe description.
4. The KDS status filter lists Pending, In Progress, Ready, while the ERD's item status lists only In Progress and Ready.
5. The Admin Dashboard screenshot mentions a Printer integration status and the older checkout design mentions Print Receipt; the owner decided there will be no physical printer. Use a digital receipt instead.
6. The proposal scope excludes inventory, attendance, and separate sales reporting/analytics. The agreed Admin Dashboard still has basic Daily KPIs, Product Catalog, and User & Role Management; do not interpret this as approval for a separate advanced analytics module.

If the agent finds other contradictions, report them rather than silently choosing one.

---

## 13. Suggested implementation sequence

This is a proposed order of work. The owner may change priorities.

1. **Repository inspection and setup** — inspect starter project, versions, scripts, environment requirements, and current files.
2. **Database alignment** — present the proposed schema and migrations; resolve relevant OPEN DECISIONs before migration.
3. **Supabase foundation** — configure clients, environment variables, auth session handling, profiles, RLS, and role checks.
4. **Authentication and protected routes** — implement Email & Password login, logout, and approved role routing.
5. **Admin Product Catalog** — read/create/edit products and toggle availability.
6. **Admin User Management** — create staff securely, edit role, activate/disable staff.
7. **Cashier POS and customization** — product browsing/search, cart, product pricing, customization rules, and calculations.
8. **Checkout and digital receipt** — cash and QRIS simulation, transaction persistence, and receipt display.
9. **Realtime KDS** — initial queue load, Realtime subscription, timer, and approved status transitions.
10. **Admin Daily KPIs** — calculate Total Revenue, Total Orders with order-type split, and Top Product from paid transactions.
11. **Testing and polish** — validate permissions, calculations, empty/error/loading states, realtime behavior, and desktop/tablet usability.

Do not attempt to implement all modules in one unreviewed generation. Work in small, testable increments.

---

## 14. Minimum acceptance criteria

The project should not be considered functionally complete until these criteria are demonstrated:

- Staff can log in with Email & Password and log out.
- Each role sees and can access only the modules allowed by the approved role matrix.
- Product data and availability come from Supabase, not hardcoded arrays in the final application.
- A Regular-only product cannot be ordered as Large.
- Cart totals, 10% tax, grand total, cash received, and change are calculated correctly.
- QRIS is visibly a simulation and cannot initiate a real payment.
- A paid checkout is persisted consistently and generates a digital receipt.
- A successfully paid order appears on the KDS without manual page refresh under a working Realtime connection.
- Barista status changes are persisted and reflected consistently according to the approved status model.
- Admin can manage products and staff according to the approved permissions.
- Daily KPI values are derived from database records and exclude cancelled transactions.
- RLS and server-side authorization are tested; no service-role key is exposed to the browser.
- No physical printer integration or separate Sales Reporting & Analytics page is introduced.

---

## 15. Reference material

Use the following source material as the design and requirement baseline:

- Uploaded project proposal: `CPP400_PROJECT PROPOSAL_MAY 2026_XABIANT AGELTA_C30109230040.docx`.
  - Chapter I: background, objectives, scope, and target users.
  - Chapter III: user interface scope, functional/non-functional requirements, development process, context diagram, use case, and ERD.
  - Chapter IV: Login, Cashier POS, KDS, and Admin Dashboard wireframes.
- Owner-provided supplemental screenshots:
  - Customize Order Modal.
  - Payment Checkout Modal.
  - Updated Admin Dashboard.

The supplied visuals are references for implementation, not permission to invent missing screens. When a required state or interaction is not shown, ask or document a proposed addition before changing the design.

---

**End of project context.**
