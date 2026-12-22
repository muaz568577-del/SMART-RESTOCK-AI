import { DEFAULT_ARCHITECTURE, DEFAULT_DATA_FLOW, DEFAULT_FEATURES } from './features';
import { sanitizeHtml } from './sanitize';
import type {
  ChangelogEntry,
  DiagramConfig,
  DocsContent,
  DocSection,
  FeatureConfig,
  TeamConfig,
} from './types';

const deck = (id: string, kicker: string, title: string, html: string): DocSection => ({
  id,
  part: 'deck',
  kicker,
  title,
  html,
});

const docs = (id: string, kicker: string, title: string, html: string): DocSection => ({
  id,
  part: 'docs',
  kicker,
  title,
  html,
});

export const DEFAULT_TEAM: TeamConfig = {
  name: 'Smart Restock AI founding team',
  members: [
    {
      id: 'member-founder',
      name: 'MA Muaz',
      role: 'Founder · Product and engineering',
      email: 'demandiq@users.noreply.github.com',
      photo: '',
    },
  ],
};

export const DEFAULT_CHANGELOG: ChangelogEntry[] = [
  {
    id: 'chg-220',
    version: '2.2.0',
    date: '2026-12-15',
    title: 'Live docs, pitch deck and access control',
    items: [
      'Added /docs with a 12-slide pitch deck and 14-section technical whitepaper.',
      'Added live system view, feature matrix, SVG architecture and data-flow diagrams.',
      'Added admin panel with WYSIWYG editing, drag reorder, draft, publish and version history.',
      'Added visibility ON/OFF, scheduled window, duration publishing, search, PDF, Markdown and share links.',
    ],
  },
  {
    id: 'chg-210',
    version: '2.1.0',
    date: '2026-12-15',
    title: 'Business Model section on the landing page',
    items: [
      'Added the isolated Business Model section with four plans and a monthly/yearly toggle.',
      'Yearly billing charges 10 months for 12 (save 17%).',
      'Added the branch discount note and other services row.',
    ],
  },
  {
    id: 'chg-200',
    version: '2.0.0',
    date: '2026-12-14',
    title: 'Smart Restock AI rebrand and CSV onboarding',
    items: [
      'Rebranded the app to Smart Restock AI with one Bangla/English string system.',
      'Added three sample CSV templates and one parser with row-level errors.',
      'Added the browser engine so uploaded data gets advice without a server.',
    ],
  },
  {
    id: 'chg-190',
    version: '1.9.0',
    date: '2026-12-12',
    title: 'Supabase live path, forecast engine and demo store',
    items: [
      'Added the Supabase path with honest fallback to labelled demo data.',
      'Added seasonal naive, SES and Holt-Winters models with rolling-origin WAPE.',
      'Added the demo store whose orders lower stock on the dashboard.',
    ],
  },
];

