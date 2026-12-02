# Potluck!

**Plan a potluck for up to ten people: the host sets the menu as slots, friends claim dishes from one invite link, and everyone can see what's still missing and what's safe to eat.**

Built for *Project 3: An App for Ten People*, a full-stack CRUD app with a login and a database.

## Why it exists

Potluck planning usually happens in a group chat: three people bring fried bee hoon, nobody brings drinks, and the friend with a nut allergy has to ask about every dish. Potluck! puts the menu in one place:

- **Audience:** a host and up to nine friends, family or neighbours. Most open the link on a phone.
- **One main record:** a *dish* (name, course, dietary tags, notes).
- **One shared action:** *claiming* a dish for an open slot.
- **One rule:** only members of a potluck can see its menu, and a dish can be changed only by the person bringing it or by the host.

## Features (CRUD)

| | Events | Dishes |
|---|---|---|
| **Create** | Host a potluck with a title, date, place, note and course slots (e.g. 2 mains, 3 sides) | Claim an open slot or bring an extra, with dietary tags and notes |
| **Read** | Menu with a "still needed" strip (tap a course to claim it), per-course progress, a servings tally and a countdown | Filter by course, or tap a dietary count (vegan, gluten-free, nut-free…) to show only those dishes; tap a photo to enlarge it |
| **Update** | Host edits details and slot counts | Bringer (or host) edits name, course, tags |
| **Delete** | Host cancels the event | Unclaim a dish, which reopens its slot |

Also: username/password accounts (bcrypt-hashed, httpOnly session cookie), an invite link that signs up and joins in one step (the empty seats copy it), a **10-person cap** per potluck, an add-to-calendar file for guests, and duplicate-dish protection.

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

On first run, a demo potluck, **Year-End Makan & Mahjong Night**, is created with seven demo accounts. Every demo account uses the password `potluck123`:

| Username | Role |
|---|---|
| `maya` | host |
| `priya` | guest who hasn't picked a dish yet (good for trying the claim flow) |
| `farhan`, `leo`, `jiawei`, `nurul`, `daniel` | guests, each bringing a dish |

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

- Popiah: ProjectManhattan, CC BY-SA 3.0 ([source](https://commons.wikimedia.org/wiki/File:Popiah_2.jpg))
- Satay: Emrank, CC BY 2.0 ([source](https://commons.wikimedia.org/wiki/File:Satay_Senibong.jpg))
- Chicken curry: Gaurav Dhwaj Khadka, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Chicken_Curry_9.jpg))
- Mee goreng: Nur Aishah Binti Abdullah, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Mee_Goreng_Mamak.jpg))
- Nasi lemak: Jpatokal, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Nasi_lemak_on_banana_leaf.jpg))
- Sambal kangkong: Orderinchaos, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Sambal_kangkong_at_Toa_Payoh_Lor_4.jpg))
- Ondeh-ondeh: ProjectManhattan, CC BY-SA 3.0 ([source](https://commons.wikimedia.org/wiki/File:Ondeh_ondeh_kueh.jpg))
- Kueh lapis: KARL RAN, CC0 ([source](https://commons.wikimedia.org/wiki/File:Kue_Lapis_In_SINGAPORE.jpg))
- Bandung: Andrew Currie, CC BY-SA 2.0 ([source](https://commons.wikimedia.org/wiki/File:Syrup_Bandung_with_Cincau.jpg))
- Teh tarik: Jonathan Lin, CC BY-SA 2.0 ([source](https://commons.wikimedia.org/wiki/File:Teh_Tarik.jpg))
