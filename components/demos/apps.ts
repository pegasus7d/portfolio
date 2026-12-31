type Kind = "data" | "crm" | "finance" | "commerce" | "ads" | "files" | "support" | "dev";
export interface App { id: string; name: string; kind: Kind; mine: boolean; logo?: string }

const app = (name: string, kind: Kind, mine: boolean, logo?: string): App => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, kind, mine, logo,
});

/** Every built-in integration, and whether I was the one who shipped it */
export const APPS: App[] = [
  app("BigQuery", "data", true, "bigquery"),
  app("Snowflake", "data", true, "snowflake"),
  app("Databricks", "data", true, "databricks"),
  app("PostgreSQL", "data", true, "postgresql"),
  app("MySQL", "data", true, "mysql"),
  app("Google Ads", "ads", true, "googleads"),
  app("Meta Ads", "ads", true, "meta"),
  app("Amazon Ads", "ads", true, "amazon"),
  app("LinkedIn Ads", "ads", false, "linkedin"),
  app("Klaviyo", "ads", true),
  app("Shopify", "commerce", true, "shopify"),
  app("Square", "commerce", true, "square"),
  app("ShipBob", "commerce", true),
  app("Meta Catalog", "commerce", true, "meta"),
  app("Seller Central", "commerce", false, "amazon"),
  app("Merchant Center", "commerce", false, "googlemerchant"),
  app("QuickBooks", "finance", true, "quickbooks"),
  app("Plaid", "finance", true),
  app("SAP S/4HANA", "finance", true, "sap"),
  app("NetSuite", "finance", false),
  app("Salesforce", "crm", false, "salesforce"),
  app("Amplemarket", "crm", true),
  app("Zendesk", "support", true, "zendesk"),
  app("Genesys Cloud", "support", true),
  app("Slack", "support", true, "slack"),
  app("Google Drive", "files", false, "googledrive"),
  app("Jira", "dev", false, "jira"),
  app("GitHub", "dev", false, "github"),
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
