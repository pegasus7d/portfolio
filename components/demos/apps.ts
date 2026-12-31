type Kind = "data" | "crm" | "finance" | "commerce" | "ads" | "files" | "support" | "dev";
export interface App { id: string; name: string; kind: Kind; logo: string }

const app = (name: string, kind: Kind, logo: string): App => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, kind, logo,
});

/** Every built-in integration */
export const APPS: App[] = [
  app("BigQuery", "data", "bigquery.svg"),
  app("Snowflake", "data", "snowflake.svg"),
  app("Databricks", "data", "databricks.svg"),
  app("PostgreSQL", "data", "postgresql.svg"),
  app("MySQL", "data", "mysql.svg"),
  app("Google Ads", "ads", "googleads.svg"),
  app("Meta Ads", "ads", "meta.svg"),
  app("Amazon Ads", "ads", "amazon.svg"),
  app("LinkedIn Ads", "ads", "linkedin.svg"),
  app("Klaviyo", "ads", "klaviyo.webp"),
  app("Shopify", "commerce", "shopify.svg"),
  app("Square", "commerce", "square.svg"),
  app("ShipBob", "commerce", "shipbob.webp"),
  app("Meta Catalog", "commerce", "meta.svg"),
  app("Seller Central", "commerce", "amazon.svg"),
  app("Merchant Center", "commerce", "googlemerchant.svg"),
  app("QuickBooks", "finance", "quickbooks.svg"),
  app("Plaid", "finance", "plaid.webp"),
  app("SAP S/4HANA", "finance", "sap.svg"),
  app("NetSuite", "finance", "netsuite.webp"),
  app("Salesforce", "crm", "salesforce.svg"),
  app("Amplemarket", "crm", "amplemarket.webp"),
  app("Zendesk", "support", "zendesk.svg"),
  app("Genesys Cloud", "support", "genesys.webp"),
  app("Slack", "support", "slack.svg"),
  app("Google Drive", "files", "googledrive.svg"),
  app("Jira", "dev", "jira.svg"),
  app("GitHub", "dev", "github.svg"),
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
