/**
 * The ONE place for the app name, app IDs and company contact details (PRD 8.7, BR-LP-05, OD-02).
 * Sentences in src/text/en.ts never contain the name. A screen that needs it
 * (feedback subject, About, and the two PRD lines that name the app) passes it in:
 *   t("help.feedbackSubject", { appName: appConfig.appName })
 */
export const appConfig = {
  /** Working name until the final name is announced (DE-07). */
  appName: "WPT 202 - A",
  /** Dev and preview builds (OD-02). Used unless APP_VARIANT=release. */
  developmentAppId: "in.whitepixeltechnologies.wpt202a.dev",
  developmentAppName: "WPT 202 - A Dev",
  /** Store release only. Signed and uploaded only by the company on its own machines. */
  releaseAppId: "in.whitepixeltechnologies.wpt202a",
  companyName: "White Pixel Technologies",
  supportEmail: "contactus@whitepixeltechnologies.in",
  website: "www.whitepixeltechnologies.in",
} as const;
