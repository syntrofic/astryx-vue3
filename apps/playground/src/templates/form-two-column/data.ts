// Data transcribed from the CLI page template.
export const INQUIRY_REASONS = [
  "New business",
  "General inquiry",
  "Press & media",
  "Partnerships",
  "Product feedback",
  "Technical support",
  "Other"
] as const;

export const BUDGET_OPTIONS = [
  "Under $10k",
  "$10k – $50k",
  "$50k – $100k",
  "$100k – $500k",
  "$500k+",
  "Not sure yet"
] as const;

export const CONTACT_COLUMNS = [
  {
    "label": "General inquiries",
    "email": "hello@company.com"
  },
  {
    "label": "New business",
    "email": "newbiz@company.com"
  },
  {
    "label": "Press & partnerships",
    "email": "press@company.com"
  }
] as const;