export const DEFAULT_SECTIONS: DocSection[] = [
  // ---------------------------------------------------------------- Pitch deck
  deck(
    'problem',
    '01 · Problem',
    'Small shops lose cash at both ends of the shelf.',
    `
      <p>Millions of small shops in Bangladesh still plan stock from memory, notebooks and gut feeling. That works until demand moves. Two failures follow, and both cost cash.</p>
      <h3>The stockout</h3>
      <p>A fast-moving product runs out. The supplier needs days to deliver. The sale is lost today, and the buyer may not come back.</p>
      <h3>The dead shelf</h3>
      <p>The owner buys too much of the wrong product to avoid a stockout. Cash sits in slow stock, space is blocked, and expiry gets closer.</p>
      <h3>Why existing tools do not solve it</h3>
      <ul>
        <li><strong>Dashboards show charts, not decisions.</strong> A shopkeeper needs to know what to order, how much, and by when.</li>
        <li><strong>Enterprise tools are too heavy.</strong> Long setup, English-only screens and prices built for large retailers.</li>
        <li><strong>Festival demand moves.</strong> Eid and Pohela Boishakh change date each year. A fixed reorder point misses the ramp.</li>
      </ul>
      <blockquote>The real question is simple: what should I order today, and what happens if I do nothing?</blockquote>
    `,
  ),
  deck(
    'solution',
    '02 · Solution',
    'Smart Restock AI turns daily sales into the next order.',
    `
      <p>Smart Restock AI is a Bangla-first inventory decision app. A shop gives its sales history, and the system returns three things every day:</p>
      <ol>
        <li><strong>A 30-day demand forecast</strong> for every product, with a range and an honest accuracy check.</li>
        <li><strong>A reorder plan</strong>: exact quantity, order-by date, and the calculation behind it.</li>
        <li><strong>Money at risk</strong>: lost sales, lost margin and cash stuck in excess stock, kept separate.</li>
      </ol>
      <h3>Three design rules</h3>
      <ul>
        <li><strong>Decision first.</strong> Every screen ends in an action, not only a chart.</li>
        <li><strong>Honest numbers.</strong> If the baseline beats the model, the UI says so. Every number comes from the engine.</li>
        <li><strong>Works from CSV.</strong> No POS integration is required for the first result.</li>
      </ul>
    `,
  ),
  deck(
    'why-now',
    '03 · Why Now',
    'The tools are finally cheap enough for a single shop.',
    `
      <ul>
        <li><strong>Sales records are going digital.</strong> More small shops keep sales data in spreadsheets, POS apps or marketplace dashboards, so the input exists.</li>
        <li><strong>Cloud and AI costs fell.</strong> A forecast and a bilingual explanation now cost a fraction of one taka per product-day.</li>
        <li><strong>Bangla-first interfaces are expected.</strong> Shopkeepers adopt tools that speak their language and show taka, not abstract units.</li>
        <li><strong>Incumbents look upmarket.</strong> Most forecasting suites target large retail chains with long implementations. The small-shop middle is open.</li>
        <li><strong>Volatile demand rewards preparation.</strong> Festival calendars, supply delays and fast-changing prices make a weekly decision layer more valuable, not less.</li>
      </ul>
      <p>The window is now to own the daily restock decision for small shops before generic accounting or POS tools add it as a feature.</p>
    `,
  ),
  deck(
    'product-demo',
    '04 · Product Demo',
    'A working product, not a mock-up.',
    `
      <p>Open the live dashboard or follow the four-minute walkthrough below. Demo data is labelled as demo data everywhere it appears.</p>
      <ol>
        <li><strong>Dashboard · <a href="/app">/app</a></strong> — today’s decision line, four KPIs, products at risk, sales versus forecast.</li>
        <li><strong>Restock · <a href="/app/restock">/app/restock</a></strong> — the order list. Click a row to see the full calculation, then copy the list or export CSV.</li>
        <li><strong>Money at Risk · <a href="/app/money-at-risk">/app/money-at-risk</a></strong> — lost sales, lost margin and stuck cash with the assumptions.</li>
        <li><strong>Forecast · <a href="/app/forecast">/app/forecast</a></strong> — 30-day forecast, range, WAPE, bias and baseline for each SKU.</li>
        <li><strong>Stock Health · <a href="/app/stock-health">/app/stock-health</a></strong> — fast, healthy, slow and dead products with the rule behind each label.</li>
        <li><strong>Upload · <a href="/app/upload">/app/upload</a></strong> — drop a CSV and get advice from the browser engine in seconds.</li>
        <li><strong>Demo Store · <a href="/store">/store</a></strong> — place an order and watch stock and recommendations update.</li>
      </ol>
      <p><strong>Try it now:</strong> <a href="/app">Open the live dashboard</a> or <a href="/app/upload">upload a sample CSV</a>.</p>
    `,
  ),
  deck(
    'market',
    '05 · Market Opportunity',
    'Start with the shops that already keep sales records.',
    `
      <p>We use a bottom-up market model. Every number below is a planning assumption that the team can edit as better data arrives.</p>
      <table>
        <thead><tr><th>Layer</th><th>Who</th><th>Working assumption</th><th>Annual software value</th></tr></thead>
        <tbody>
          <tr><td><strong>TAM</strong></td><td>Small retail outlets in Bangladesh</td><td>About 1,000,000 outlets with some recurring stock decision</td><td>About ৳6,000 crore at ৳499/month</td></tr>
          <tr><td><strong>SAM</strong></td><td>Organised supershops, online sellers and growing small businesses with digital sales records</td><td>About 120,000 shops</td><td>About ৳216 crore (roughly US$18 million) at ৳1,499/month</td></tr>
          <tr><td><strong>SOM</strong></td><td>Paying shops in the first 24 months</td><td>1,000 shops at a blended ৳999/month</td><td>About ৳1.2 crore (roughly US$100,000) ARR</td></tr>
        </tbody>
      </table>
      <h3>Why start here</h3>
      <ul>
        <li><strong>Urgency:</strong> a stockout or a dead shelf costs cash every week, so the value is easy to see.</li>
        <li><strong>Reachability:</strong> supershops and online sellers cluster in Dhaka, Chattogram and other city markets, and can be reached through distributors and seller groups.</li>
        <li><strong>Expansion:</strong> the same engine serves kirana shops, pharmacies and small wholesalers in South Asia after local festival and language packs are added.</li>
      </ul>
      <p><em>These are editable planning estimates, not third-party research. Replace them with cited market data before an external investor review.</em></p>
    `,
  ),
  deck(
    'business-model',
    '06 · Business Model',
    'Per store, per month. Priced in taka.',
    `
      <p>Shops pay a monthly subscription per store. Yearly billing charges 10 months for 12 (save 17%). Each extra branch costs 20% less than the first.</p>
      <table>
        <thead><tr><th>Plan</th><th>Price</th><th>Best for</th><th>What is included</th></tr></thead>
        <tbody>
          <tr><td><strong>Free</strong></td><td>৳0</td><td>Very small shops trying it out</td><td>1 store, up to 50 products, basic stock alerts, Bangla output</td></tr>
          <tr><td><strong>Starter</strong></td><td>৳499 / store / month</td><td>Small shops and new online sellers</td><td>1 store, up to 500 products, demand forecast, reorder advice</td></tr>
          <tr><td><strong>Pro</strong> · most popular</td><td>৳1,499 / store / month · ৳1,249 yearly</td><td>Growing shops, online sellers, supershops</td><td>1 store, unlimited products, full forecast, Money at Risk report, trend data, report export</td></tr>
          <tr><td><strong>Enterprise</strong></td><td>Custom quote</td><td>Supershop chains</td><td>Multiple branches, central dashboard, API access, priority support</td></tr>
        </tbody>
      </table>
      <h3>Store-wise pricing</h3>
      <p>The first Pro store costs ৳1,499 per month. A second Pro store costs 20% less: <strong>৳1,200 per month</strong>. Chains with 10 or more branches get a custom Enterprise deal.</p>
      <h3>Other services</h3>
      <ul>
        <li>Onboarding and data import for supershops.</li>
        <li>API access for partners and chains.</li>
      </ul>
      <p><a href="/#business-model">See the pricing section on the landing page</a>.</p>
    `,
  ),
  deck(
    'traction',
    '07 · Traction',
    'What is proven today, and what we measure next.',
    `
      <p>We separate product evidence from commercial traction. The live cards in this section are read from the current workspace on every visit.</p>
      <h3>Proven in the product</h3>
      <ul>
        <li><strong>Three shop types, one engine:</strong> supershop, online seller and small business datasets.</li>
        <li><strong>41 reference SKUs</strong> across the three demo shops, each with 376 days of daily history.</li>
        <li><strong>Backtested forecasts:</strong> rolling-origin WAPE for every product, compared with a seasonal-naive baseline.</li>
        <li><strong>Closed feedback loop:</strong> a demo-store order lowers stock and changes the next recommendation.</li>
        <li><strong>Zero-server onboarding:</strong> a valid CSV gets advice in the browser.</li>
      </ul>
      <h3>Next 90-day proof points</h3>
      <ul>
        <li>5–10 design-partner shops using real sales files every week.</li>
        <li>Measured WAPE improvement against the shop’s current habit on real data.</li>
        <li>First paid conversions from Starter or Pro, and weekly active store retention.</li>
        <li>At least one supershop chain pilot for the Enterprise branch offer.</li>
      </ul>
      <p><em>This workspace does not claim paying customers or revenue. Replace this section with verified pilot numbers in Admin → Content before an investor review.</em></p>
    `,
  ),
  deck(
    'competition',
    '08 · Competition',
    'We compete with the notebook, the spreadsheet and the ERP.',
    `
      <p>Most shops do not choose between forecasting vendors. They choose between doing nothing, a spreadsheet, or a POS/ERP add-on.</p>
      <table>
        <thead><tr><th>Alternative</th><th>Typical setup</th><th>Per-SKU forecast</th><th>Bangla action advice</th><th>Price fit for one shop</th></tr></thead>
        <tbody>
          <tr><td><strong>Notebook and memory</strong></td><td>None</td><td>No</td><td>Informal</td><td>“Free”, but stockouts and dead stock cost cash</td></tr>
          <tr><td><strong>Spreadsheet</strong></td><td>Manual templates</td><td>Only if the owner builds it</td><td>No</td><td>Time cost; easy to drift</td></tr>
          <tr><td><strong>POS or ERP dashboard</strong></td><td>Days to weeks, often tied to the POS</td><td>Sometimes, mostly descriptive</td><td>Rarely Bangla-first</td><td>Built for larger retailers</td></tr>
          <tr><td><strong>Generic forecasting tool</strong></td><td>Data science skills</td><td>Yes</td><td>No local festival logic</td><td>Priced in dollars</td></tr>
          <tr><td><strong>Smart Restock AI</strong></td><td>A CSV in minutes</td><td>Yes, with WAPE and baseline</td><td>Yes, Bangla and English</td><td>Free to ৳1,499 per store / month</td></tr>
        </tbody>
      </table>
      <p>Comparison describes typical alternative categories, not a specific vendor’s current product. It should be re-checked before each external review.</p>
    `,
  ),
  deck(
    'unique-advantage',
    '09 · Unique Advantage',
    'Decision-first, Bangla-first, honest by design.',
    `
      <h3>What is hard to copy</h3>
      <ul>
        <li><strong>Local decision logic:</strong> festival ramps from real dates, taka pricing, MOQ and pack-size rounding, and shop-type onboarding for Bangladesh.</li>
        <li><strong>Explainability as a product feature:</strong> every order quantity shows its formula. Every forecast shows WAPE against a baseline. Every advisory is generated from structured fields.</li>
        <li><strong>Low-friction data strategy:</strong> value from a CSV on day one. Each upload, order confirmation and event correction improves the shop’s own model and the shared festival pattern library.</li>
        <li><strong>Two-sided workflow:</strong> the shopkeeper gets a daily order list; the growing chain gets a branch-level risk view and API.</li>
      </ul>
      <h3>Flywheel</h3>
      <p>More shops → more real restock outcomes → better festival and category priors → more accurate advice → more trust and weekly use → more shops.</p>
      <blockquote>Anyone can show a forecast. Few tools tell a shopkeeper in Bangla exactly what to order, why, and what waiting will cost.</blockquote>
    `,
  ),
  deck(
    'go-to-market',
    '10 · Go-To-Market',
    'Win one market cluster at a time.',
    `
      <ol>
        <li><strong>Design partners (0–3 months):</strong> recruit 5–10 supershops and online sellers in Dhaka and Chattogram through direct visits and seller communities. Onboard their CSV by hand and measure time-to-first-order-list.</li>
        <li><strong>Free-to-paid self-serve:</strong> the Free plan removes risk. Starter at ৳499 converts shops with more than 50 products; Pro at ৳1,499 serves unlimited SKUs and the Money at Risk report.</li>
        <li><strong>Channel partners:</strong> wholesale distributors and POS resellers introduce the tool to their retailer network. Branches refer other branches under the 20% extra-store discount.</li>
        <li><strong>Bangla content engine:</strong> short guides and videos on “what to order before Eid”, “how much cash is stuck in slow stock”, and weekly festival checklists, with the tool as the next step.</li>
        <li><strong>Chain expansion:</strong> use branch-level pilots to land 10+ branch chains on custom Enterprise deals with onboarding and data import.</li>
      </ol>
      <h3>Funnel we watch</h3>
      <p>Visit → CSV upload or demo → first order list → second visit within 7 days → paid conversion → extra branch. The docs page itself is a top-of-funnel asset for judges, partners and investors.</p>
    `,
  ),
  deck(
    'team',
    '11 · Team',
    'Small team, full-stack delivery.',
    '',
  ),
  deck(
    'vision',
    '12 · Vision',
    'Every small shop runs on the same decision intelligence as a national chain.',
    `
      <p>Our long-term vision is a daily “operating system for stock decisions” for small shops in Bangladesh and beyond: it knows what each shop will sell, what it should order, how much cash is at risk, and which festival or local event is about to change demand.</p>
      <h3>Three horizons</h3>
      <ul>
        <li><strong>Today:</strong> an honest, explainable restock decision from a spreadsheet.</li>
        <li><strong>Next:</strong> connected POS and marketplace data, multi-branch control, partner API, and Bangla voice interaction.</li>
        <li><strong>Later:</strong> demand sensing, supplier matching and consent-based working-capital insights for shops that have no formal credit history.</li>
      </ul>
      <p>We start with one shop, one CSV and one order list that is right more often than a guess. That is the foundation for a trusted retail data platform.</p>
    `,
  ),

  // ------------------------------------------------------- Technical docs
  docs(
    'product-overview',
    'A · Product Overview',
    'What it does, who it serves, and the jobs it completes.',
    `
      <p>Smart Restock AI is a no-login decision-support web app for small retailers. It combines a React dashboard, a TypeScript data layer, a small-data forecasting engine (Node and browser) and an optional Supabase backend.</p>
      <h3>Target users</h3>
      <table>
        <thead><tr><th>User</th><th>Context</th><th>Core job</th></tr></thead>
        <tbody>
          <tr><td><strong>Supershop owner</strong></td><td>Hundreds of SKUs, daily walk-in sales, supplier lead times of 2–7 days</td><td>Know what to reorder before a fast product runs out, especially before Eid.</td></tr>
          <tr><td><strong>Online seller</strong></td><td>Facebook page or marketplace orders, small team, limited cash</td><td>Spot which products are dead stock and where cash is stuck.</td></tr>
          <tr><td><strong>Small business</strong></td><td>Stationery, electronics, pharmacy-like shops with steady demand</td><td>Get a simple weekly order list without learning a complex tool.</td></tr>
          <tr><td><strong>Chain manager</strong> (upcoming)</td><td>Several branches</td><td>Compare branch-level risk and reorder from one central view.</td></tr>
        </tbody>
      </table>
      <h3>Core use cases</h3>
      <ul>
        <li><strong>Daily restock:</strong> open the dashboard, see urgent products, copy the order list.</li>
        <li><strong>Risk review:</strong> quantify sales at risk and cash stuck in slow or dead stock.</li>
        <li><strong>Festival planning:</strong> see measured uplift and upcoming dates for Eid and Pohela Boishakh.</li>
        <li><strong>First-time data check:</strong> upload a CSV, review rejected rows, and run the browser analysis.</li>
      </ul>
    `,
  ),
  docs(
    'feature-matrix',
    'B · Feature Matrix',
    'Current, upcoming and planned — with live status.',
    '',
  ),
  docs(
    'architecture',
    'C · Architecture Diagram',
    'Five layers, from the browser to Postgres.',
    `
      <p>The app is a static single-page application. All reads go through one module, <code>src/lib/api.ts</code>, which tries Supabase first and falls back to local demo JSON on any failure. The same pure formulas exist in the Node engine and in <code>src/lib/engine.ts</code> for CSV uploads in the browser.</p>
      <p>The docs module is lazy-loaded at <code>/docs</code> and <code>/docs/admin</code>. Its data layer uses Supabase Auth, row-level security and versioned JSON documents when the <code>docs_*</code> tables exist; otherwise it runs in a clearly labelled browser-local preview mode.</p>
    `,
  ),
  docs(
    'data-flow',
    'D · Data Flow Diagram',
    'From a raw sales row to a reorder decision and back.',
    `
      <p>Each run is deterministic for the same input. The pipeline is: aggregate daily series → winsorize extreme spikes → select a model by rolling-origin backtest → build a 30-day forecast with an interval → calculate safety stock, target stock and reorder quantity → calculate shortage and excess exposure → class each product → generate Bangla and English advice.</p>
      <p>A failed product is recorded in <code>run.notes</code> and never stops the rest of the run.</p>
    `,
  ),
  docs(
    'tech-stack',
    'E · Technology Stack',
    'Small, standard tools with a thin dependency surface.',
    `
      <table>
        <thead><tr><th>Layer</th><th>Technology</th><th>Used for</th></tr></thead>
        <tbody>
          <tr><td><strong>Frontend</strong></td><td>React 18, TypeScript 5.6, Vite 6, React Router 6, TanStack Query 5, Tailwind CSS 4, Recharts, lucide-react</td><td>SPA routing, data caching, charts, landing page and docs UI.</td></tr>
          <tr><td><strong>CSV and files</strong></td><td>PapaParse, browser File API, Blob downloads</td><td>CSV validation, sample templates, order list export, docs Markdown export.</td></tr>
          <tr><td><strong>Backend API</strong></td><td>Node.js HTTP server, no framework</td><td>Health check, demo dataset endpoint, CSV analysis endpoint.</td></tr>
          <tr><td><strong>Data platform</strong></td><td>Supabase Postgres, SQL views, Row Level Security, RLS policies and security-definer RPCs</td><td>Products, sales, forecasts, recommendations, events, docs settings, content, versions, analytics and admins.</td></tr>
          <tr><td><strong>AI stack</strong></td><td>Custom statistical models in JavaScript; optional LLM through the <code>ask-ai</code> Supabase Edge Function</td><td>Forecasting, model selection, grounded question answering, deterministic local answers.</td></tr>
          <tr><td><strong>Auth</strong></td><td>Supabase Auth (email + password) for docs admins; app workspace has no sign-in</td><td>Admin identity, JWT passed to RLS, role lookup in <code>docs_admins</code>.</td></tr>
          <tr><td><strong>Infrastructure</strong></td><td>Static Vite build on an edge/CDN host; Supabase managed Postgres and Edge Functions; Vite dev server on <code>127.0.0.1</code></td><td>Hosting, database, serverless AI call, local development.</td></tr>
          <tr><td><strong>Docs rendering</strong></td><td>Custom SVG diagram renderer, sanitized HTML, print CSS, Markdown serializer</td><td>No heavy docs framework. The page stays fast and self-contained.</td></tr>
        </tbody>
      </table>
    `,
  ),
  docs(
    'api-documentation',
    'F · API Documentation',
    'Endpoints used, endpoints exposed, and the auth model.',
    `
      <h3>APIs exposed by the project</h3>
      <table>
        <thead><tr><th>Method</th><th>Path</th><th>Auth</th><th>Purpose</th><th>Response</th></tr></thead>
        <tbody>
          <tr><td>GET</td><td><code>/api/health</code></td><td>None</td><td>Liveness check for the Node API</td><td><code>{ ok, service, version }</code></td></tr>
          <tr><td>GET</td><td><code>/api/demo/:storeType</code></td><td>None</td><td>Read one seeded demo dataset</td><td>Full dataset JSON; 404 for unknown type</td></tr>
          <tr><td>POST</td><td><code>/api/analyze</code></td><td>None in local demo</td><td>Run the engine on <code>{ storeType, rows }</code></td><td>Dataset JSON; 400 for empty or bad rows</td></tr>
          <tr><td>POST</td><td><code>/functions/v1/ask-ai</code></td><td>Supabase anon key</td><td>Ask a question about the computed shop context</td><td><code>{ answer, key_numbers, recommended_action, followups }</code></td></tr>
        </tbody>
      </table>
      <h3>Data APIs used (Supabase REST)</h3>
      <table>
        <thead><tr><th>Resource</th><th>Access</th><th>Notes</th></tr></thead>
        <tbody>
          <tr><td><code>products</code>, <code>sales</code>, <code>events</code></td><td>anon read</td><td>Store type filters products; sales fetch the last 730 days, capped at 20,000 rows.</td></tr>
          <tr><td><code>latest_recommendations</code>, <code>latest_forecasts</code>, <code>latest_metrics</code>, <code>latest_run</code></td><td>anon read</td><td>SQL views expose only rows from the latest successful run per store type.</td></tr>
          <tr><td><code>docs_settings</code></td><td>anon read; admin write</td><td>Visibility mode and scheduled window. Public read needs no login.</td></tr>
          <tr><td><code>docs_content</code></td><td>read only while <code>docs_is_open()</code>, or for an admin; admin write</td><td><code>draft</code> and <code>published</code> JSON documents plus version number.</td></tr>
          <tr><td><code>docs_versions</code></td><td>admin only</td><td>Immutable published snapshots with note, author and timestamp.</td></tr>
          <tr><td><code>docs_analytics</code></td><td>anon insert; admin read</td><td>Privacy-friendly page, section, export and share events.</td></tr>
          <tr><td><code>docs_admins</code></td><td>admin read; no direct writes</td><td>Writes happen only through security-definer RPCs.</td></tr>
        </tbody>
      </table>
      <h3>Admin RPCs</h3>
      <ul>
        <li><code>docs_admin_role()</code> → current user’s role or null.</li>
        <li><code>docs_claim_admin()</code> → lets the first authenticated user claim <code>super_admin</code> while the table is empty.</li>
        <li><code>docs_list_admins()</code>, <code>docs_grant_admin(email, role)</code>, <code>docs_revoke_admin(user_id)</code> → super-admin account management.</li>
        <li><code>docs_is_open()</code> → boolean used by RLS and the public gate.</li>
      </ul>
      <h3>Auth model</h3>
      <p>The public app and public docs are anonymous. Admin writes require a Supabase Auth JWT belonging to a row in <code>docs_admins</code>. Roles are <code>admin</code> (edit, publish, schedule) and <code>super_admin</code> (also grant or revoke admins). In local preview mode, a passcode-protected local owner session protects the editor on this browser only; it is not a production security boundary.</p>
    `,
  ),
  docs(
    'data-layer',
    'G · Data Layer',
    'Sources, parsing, storage and privacy.',
    `
      <h3>Data sources</h3>
      <ul>
        <li><strong>Uploaded CSV:</strong> columns <code>date, product, qty, price, cost, stock, category</code> (aliases accepted for several columns). Limits: 5 MB, 50,000 rows, at least 14 days; reliability warning under 56 days.</li>
        <li><strong>Seeded demo data:</strong> <code>data/demo/*.json</code>, generated by <code>backend/generate_demo.mjs</code> with a fixed seed (1 Dec 2025 → 11 Dec 2026). Clearly labelled as synthetic.</li>
        <li><strong>Supabase tables:</strong> products, sales, forecast runs, forecasts, recommendations, model metrics, events, upload batches, CSV staging.</li>
        <li><strong>Events calendar:</strong> real festival dates in <code>events</code>, with measured uplift and observation count.</li>
        <li><strong>Docs data:</strong> settings, content drafts, published snapshots, versions, analytics events and admin roles.</li>
      </ul>
      <h3>Parsing and validation</h3>
      <p>PapaParse reads UTF-8 with or without BOM. The parser accepts <code>YYYY-MM-DD</code> and <code>DD/MM/YYYY</code>, rejects negative values, missing fields and non-numbers, and returns row-level issues. A product-mix hint suggests another shop type when at least two keywords match, but never blocks analysis.</p>
      <h3>Storage</h3>
      <ul>
        <li><strong>Database:</strong> Supabase Postgres. Index <code>sales_product_date_idx</code> supports per-product history loads. Views expose only the latest successful run.</li>
        <li><strong>Browser:</strong> language, store type, cart and demo orders in <code>localStorage</code>; chat and restock list in <code>sessionStorage</code>; the current uploaded dataset is held in memory.</li>
        <li><strong>Docs local mode:</strong> settings, draft, published content, versions, analytics and a PBKDF2-hashed owner passcode stay in this browser’s <code>localStorage</code>.</li>
      </ul>
      <h3>Privacy handling</h3>
      <ul>
        <li>Sales records contain no customer names, phone numbers or payment details.</li>
        <li>CSV analysis runs in the browser by default; the file is not sent to the Node API unless a caller chooses to post rows to <code>/api/analyze</code>.</li>
        <li>Only the Supabase anon key is shipped to the browser. The service-role key stays server-side.</li>
        <li>RLS protects every table. Docs analytics use a random per-session ID, not a tracking cookie or fingerprint.</li>
        <li>Docs HTML is sanitized on save and render; scripts, embeds, event handlers and inline styles are removed.</li>
      </ul>
    `,
  ),
  docs(
    'ai-layer',
    'H · AI Layer',
    'Small-data models, grounded answers, and clear limits.',
    `
      <h3>Forecasting models</h3>
      <table>
        <thead><tr><th>Model</th><th>Idea</th><th>Strength</th></tr></thead>
        <tbody>
          <tr><td><code>seasonal_naive</code></td><td>Repeat the same weekday from the last observed week</td><td>Strong, hard-to-beat retail baseline</td></tr>
          <tr><td><code>ses</code></td><td>Simple exponential smoothing (α = 0.35), flat forecast</td><td>Stable for low-volume or intermittent products</td></tr>
          <tr><td><code>holt_winters</code></td><td>Additive level, damped trend and weekly seasonality (α 0.3, β 0.05, γ 0.25, φ 0.9)</td><td>Captures trend and day-of-week effects</td></tr>
        </tbody>
      </table>
      <p><strong>Selection:</strong> every model is scored with rolling-origin backtesting (3 folds, 7-day horizon) on winsorized history. The model with the lowest WAPE wins. If the baseline wins, the interface says so. Under 56 days of history the advice is marked less reliable.</p>
      <p><strong>Interval:</strong> a 30-day forecast with lower and upper bands using ±1.96σ scaled by weekly horizon position.</p>
      <h3>Decision layer</h3>
      <ul>
        <li><code>safety_stock = z × σ × √lead_time</code>, with z = 1.6449 for a 95% service level.</li>
        <li><code>target = daily_avg × (lead_time + review_days) + safety_stock</code>.</li>
        <li><code>reorder_qty = max(0, ceil((target − on_hand − inbound) / pack_size) × pack_size)</code>, at least MOQ.</li>
        <li><code>days_of_cover = on_hand / daily_avg</code>; urgent if ≤ lead time, warn if ≤ lead time + 7 days.</li>
      </ul>
      <h3>Grounded Ask AI</h3>
      <p>The engine builds a compact JSON context (totals, up to 40 product lines, upcoming events). The <code>ask-ai</code> Edge Function gives the model only that context and asks for structured output: answer, up to four key numbers, one recommended action and up to three follow-up questions. When the model or function is unavailable, deterministic local templates answer the same questions in Bangla or English. The model never calculates official totals.</p>
      <h3>RAG and GraphRAG</h3>
      <p><strong>Current release:</strong> no vector RAG and no GraphRAG. Grounding comes from the structured, code-computed context, which is more reliable for numeric questions. <strong>Planned:</strong> GraphRAG over product, supplier and policy notes for multi-step questions with citations (see Roadmap).</p>
      <h3>Personalization and explainability</h3>
      <ul>
        <li>Each shop’s own history, lead times, MOQ, pack size, events and orders set the recommendations.</li>
        <li>Every product has <code>reason_bn</code> and <code>reason_en</code> generated from structured fields, plus an inspectable formula panel.</li>
        <li>Model choice, WAPE, bias, baseline WAPE and fold count are visible for each product.</li>
      </ul>
    `,
  ),
  docs(
    'roadmap',
    'I · Product Roadmap',
    'Short, mid and long term.',
    `
      <h3>Short term · next 3 months</h3>
      <ul>
        <li>Apply the docs SQL migration in production and move docs admin to Supabase Auth.</li>
        <li>Onboard 5–10 design-partner shops with real CSVs; publish verified accuracy numbers.</li>
        <li>Improve CSV column mapping for common POS exports and Bangla product names.</li>
        <li>Add automated tests for the docs access window and publishing flow.</li>
      </ul>
      <h3>Mid term · 3–9 months</h3>
      <ul>
        <li>Multi-branch dashboard, branch comparison and stock transfer suggestions.</li>
        <li>Scheduled POS and marketplace connectors; real-time sales ingestion.</li>
        <li>Bangla voice questions and voice replies in Ask AI.</li>
        <li>Partner API keys, webhooks and report export (PDF and CSV packs).</li>
        <li>Design-partner retention and paid conversion dashboards.</li>
      </ul>
      <h3>Long term · 9–18+ months</h3>
      <ul>
        <li>GraphRAG assistant over catalog, supplier and credit-policy knowledge with citations.</li>
        <li>Demand sensing from local events, weather and category trends.</li>
        <li>Consent-based inventory financing insights with lending partners.</li>
        <li>Expansion to South Asian markets with local language and festival packs.</li>
      </ul>
    `,
  ),
  docs(
    'performance-scalability',
    'J · Performance & Scalability',
    'What we expect to handle, and how it grows.',
    `
      <h3>Load expectations</h3>
      <table>
        <thead><tr><th>Dimension</th><th>Current design target</th><th>Behaviour</th></tr></thead>
        <tbody>
          <tr><td>Upload size</td><td>5 MB · 50,000 rows · 14+ days</td><td>Parsed in main thread; error rows skipped.</td></tr>
          <tr><td>SKUs per shop</td><td>Dozens now; hundreds to low thousands planned</td><td>Backtest cost grows linearly with SKUs and history length.</td></tr>
          <tr><td>History</td><td>Up to 2 years loaded from Supabase</td><td>Sales query capped at 20,000 rows; index on product and date.</td></tr>
          <tr><td>Forecast horizon</td><td>30 days per SKU</td><td>Computed once per run and stored.</td></tr>
          <tr><td>Live data latency</td><td>React Query stale time 60 seconds</td><td>Demo fallback keeps the UI usable during outages.</td></tr>
          <tr><td>Docs page</td><td>26 sections, lazy-loaded route</td><td>Admin bundle is loaded only on <code>/docs/admin</code>.</td></tr>
        </tbody>
      </table>
      <h3>Optimization already in place</h3>
      <ul>
        <li>Route-level code splitting with <code>React.lazy</code>; manual vendor chunks for React, charts and data libraries.</li>
        <li>Single data gateway with React Query caching and fallback; no repeated network calls per screen.</li>
        <li>Database views pre-filter the latest successful run; indexed sales lookup.</li>
        <li>Docs use <code>content-visibility: auto</code>, memoized search index and sanitized static HTML; no chart library on the public docs route.</li>
        <li>SVG diagrams are inline and have no runtime dependency.</li>
      </ul>
      <h3>Scale strategy</h3>
      <ol>
        <li>Move heavy batch forecasting to a queue-driven worker with per-store partitioning and precomputed SKU outputs.</li>
        <li>Paginate the products and order tables for very large catalogs; load sections on demand.</li>
        <li>Partition <code>sales</code> by date and cache aggregate features per product-day.</li>
        <li>Serve docs JSON from the edge cache and keep analytics writes asynchronous.</li>
        <li>Add load tests once real pilot volume is known; report measured numbers, not targets.</li>
      </ol>
    `,
  ),
  docs(
    'security',
    'K · Security',
    'Access boundaries, roles and data protection.',
    `
      <h3>Authentication</h3>
      <ul>
        <li>Customer workspace: no sign-in, no personal account data.</li>
        <li>Docs admin: Supabase Auth email and password, JWT session stored under a docs-specific key.</li>
        <li>Local preview admin: PBKDF2-SHA-256 passcode hash in <code>localStorage</code>, session flag in <code>sessionStorage</code>. Labelled as local-only, not production security.</li>
      </ul>
      <h3>Role-based access control</h3>
      <table>
        <thead><tr><th>Capability</th><th>Public</th><th>Admin</th><th>Super admin</th></tr></thead>
        <tbody>
          <tr><td>Read published docs while open</td><td>Yes</td><td>Yes</td><td>Yes</td></tr>
          <tr><td>Read draft, versions, analytics</td><td>No</td><td>Yes</td><td>Yes</td></tr>
          <tr><td>Save draft and publish</td><td>No</td><td>Yes</td><td>Yes</td></tr>
          <tr><td>Change visibility and schedule</td><td>No</td><td>Yes</td><td>Yes</td></tr>
          <tr><td>Grant or revoke admins</td><td>No</td><td>No</td><td>Yes</td></tr>
        </tbody>
      </table>
      <h3>Enforcement in the database</h3>
      <ul>
        <li>RLS on every docs table. <code>docs_content</code> is readable by anonymous users only when <code>docs_is_open()</code> returns true.</li>
        <li>Admin policies call <code>docs_admin_role()</code>, which reads <code>docs_admins</code> for <code>auth.uid()</code>.</li>
        <li>Admin management functions are security definer, check the caller, and are revoked from <code>anon</code>.</li>
        <li>The first-user claim is allowed only while <code>docs_admins</code> is empty. Apply the SQL and claim the account immediately.</li>
      </ul>
      <h3>Data protection</h3>
      <ul>
        <li>HTML is allow-list sanitized; links are limited to http(s), mailto, <code>#</code> and <code>/</code>. Team photos must be uploaded images resized in the browser, or same-origin/https URLs.</li>
        <li>Anon key is public by design; service-role keys and model API keys never enter the bundle.</li>
        <li>No customer PII is stored. Sales data is shop-level. Uploaded CSVs are processed locally unless a caller explicitly uses the analysis endpoint.</li>
        <li>Analytics store a random session ID and page/section event only; no cookies or fingerprints.</li>
      </ul>
      <h3>Known limitations</h3>
      <ul>
        <li>There is no customer account system, password reset for admins, or audit log beyond version history.</li>
        <li>The docs gate is enforced by RLS in cloud mode. In local preview mode the schedule is client-side only and can be changed by a local user.</li>
        <li>The Node demo API has no authentication and must not hold production data.</li>
      </ul>
    `,
  ),
  docs(
    'analytics',
    'L · Analytics',
    'KPIs for the product and for this docs page.',
    '',
  ),
  docs(
    'team-contributors',
    'M · Team & Contributors',
    'Who owns what.',
    `
      <p>The team profiles, photos, roles and email addresses are in <a href="#team">Team (section 11)</a>. The same data is used here, so there is one place to update.</p>
      <table>
        <thead><tr><th>Area</th><th>Responsibility</th><th>Where it lives</th></tr></thead>
        <tbody>
          <tr><td>Product and full-stack</td><td>Scope, UI, routing, docs admin, release and deploy.</td><td><code>src/pages/*</code>, <code>src/components/*</code>, <code>src/docs/*</code></td></tr>
          <tr><td>Forecasting and data</td><td>Models, backtest selection, restock formula, stock class and festival uplift.</td><td><code>backend/engine/*</code>, <code>src/lib/engine.ts</code></td></tr>
          <tr><td>Retail domain and onboarding</td><td>Shop-type templates, CSV parser, Bangla advisory wording.</td><td><code>src/lib/csv.ts</code>, <code>public/samples/*</code>, <code>src/i18n.ts</code></td></tr>
          <tr><td>Data platform and security</td><td>Schema, latest-run views, RLS, docs access control and analytics.</td><td><code>supabase/*.sql</code>, <code>src/docs/persistence.ts</code></td></tr>
        </tbody>
      </table>
      <p>To add a contributor, open <strong>Admin → Team</strong>. Upload a photo and it is center-cropped and resized to a 512 × 512 square before it is saved.</p>
    `,
  ),
  docs(
    'changelog',
    'N · Changelog',
    'Version history of the product and docs.',
    '',
  ),
];

