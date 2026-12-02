---
version: 1
slug: "app-e-slug-page-tsx"
primary_target: "app/e/[slug]/page.tsx"
related_targets: ["app/page.tsx","app/layout.tsx"]
---

# Event menu (app/e/[slug]) and app shell

Scope: the whole web app (landing, auth, create/edit event, event menu). Visitor mode: Operate (landing: Persuade, same world).
Audience: a host and up to nine friends on phones; job: see what's missing and claim a dish in under a minute.
Constraints: login required; 10-person cap; members-only menu; owner-or-host edits.

## Direction contract

THESIS: Tonight's potluck is printed as the dinner's menu card. Courses are ruled lists where open lines wait for a name. This replaces the category default of a progress bar over a grid of rounded cards.

OWN-WORLD: Ivory cotton card stock (#F6F0E4) with letterpress ink (#26231F), an oxblood shell band (#7A2B1F), sage (#3F5E47) for dietary marks and mustard (#D49A2A) for "still needed". Gloock display, Hanken Grotesk UI, small-cap course counts. Elements are hairline rules and dot leaders; there are no floating cards, gradients or eyebrows.

STORY: A guest opens the link, sees the event and what is still needed, finds an open line in a course, taps it, names their dish and tags allergens. Their line then inks into the menu. The host edits details and slots, and removes lines.

FIRST VIEWPORT: The oxblood band holds the brand and user plus the event title (Gloock, ~44px on mobile, ~72px on desktop), the date and place, and the ten-seat roster. A still-needed line sits directly under the band. Courses follow as ruled lists (dish ···· guest), with open lines in oxblood. The primary action, Bring a dish, is a sticky bar on mobile and lives in the band on desktop.

FORM: candidate 3 of 7 (Bill of Fare: letterpress dinner-party menu card); seed:fb2f535ea05149b0. Signature move: the course list set with dot leaders, where a newly claimed line inks in left to right. Raises: hairline lists (japanese-high-density-web), visible fixed capacity per course (cassette j-card), a ten-seat roster (character goods), and hierarchy by scale alone (variable-font specimen).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
