type Kind = "data" | "crm" | "finance" | "commerce" | "ads" | "files" | "support" | "dev";
export interface App { id: string; name: string; kind: Kind; logo?: string }

const app = (name: string, kind: Kind, logo?: string): App => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, kind, logo,
});

/** Every built-in integration */
export const APPS: App[] = [
  app("BigQuery", "data", "bigquery"),
  app("Snowflake", "data", "snowflake"),
  app("Databricks", "data", "databricks"),
  app("PostgreSQL", "data", "postgresql"),
  app("MySQL", "data", "mysql"),
  app("Google Ads", "ads", "googleads"),
  app("Meta Ads", "ads", "meta"),
  app("Amazon Ads", "ads", "amazon"),
  app("LinkedIn Ads", "ads", "linkedin"),
  app("Klaviyo", "ads"),
  app("Shopify", "commerce", "shopify"),
  app("Square", "commerce", "square"),
  app("ShipBob", "commerce"),
  app("Meta Catalog", "commerce", "meta"),
  app("Seller Central", "commerce", "amazon"),
  app("Merchant Center", "commerce", "googlemerchant"),
  app("QuickBooks", "finance", "quickbooks"),
  app("Plaid", "finance"),
  app("SAP S/4HANA", "finance", "sap"),
  app("NetSuite", "finance"),
  app("Salesforce", "crm", "salesforce"),
  app("Amplemarket", "crm"),
  app("Zendesk", "support", "zendesk"),
  app("Genesys Cloud", "support"),
  app("Slack", "support", "slack"),
  app("Google Drive", "files", "googledrive"),
  app("Jira", "dev", "jira"),
  app("GitHub", "dev", "github"),
];

const ONE: Record<Kind, string> = {
  data: "Which customers are most active this month?",
  crm: "Which deals went quiet this week?",
  finance: "Which invoices are overdue?",
  commerce: "What sold best this week?",
  ads: "Which campaign costs the most per sale?",
  files: "What changed in the latest contract?",
  support: "What are people asking about today?",
  dev: "What is blocking the next release?",
};
const TWO: [Kind, Kind, string][] = [
  ["ads", "commerce", "Did the ads pay for themselves?"],
  ["crm", "finance", "Which won deals are still unpaid?"],
  ["commerce", "support", "Which orders caused the most tickets?"],
  ["commerce", "finance", "Do our sales match what reached the bank?"],
  ["ads", "crm", "Which campaign brought in the best leads?"],
  ["ads", "finance", "How much of last month's spend was on ads?"],
  ["data", "commerce", "Who bought once and never came back?"],
  ["crm", "support", "Which big customers are unhappy?"],
  ["dev", "support", "Which bug causes the most tickets?"],
  ["files", "finance", "Do these invoices match the contracts?"],
];

/** The kind of question these apps can answer together */
export function question(apps: App[]) {
  const last = apps[apps.length - 1];
  for (const other of apps.slice(0, -1).reverse())
    for (const [a, b, text] of TWO)
      if ((a === last.kind && b === other.kind) || (b === last.kind && a === other.kind)) return text;
  return ONE[last.kind];
}