export function createDefaultContent(): DocsContent {
  return {
    schemaVersion: 1,
    meta: {
      productName: 'Smart Restock AI',
      eyebrow: 'Live documentation · Pitch deck + technical whitepaper',
      headline: 'Smart Restock AI turns daily sales into the next order.',
      subheadline:
        'Demand forecasting and restock decisions for small shops, online sellers and supershops in Bangladesh. Bangla-first, priced in taka, and honest about accuracy.',
      deckTitle: 'Investor pitch deck',
      docsTitle: 'Technical whitepaper',
      description:
        'The live pitch deck and technical documentation of Smart Restock AI: the problem, the product, the business model, the team, the architecture, and the live system state.',
      location: 'Dhaka, Bangladesh',
      contactEmail: 'demandiq@users.noreply.github.com',
      version: '2.2.0',
    },
    team: {
      name: DEFAULT_TEAM.name,
      members: DEFAULT_TEAM.members.map((m) => ({ ...m })),
    },
    sections: DEFAULT_SECTIONS.map((s) => ({ ...s })),
    features: DEFAULT_FEATURES.map((f) => ({ ...f })),
    diagrams: {
      architecture: cloneDiagram(DEFAULT_ARCHITECTURE),
      dataFlow: cloneDiagram(DEFAULT_DATA_FLOW),
    },
    changelog: DEFAULT_CHANGELOG.map((c) => ({ ...c, items: [...c.items] })),
  };
}

