# Potluck!

**Plan a potluck for up to ten people: the host sets the menu as slots, friends claim dishes from one invite link, and everyone can see what's still missing and what's safe to eat.**

Built for *Project 3: An App for Ten People*, a full-stack CRUD app with a login and a database.

## Why it exists

Potluck planning usually happens in a group chat: three people bring potato salad, nobody brings drinks, and the friend with a nut allergy has to ask about every dish. Potluck! puts the menu in one place:

- **Audience:** a host and up to nine friends, family or neighbours. Most open the link on a phone.
- **One main record:** a *dish* (name, course, dietary tags, notes).
- **One shared action:** *claiming* a dish for an open slot.
- **One rule:** only members of a potluck can see its menu, and a dish can be changed only by the person bringing it or by the host.

## Features (CRUD)

| | Events | Dishes |
|---|---|---|
| **Create** | Host a potluck with a title, date, place, note and course slots (e.g. 2 mains, 3 sides) | Claim an open slot or bring an extra, with dietary tags and notes |
| **Read** | Live menu with a "still needed" summary, per-course progress and a dietary summary | Filter by course or dietary need (vegan, gluten-free, nut-free…) |
| **Update** | Host edits details and slot counts | Bringer (or host) edits name, course, tags |
| **Delete** | Host cancels the event | Unclaim a dish, which reopens its slot |

Also: username/password accounts (bcrypt-hashed, httpOnly session cookie), an invite link that signs up and joins in one step, a **10-person cap** per potluck, and duplicate-dish protection.

## Tech stack

- [Next.js](https://nextjs.org) (App Router, React Server Components, Server Actions)
- SQLite via [better-sqlite3](https://github.com/WiseLibs/better-sqlite3). The database file is created in `data/` on first run.
- bcryptjs for password hashing, lucide-react for icons

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

On first run, a demo potluck, **Autumn Harvest & Board Game Night**, is created with four demo accounts. Every demo account uses the password `potluck123`:

| Username | Role |
|---|---|
| `maya` | host |
| `sam`, `priya`, `leo` | guests |

To start fresh, stop the server and delete `data/potluck.db`.

## Project structure

```
app/
  actions.ts          server actions: auth, events, dishes (every action re-checks permissions)
  page.tsx            landing / your potlucks
  e/[slug]/           event page (the menu) and host edit page
  login, signup, new  auth and create-event pages
components/           client components (menu board, dish sheet, forms)
lib/
  db.ts               SQLite schema + demo seed
  auth.ts             sessions and password hashing
  potluck.ts          data-access layer and access rules
  menu.ts             courses, dietary tags, limits
```

## Demo photo credits

The demo dish photos are hotlinked from Wikimedia Commons:

- Vegetable lasagna: Chris Light, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Vegetable_Lasagna_10-07_to_22_439.jpg))
- Roasted carrots: Daderot, CC0 ([source](https://commons.wikimedia.org/wiki/File:Roasted_carrots_with_spiced_labneh,_sumac,_and_mint_-_Cambridge,_MA.jpg))
- Apple crumble: Jonathan Harker, CC BY 4.0 ([source](https://commons.wikimedia.org/wiki/File:British_apple_crumble_05.jpg))
- Spring rolls: Srujanabotcha, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Golden_Vegetable_Spring_Rolls_Served_with_Dipping_Sauce.jpg))
- Chicken curry: Gaurav Dhwaj Khadka, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Chicken_Curry_9.jpg))
- Brownies: jeffreyw, CC BY 2.0 ([source](https://commons.wikimedia.org/wiki/File:Several_brownies.jpg))
