export type DocsPart = 'deck' | 'docs';
export type FeatureStatus = 'live' | 'beta' | 'upcoming' | 'planned';
export type DiagramTone = 'teal' | 'purple' | 'blue' | 'amber' | 'rose';
export type DocsBackend = 'cloud' | 'local';
export type AdminRole = 'super_admin' | 'admin';
export type VisibilityMode = 'on' | 'off' | 'scheduled';

export interface DocSection {
  id: string;
  part: DocsPart;
  kicker: string;
  title: string;
  html: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  /** Resized square image as a data URL, or a same-origin / https URL. Empty = initials avatar. */
  photo: string;
}

export interface TeamConfig {
  name: string;
  members: TeamMember[];
}

export interface FeatureConfig {
  id: string;
  name: string;
  description: string;
  group: string;
  status: FeatureStatus;
  owner: string;
  /** Key read from the live snapshot. Empty = no live value. */
  metric: string;
}

export interface DiagramLayer {
  id: string;
  label: string;
  detail: string;
  tone: DiagramTone;
}

export interface DiagramConfig {
  title: string;
  caption: string;
  layers: DiagramLayer[];
}

export interface ChangelogEntry {
  id: string;
  version: string;
  date: string;
  title: string;
  items: string[];
}

export interface DocsMeta {
  productName: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  deckTitle: string;
  docsTitle: string;
  description: string;
  location: string;
  contactEmail: string;
  version: string;
}

export interface DocsContent {
  schemaVersion: 1;
  meta: DocsMeta;
  team: TeamConfig;
  sections: DocSection[];
  features: FeatureConfig[];
  diagrams: {
    architecture: DiagramConfig;
    dataFlow: DiagramConfig;
  };
  changelog: ChangelogEntry[];
}

export interface DocsSettings {
  mode: VisibilityMode;
  startAt: string;
  endAt: string;
  updatedAt: string;
  updatedBy: string;
}

export type AccessStatus = 'open' | 'off' | 'scheduled' | 'expired';

export interface AccessState {
  status: AccessStatus;
  isOpen: boolean;
  settings: DocsSettings;
}

export interface AdminAccount {
  userId: string;
  email: string;
  role: AdminRole;
  createdAt?: string;
}

export interface AdminSession {
  backend: DocsBackend;
  email: string;
  role: AdminRole;
  userId: string;
}

export interface DocsVersion {
  id?: string | number;
  version: number;
  content: DocsContent;
  note: string;
  publishedAt: string;
  publishedBy: string;
}

export interface AnalyticsEvent {
  id?: number;
  event: 'page_view' | 'section_view' | 'export_md' | 'export_pdf' | 'share' | 'admin_login';
  sectionId: string | null;
  path: string | null;
  sessionId: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  views: number;
  sessions: number;
  exports: number;
  shares: number;
  sections: { id: string; count: number }[];
  days: { date: string; count: number }[];
  recent: AnalyticsEvent[];
  backend: DocsBackend;
}

export interface PublishedDocs {
  backend: DocsBackend;
  settings: DocsSettings;
  access: AccessState;
  content: DocsContent | null;
  version: number;
  publishedAt: string | null;
  publishedBy: string | null;
  schemaReady: boolean;
}

export interface AdminSnapshot {
  backend: DocsBackend;
  session: AdminSession;
  settings: DocsSettings;
  draft: DocsContent;
  published: DocsContent | null;
  version: number;
  publishedAt: string | null;
  publishedBy: string | null;
  draftUpdatedAt: string | null;
  versions: DocsVersion[];
  analytics: AnalyticsSummary;
  admins: AdminAccount[];
}

export interface LiveSnapshot {
  generatedAt: string;
  source: 'live' | 'empty';
  dataAsOf: string;
  storeType: string;
  businessName: string;
  products: number;
  historyDays: number;
  historyStart: string;
  urgent: number;
  warn: number;
  ok: number;
  reorderNow: number;
  moneyAtRisk: number;
  stuckCash: number;
  lostMargin: number;
  stockValue: number;
  wape: number | null;
  baselineWape: number | null;
  forecastCoverage: number;
  events: number;
  upcomingEvents: number;
  ordersRecorded: number;
  cartItems: number;
  langPair: number;
  dataQuality: number;
  docsSessions: number;
  docsViews: number;
  docsExports: number;
  apiOnline: boolean | null;
  docsBackend: DocsBackend;
  featuresLive: number;
  featuresTotal: number;
  changelogLatest: string;
  metric: Record<string, string>;
}