function cloneDiagram(d: DiagramConfig): DiagramConfig {
  return { ...d, layers: d.layers.map((l) => ({ ...l })) };
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function normalizeSections(raw: unknown, fallback: DocSection[]): DocSection[] {
  if (!Array.isArray(raw)) return fallback;
  const out: DocSection[] = [];
  const seen = new Set<string>();
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const title = asString(obj.title, '').trim();
    if (!title) return;
    let id = asString(obj.id, '').trim().replace(/[^a-zA-Z0-9_-]/g, '-') || `section-${index + 1}`;
    while (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    out.push({
      id,
      part: obj.part === 'deck' ? 'deck' : 'docs',
      kicker: asString(obj.kicker, ''),
      title,
      html: sanitizeHtml(asString(obj.html, '')),
    });
  });
  return out.length ? out : fallback;
}

function normalizeFeatures(raw: unknown, fallback: FeatureConfig[]): FeatureConfig[] {
  if (!Array.isArray(raw)) return fallback;
  const allowed: FeatureConfig['status'][] = ['live', 'beta', 'upcoming', 'planned'];
  const out: FeatureConfig[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const name = asString(obj.name, '').trim();
    if (!name) return;
    out.push({
      id: asString(obj.id, `feature-${index + 1}`) || `feature-${index + 1}`,
      name,
      description: asString(obj.description, ''),
      group: asString(obj.group, 'Core') || 'Core',
      status: allowed.includes(obj.status as FeatureConfig['status']) ? (obj.status as FeatureConfig['status']) : 'planned',
      owner: asString(obj.owner, ''),
      metric: asString(obj.metric, ''),
    });
  });
  return out.length ? out : fallback;
}

