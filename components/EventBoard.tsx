"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import {
  CakeSlice,
  Check,
  CupSoda,
  Drumstick,
  Pencil,
  Plus,
  Salad,
  ShoppingBasket,
  Soup,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { removeDish, saveDish } from "@/app/actions";
import {
  CATEGORIES,
  CATEGORY_IDS,
  INSPIRATION,
  TAGS,
  categoryLabel,
  coveredCount,
  tagLabel,
  givenName,
  withArticle,
  type Category,
  type Slots,
} from "@/lib/menu";
import { DEMO_PHOTOS } from "@/lib/photos";
import { useFormAction } from "./useFormAction";

export type BoardDish = {
  id: number;
  name: string;
  category: Category;
  tags: string[];
  notes: string;
  photo: string;
  user_id: number;
  user_name: string;
  canEdit: boolean;
};

type SheetState = { key: number; dish?: BoardDish; category: Category } | null;

/** Where keyboard focus goes once the dish sheet has closed: the saved dish line, or a course heading. */
type Landing = { dishId?: number; category: Category };

const COURSE_ICON: Record<Category, LucideIcon> = {
  appetizer: Drumstick,
  main: Soup,
  side: Salad,
  dessert: CakeSlice,
  drink: CupSoda,
  supplies: ShoppingBasket,
};

const listJoin = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** "Feeds 10" / "feeds 8" anywhere in the notes counts toward the servings tally. */
const servingsOf = (notes: string) => Number(/feeds\s+(?:about\s+)?(\d{1,3})/i.exec(notes)?.[1] ?? 0);

