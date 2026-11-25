// Data transcribed from the CLI page template.
export const STEPS = [
  "Report",
  "Schedule",
  "Delivery"
] as const;

export const DATASETS = [
  {
    "value": "pipeline",
    "label": "Sales pipeline"
  },
  {
    "value": "revenue",
    "label": "Revenue and bookings"
  },
  {
    "value": "churn",
    "label": "Churn and retention"
  },
  {
    "value": "support",
    "label": "Support tickets"
  },
  {
    "value": "usage",
    "label": "Product usage"
  }
] as const;

export const SECTIONS = [
  {
    "value": "summary",
    "label": "Executive summary",
    "description": "Headline numbers and week-over-week change."
  },
  {
    "value": "charts",
    "label": "Trend charts",
    "description": "Twelve-week series for each headline metric."
  },
  {
    "value": "breakdown",
    "label": "Segment breakdown",
    "description": "Split by region, plan, and account size."
  },
  {
    "value": "anomalies",
    "label": "Anomaly callouts",
    "description": "Metrics more than two standard deviations off trend."
  }
] as const;

export const RECIPIENTS = [
  {
    "value": "exec",
    "label": "exec-staff@northwind.dev"
  },
  {
    "value": "sales",
    "label": "Sales leadership (9 people)"
  },
  {
    "value": "finance",
    "label": "finance@northwind.dev"
  },
  {
    "value": "amara",
    "label": "Amara Diallo"
  },
  {
    "value": "felix",
    "label": "Felix Tran"
  }
] as const;

export const TIMEZONES = [
  {
    "value": "pt",
    "label": "Pacific Time (PT)"
  },
  {
    "value": "et",
    "label": "Eastern Time (ET)"
  },
  {
    "value": "gmt",
    "label": "Greenwich Mean Time (GMT)"
  },
  {
    "value": "cet",
    "label": "Central European Time (CET)"
  }
] as const;

export const WEEKDAYS = [
  {
    "value": "mon",
    "label": "Monday"
  },
  {
    "value": "tue",
    "label": "Tuesday"
  },
  {
    "value": "wed",
    "label": "Wednesday"
  },
  {
    "value": "thu",
    "label": "Thursday"
  },
  {
    "value": "fri",
    "label": "Friday"
  }
] as const;