function normalizeDiagram(raw: unknown, fallback: DiagramConfig): DiagramConfig {
  if (!raw || typeof raw !== 'object') return cloneDiagram(fallback);
  const obj = raw as Record<string, unknown>;
  const tones: DiagramConfig['layers'][number]['tone'][] = ['teal', 'purple', 'blue', 'amber', 'rose'];
  const layers = Array.isArray(obj.layers)
    ? obj.layers
        .map((item, index) => {
          if (!item || typeof item !== 'object') return null;
          const l = item as Record<string, unknown>;
          const label = asString(l.label, '').trim();
          if (!label) return null;
          return {
            id: asString(l.id, `step-${index + 1}`) || `step-${index + 1}`,
            label,
            detail: asString(l.detail, ''),
            tone: tones.includes(l.tone as DiagramConfig['layers'][number]['tone']) ? (l.tone as DiagramConfig['layers'][number]['tone']) : 'teal',
          };
        })
        .filter((l): l is DiagramConfig['layers'][number] => l !== null)
    : fallback.layers.map((l) => ({ ...l }));
  return {
    title: asString(obj.title, fallback.title),
    caption: asString(obj.caption, fallback.caption),
    layers: layers.length ? layers : fallback.layers.map((l) => ({ ...l })),
  };
}

