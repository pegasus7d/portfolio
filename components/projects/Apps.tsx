import SmallPicture from "@/components/ui/SmallPicture";
import { FACTS } from "@/lib/facts";
import "./apps.css";

/** Every built-in integration, with its logo in public/icons/apps/ */
const APPS = [
  ["BigQuery", "bigquery.svg"],
  ["Snowflake", "snowflake-2.svg"],
  ["Databricks", "databricks-2.svg"],
  ["PostgreSQL", "postgresql-2.svg"],
  ["MySQL", "mysql.svg"],
  ["Google Ads", "googleads-2.svg"],
  ["Meta Ads", "meta-2.svg"],
  ["Amazon Ads", "amazon.svg"],
  ["LinkedIn Ads", "linkedin.svg"],
  ["Klaviyo", "klaviyo.webp"],
  ["Shopify", "shopify-2.svg"],
  ["Square", "square-2.svg"],
  ["ShipBob", "shipbob.webp"],
  ["Meta Catalog", "meta-2.svg"],
  ["Seller Central", "amazon.svg"],
  ["Merchant Center", "googlemerchant.svg"],
  ["QuickBooks", "quickbooks.svg"],
  ["Plaid", "plaid-96.webp"],
  ["SAP S/4HANA", "sap-2.svg"],
  ["NetSuite", "netsuite.webp"],
  ["Salesforce", "salesforce-2.svg"],
  ["Amplemarket", "amplemarket.webp"],
  ["Zendesk", "zendesk-2.svg"],
  ["Genesys Cloud", "genesys-96.webp"],
  ["Slack", "slack.svg"],
  ["Google Drive", "googledrive.svg"],
  ["Jira", "jira-2.svg"],
  ["GitHub", "github-2.svg"],
] as const;

/** All the apps the AI can be connected to, small and quiet. The story on that page uses two of them. */
export default function Apps() {
  return (
    <figure className="apps">
      <figcaption>{FACTS.integrations} apps, and one question</figcaption>
      <ul>
        {APPS.map(([name, logo]) => (
          <li key={name}>
            <SmallPicture src={`/icons/apps/${logo}`} alt={name} title={name} width={24} height={24} />
          </li>
        ))}
      </ul>
    </figure>
  );
}
