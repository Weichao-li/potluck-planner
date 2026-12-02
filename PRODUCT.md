# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
A host and up to nine friends, family or neighbours planning one shared meal (a party, a family gathering, a board-game night). Guests mostly open the invite link on a phone, often in a group chat, and want to claim a dish in under a minute. The host sets up the event on a laptop or phone and checks back on what is still missing.

## Product Purpose
Potluck! coordinates who brings what to a potluck so the menu is balanced and nothing doubles up. Success: every slot the host asked for is claimed, guests with dietary needs can see what they can eat, and nobody had to chase anyone in the group chat.

## Positioning
Built for one table of at most ten people, not for events at scale. The host defines the menu as slots (2 mains, 3 sides…), and the page shows at a glance which slots are still open.

## Operating Context
- Shared via one invite link; the app is the single source of truth instead of a group-chat list.
- Built as a course project ("An App for Ten People"): a CRUD app with login and a database, run locally and shared as a GitHub repo, with a short demo video.

## Capabilities and Constraints
- Accounts with username + password (required by the course brief); joining from an invite link signs up and joins in one step.
- Each potluck caps at 10 members. Only members see the menu.
- Records: events (title, date/time, location, host note, category slot targets) and dishes (name, category, dietary tags, serving notes).
- Categories: Appetizer, Main, Side, Dessert, Drink, Supplies. Dietary tags: Vegan, Vegetarian, Gluten-Free, Nut-Free, Dairy-Free, Spicy.
- Access rule: a dish can be edited or removed by the person who brought it or by the host; only the host edits or deletes the event.
- Duplicate dish names in one event are refused.
- Stack: Next.js (App Router, server actions) + SQLite (better-sqlite3), runs locally.

## Brand Commitments
- Name: **Potluck!** (with the exclamation mark).
- Voice: warm, plain, a little playful; never corporate.

## Evidence on Hand
- Seed demo event "Autumn Harvest & Board Game Night" with four demo guests (synthetic). No real users, testimonials or photos exist; none may be invented.

## Product Principles
1. Claiming a dish is the core action: it must be one tap from anywhere on the event page.
2. Show what's missing before what's done.
3. Dietary safety is first-class information, not decoration.
4. Ten people, one table: intimacy over scale.

## Accessibility & Inclusion
Mobile-first, keyboard accessible, WCAG AA contrast; respect reduced motion.