function normalizeTeam(raw: unknown, fallback: TeamConfig): TeamConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback, members: fallback.members.map((m) => ({ ...m })) };
  const obj = raw as Record<string, unknown>;
  const members = Array.isArray(obj.members)
    ? obj.members
        .map((item, index) => {
          if (!item || typeof item !== 'object') return null;
          const m = item as Record<string, unknown>;
          const name = asString(m.name, '').trim();
          if (!name) return null;
          return {
            id: asString(m.id, `member-${index + 1}`) || `member-${index + 1}`,
            name,
            role: asString(m.role, ''),
            email: asString(m.email, ''),
            photo: asString(m.photo, ''),
          };
        })
        .filter((m): m is TeamConfig['members'][number] => m !== null)
    : fallback.members.map((m) => ({ ...m }));
  return { name: asString(obj.name, fallback.name), members };
}

function normalizeChangelog(raw: unknown, fallback: ChangelogEntry[]): ChangelogEntry[] {
  if (!Array.isArray(raw)) return fallback;
  const out: ChangelogEntry[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const title = asString(obj.title, '').trim();
    if (!title) return;
    out.push({
      id: asString(obj.id, `chg-${index + 1}`) || `chg-${index + 1}`,
      version: asString(obj.version, ''),
      date: asString(obj.date, ''),
      title,
      items: Array.isArray(obj.items) ? obj.items.filter((i): i is string => typeof i === 'string' && i.trim().length > 0) : [],
    });
  });
  return out;
}