export default function EventBoard({
  slug,
  slots,
  dishes,
  meId,
  guests,
}: {
  slug: string;
  slots: Slots;
  dishes: BoardDish[];
  meId: number;
  guests: ReactNode;
}) {
  const [course, setCourse] = useState<Category | "all">("all");
  const [diet, setDiet] = useState<string[]>([]);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [slip, setSlip] = useState<{ text: string; key: number } | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const [photo, setPhoto] = useState<BoardDish | null>(null);
  const opened = useRef(0);
  const landing = useRef<Landing | null>(null);

  const courses = CATEGORIES.filter((c) => (slots[c.id] ?? 0) > 0 || dishes.some((d) => d.category === c.id));
  const countIn = (id: Category) => dishes.filter((d) => d.category === id).length;
  const firstOpen = courses.find((c) => countIn(c.id) < (slots[c.id] ?? 0))?.id ?? courses[0]?.id ?? "main";

  // menu progress: a slot counts as covered once someone brings a dish of that course
  const slotted = CATEGORIES.filter((c) => (slots[c.id] ?? 0) > 0);
  const target = slotted.reduce((n, c) => n + (slots[c.id] ?? 0), 0);
  const covered = coveredCount(slots, Object.fromEntries(CATEGORY_IDS.map((id) => [id, countIn(id)])));
  const needs = slotted.map((c) => ({ id: c.id, n: (slots[c.id] ?? 0) - countIn(c.id) })).filter((x) => x.n > 0);
  const dietCounts = TAGS.map((t) => ({ ...t, n: dishes.filter((d) => d.tags.includes(t.id)).length })).filter(
    (t) => t.n > 0
  );
  const servings = dishes.reduce((n, d) => n + servingsOf(d.notes), 0);
  const mine = dishes.filter((d) => d.user_id === meId);

  const open = (category: Category, dish?: BoardDish) => {
    opened.current += 1;
    setSheet({ key: opened.current, category, dish });
  };
  const toggleDiet = (id: string) => setDiet((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  // The "Bring a dish" button in the page header lives outside this component.
  useEffect(() => {
    const onBring = () => {
      opened.current += 1;
      setSheet({ key: opened.current, category: firstOpen });
    };
    window.addEventListener("potluck:bring", onBring);
    return () => window.removeEventListener("potluck:bring", onBring);
  }, [firstOpen]);

  // The sheet unmounts before the refreshed list arrives, so keep the landing until the saved dish is in the list.
  // Fall back to the always-rendered menu when the course section is gone (e.g. filtered or emptied).
  useEffect(() => {
    const target = landing.current;
    if (!target || sheet) return;
    if (target.dishId && !dishes.some((d) => d.id === target.dishId)) return;
    landing.current = null;
    const line = target.dishId ? document.querySelector<HTMLElement>(`[data-dish-id="${target.dishId}"]`) : null;
    (line ?? document.getElementById(`h-${target.category}`) ?? document.getElementById("menu"))?.focus();
  }, [sheet, dishes]);

  useEffect(() => {
    if (!slip) return;
    const t = setTimeout(() => setSlip(null), 4200);
    return () => clearTimeout(t);
  }, [slip]);

  const matches = (d: BoardDish) => diet.every((t) => d.tags.includes(t));
  const filtering = diet.length > 0;
  const shown = courses.filter((c) => course === "all" || course === c.id);
  const anyMatch = shown.some((c) => dishes.some((d) => d.category === c.id && matches(d)));

  return (
    <>
      <section className="needed" aria-label="Menu progress">
        <div className="wrap wide">
          <div className="capacity">
            <span className="ticks" aria-hidden>
              {Array.from({ length: target }, (_, i) => (
                <i key={i} className={i < covered ? "on" : ""} />
              ))}
            </span>
            <span className="num">
              {covered} of {target} dishes claimed
              {servings > 0 && <span className="feeds"> · feeds about {servings}</span>}
            </span>
          </div>

          <div className={`what${needs.length ? "" : " done"}`}>
            {needs.length ? (
              <>
                <span>Still needed:</span>
                {needs.map((x) => (
                  <button key={x.id} type="button" className="need-chip" onClick={() => open(x.id)}>
                    <Plus size={14} aria-hidden />
                    {x.n} {categoryLabel(x.id, x.n).toLowerCase()}
                  </button>
                ))}
              </>
            ) : (
              "Every course is covered. Extras welcome."
            )}
          </div>

          <p className="mine">
            {mine.length ? (
              <>
                You&apos;re bringing <b>{listJoin(mine.map((d) => d.name))}</b>.
              </>
            ) : (
              <>
                You haven&apos;t picked a dish yet.{" "}
                <button type="button" className="link-btn" onClick={() => open(firstOpen)}>
                  Bring {withArticle(categoryLabel(firstOpen).toLowerCase())}
                </button>
              </>
            )}
          </p>

          {dietCounts.length > 0 && (
            <div className="diet-line" role="group" aria-label="Show only dishes that are">
              <span className="sc">Show only</span>
              {dietCounts.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="diet-chip"
                  aria-pressed={diet.includes(t.id)}
                  onClick={() => toggleDiet(t.id)}
                >
                  <Check size={13} className="tick" aria-hidden />
                  <span className="num">{t.n}</span> {t.label.toLowerCase()}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="wrap wide ev-body">
        <div>
          <div className="filters">
            <div className="tabs" role="group" aria-label="Show course">
              <button className="tab" aria-pressed={course === "all"} onClick={() => setCourse("all")}>
                Whole menu
              </button>
              {courses.map((c) => (
                <button
                  key={c.id}
                  className="tab"
                  aria-pressed={course === c.id}
                  onClick={() => setCourse(course === c.id ? "all" : c.id)}
                >
                  {c.plural}
                </button>
              ))}
            </div>
            {filtering && (
              <div className="filtering" role="status">
                <span>
                  Only <b>{diet.map((t) => tagLabel(t).toLowerCase()).join(" + ")}</b>
                </span>
                <button className="link-btn" onClick={() => setDiet([])}>
                  Show everything
                </button>
              </div>
            )}
          </div>

          <div className="menu" id="menu" tabIndex={-1}>
            {filtering && !anyMatch && (
              <div className="no-match course">
                <h2>Nothing {diet.map(tagLabel).join(" and ").toLowerCase()} yet</h2>
                <p>No dish on the menu is tagged that way so far. You could be the one to bring it.</p>
              </div>
            )}

            {shown.map((c) => {
              const all = dishes.filter((d) => d.category === c.id);
              const list = all.filter(matches);
              const goal = slots[c.id] ?? 0;
              const openCount = Math.max(0, goal - all.length);
              if (filtering && list.length === 0) return null;
              const state = goal === 0 ? "" : openCount > 0 ? "need" : "full";
              return (
                <section key={c.id} id={`course-${c.id}`} className="course" aria-labelledby={`h-${c.id}`}>
                  <div className="course-head">
                    <h2 id={`h-${c.id}`} tabIndex={-1}>
                      {c.plural}
                    </h2>
                    {goal > 0 && (
                      <span className={`tally ${state}`}>
                        <span className="ticks small" aria-hidden>
                          {Array.from({ length: goal }, (_, i) => (
                            <i key={i} className={i < all.length ? "on" : ""} />
                          ))}
                        </span>
                        <span className="sc num">{openCount > 0 ? `Need ${openCount}` : "Full"}</span>
                      </span>
                    )}
                  </div>

                  {list.map((d) => (
                    <DishLine
                      key={d.id}
                      dish={d}
                      mine={d.user_id === meId}
                      fresh={d.id === fresh}
                      onEdit={() => open(d.category, d)}
                      onPhoto={() => setPhoto(d)}
                    />
                  ))}

                  {!filtering &&
                    Array.from({ length: openCount }, (_, i) => (
                      <button key={`open-${i}`} className="open-line" onClick={() => open(c.id)}>
                        <span className="tile open-tile" aria-hidden>
                          <Plus size={22} />
                        </span>
                        <span className="name">Open {c.label.toLowerCase()}</span>
                        <span className="leader" aria-hidden />
                        <span className="claim">Claim</span>
                      </button>
                    ))}
                  {!filtering && openCount === 0 && (
                    <button className="extra" onClick={() => open(c.id)}>
                      <Plus size={15} aria-hidden /> Bring {withArticle(`extra ${c.label.toLowerCase()}`)}
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        {guests}
      </div>

      <div className="dock">
        <button className="btn block" onClick={() => open(firstOpen)}>
          <Plus size={18} aria-hidden /> Bring a dish
        </button>
      </div>

      {sheet && (
        <DishSheet
          key={sheet.key}
          slug={slug}
          dish={sheet.dish}
          initialCategory={sheet.category}
          onClose={() => setSheet(null)}
          onSaved={(text, to, isNew) => {
            landing.current = to;
            setSheet(null);
            setSlip({ text, key: Date.now() });
            if (isNew && to.dishId) {
              setFresh(to.dishId);
              setCourse("all");
              setDiet([]);
            }
          }}
        />
      )}

      {photo && <PhotoView dish={photo} onClose={() => setPhoto(null)} />}

      {slip && (
        <div className="slip" role="status" key={slip.key}>
          <Check size={18} aria-hidden /> {slip.text}
        </div>
      )}
    </>
  );
}

function DishLine({
  dish,
  mine,
  fresh,
  onEdit,
  onPhoto,
}: {
  dish: BoardDish;
  mine: boolean;
  fresh: boolean;
  onEdit: () => void;
  onPhoto: () => void;
}) {
  const Icon = COURSE_ICON[dish.category] ?? Soup;
  return (
    <article
      data-dish-id={dish.id}
      tabIndex={-1}
      className={`dish${fresh ? " fresh" : ""}${dish.canEdit ? " editable" : ""}`}
      aria-label={`${dish.name}, brought by ${dish.user_name}`}
    >
      {dish.photo ? (
        <button type="button" className="tile photo" onClick={onPhoto} aria-label={`See a photo of ${dish.name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dish.photo} alt="" loading="lazy" referrerPolicy="no-referrer" />
        </button>
      ) : (
        <span className="tile" aria-hidden>
          <Icon size={24} strokeWidth={1.6} />
        </span>
      )}
      <div className="line">
        <h3 className="name">{dish.name}</h3>
        <span className="leader" aria-hidden />
        <span className="by">{mine ? <span className="you">You</span> : givenName(dish.user_name)}</span>
      </div>
      {(dish.tags.length > 0 || dish.notes) && (
        <div className="details">
          {dish.tags.map((t) => (
            <span key={t} className={`diet${t === "spicy" ? " spicy" : ""}`}>
              {tagLabel(t)}
            </span>
          ))}
          {dish.notes && <span className="notes">{dish.notes}</span>}
        </div>
      )}
      {dish.canEdit ? (
        <button className="icon-btn edit" onClick={onEdit} title="Edit" aria-label={`Edit ${dish.name}`}>
          <Pencil size={16} />
        </button>
      ) : null}
    </article>
  );
}

function PhotoView({ dish, onClose }: { dish: BoardDish; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="photo-dialog"
      onClose={onClose}
      onClick={() => ref.current?.close()}
      aria-label={`${dish.name}, brought by ${dish.user_name}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dish.photo} alt={dish.name} referrerPolicy="no-referrer" />
      <p>
        <b>{dish.name}</b> · brought by {dish.user_name}
      </p>
      <button type="button" className="icon-btn close" aria-label="Close" onClick={() => ref.current?.close()}>
        <X size={22} />
      </button>
    </dialog>
  );
}

function DishSheet({
  slug,
  dish,
  initialCategory,
  onClose,
  onSaved,
}: {
  slug: string;
  dish?: BoardDish;
  initialCategory: Category;
  onClose: () => void;
  onSaved: (message: string, to: Landing, isNew: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<Category>(dish?.category ?? initialCategory);
  const [photo, setPhoto] = useState(dish?.photo ?? "");
  const [state, onSubmit, pending] = useFormAction(saveDish);
  const [removing, startRemove] = useTransition();

  useEffect(() => {
    ref.current?.showModal();
    nameRef.current?.focus();
  }, []);

  useEffect(() => {
    if (state.ok && state.message) {
      ref.current?.close();
      onSaved(state.message, { dishId: state.id, category }, !dish);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.nonce]);

  const ideas = INSPIRATION[category];

  return (
    <dialog
      ref={ref}
      className="sheet-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="sheet-title"
    >
      <div className="sheet-head">
        <h2 id="sheet-title">
          {dish ? "Edit your dish" : `Bring ${withArticle(categoryLabel(category).toLowerCase())}`}
        </h2>
        <button
          type="button"
          className="icon-btn"
          style={{ color: "inherit" }}
          onClick={() => ref.current?.close()}
          aria-label="Close"
        >
          <X size={22} />
        </button>
      </div>
      <form onSubmit={onSubmit} className="sheet-body" id="dish-form">
        <input type="hidden" name="slug" value={slug} />
        {dish && <input type="hidden" name="id" value={dish.id} />}

        <div className="field">
          <label className="label" htmlFor="dish-name">
            What are you bringing?
          </label>
          <input
            id="dish-name"
            ref={nameRef}
            className="input"
            name="name"
            required
            maxLength={80}
            defaultValue={dish?.name}
            placeholder={ideas[0]}
            autoComplete="off"
          />
          {!dish && (
            <div className="ideas">
              <span>Need an idea?</span>
              {ideas.map((idea) => (
                <button
                  type="button"
                  key={idea}
                  onClick={() => {
                    if (nameRef.current) {
                      nameRef.current.value = idea;
                      nameRef.current.focus();
                    }
                    if (DEMO_PHOTOS[idea]) setPhoto(DEMO_PHOTOS[idea]);
                  }}
                >
                  {idea}
                </button>
              ))}
            </div>
          )}
        </div>

        <fieldset className="field">
          <legend className="legend" style={{ marginBottom: 8 }}>
            Course
          </legend>
          <div className="toggles">
            {CATEGORIES.map((c) => (
              <label key={c.id} className="toggle">
                <input
                  type="radio"
                  name="category"
                  value={c.id}
                  checked={category === c.id}
                  onChange={() => setCategory(c.id)}
                />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend className="legend" style={{ marginBottom: 8 }}>
            Dietary notes <span className="hint">· tick everything that applies</span>
          </legend>
          <div className="toggles">
            {TAGS.map((t) => (
              <label key={t.id} className="toggle sage">
                <input type="checkbox" name="tags" value={t.id} defaultChecked={dish?.tags.includes(t.id)} />
                <Check size={14} className="tick" aria-hidden />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span className="label">Serving size or notes</span>
          <input
            className="input"
            name="notes"
            maxLength={200}
            defaultValue={dish?.notes}
            placeholder="Feeds 8, bringing a serving spoon"
          />
        </label>

        <div className="field">
          <label className="label" htmlFor="dish-photo">
            Photo link <span className="hint">· optional</span>
          </label>
          <div className="photo-field">
            {/^https:\/\//.test(photo) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="thumb" src={photo} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="thumb empty-thumb" aria-hidden />
            )}
            <input
              id="dish-photo"
              className="input"
              name="photo"
              type="url"
              inputMode="url"
              maxLength={500}
              value={photo}
              onChange={(e) => setPhoto(e.target.value)}
              placeholder="https://… a picture of your dish"
            />
          </div>
        </div>

        {state.error && (
          <p className="error" role="alert">
            {state.error}
          </p>
        )}
      </form>

      <div className="sheet-actions">
        {dish && (
          <button
            type="button"
            className="btn line danger-line"
            aria-label={`Remove ${dish.name}`}
            disabled={removing}
            onClick={() => {
              if (!confirm(`Take ${dish.name} off the menu? Its line opens up again.`)) return;
              const fd = new FormData();
              fd.set("id", String(dish.id));
              fd.set("slug", slug);
              startRemove(async () => {
                await removeDish(fd);
                ref.current?.close();
                onSaved(`${dish.name} is off the menu.`, { category: dish.category }, false);
              });
            }}
          >
            <Trash2 size={16} aria-hidden /> <span className="wide-label">{removing ? "Removing…" : "Remove"}</span>
          </button>
        )}
        <button type="button" className="btn line" onClick={() => ref.current?.close()}>
          Cancel
        </button>
        <button className="btn ox" form="dish-form" disabled={pending}>
          {pending ? "Saving…" : dish ? "Save changes" : "Put it on the menu"}
        </button>
      </div>
    </dialog>
  );
}