/** Merge unknown stored content with defaults and sanitize all HTML. */
export function normalizeContent(raw: unknown): DocsContent {
  const base = createDefaultContent();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  const metaRaw = obj.meta && typeof obj.meta === 'object' ? (obj.meta as Record<string, unknown>) : {};
  const meta = { ...base.meta };
  for (const key of Object.keys(meta) as (keyof DocsContent['meta'])[]) {
    meta[key] = asString(metaRaw[key], meta[key]);
  }
  const diagramsRaw = obj.diagrams && typeof obj.diagrams === 'object' ? (obj.diagrams as Record<string, unknown>) : {};
  return {
    schemaVersion: 1,
    meta,
    team: normalizeTeam(obj.team, base.team),
    sections: normalizeSections(obj.sections, base.sections),
    features: normalizeFeatures(obj.features, base.features),
    diagrams: {
      architecture: normalizeDiagram(diagramsRaw.architecture, base.diagrams.architecture),
      dataFlow: normalizeDiagram(diagramsRaw.dataFlow, base.diagrams.dataFlow),
    },
    changelog: normalizeChangelog(obj.changelog, base.changelog),
  };
}

export const SECTION_META: { part: 'deck' | 'docs'; label: string; short: string; icon: string }[] = [
  { part: 'deck', label: 'Part 01 · YC-style pitch deck', short: 'Pitch deck', icon: '01' },
  { part: 'docs', label: 'Part 02 · Technical documentation', short: 'Technical docs', icon: '02' },
];
