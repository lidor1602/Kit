<!-- Hallmark audit of pairs/design-landing, Sonnet, 64s, $0.41. Copied from hallmark-audit-hallmark.json (finalMessage). -->

# Hallmark audit: `index.html` (Loaf Club)

**Don't launch this yet: nobody can subscribe, the page breaks on phones, and its social proof looks made up.** I changed no project files.

## The read

- **For:** people within three miles of Gloucester Road who want to subscribe to bread delivery.
- **Keep:** the real detail (3am start, Shipton Mill flour, 14-year-old starter, bread before 8am), the honest gluten-free answer and the visible prices.
- **Reads as generated:** purple-to-pink gradients, emoji icons, "Revolutionize Your Bread Experience", a logo wall and rows of three cards. There is not one picture of bread.
- **Broken:** the plan buttons, the sign-up form and the phone layout.

## Fix first

These come from reading the page; the linter misses most of them.

| Problem | Where |
|---|---|
| All three "Choose" buttons are `href="#"`, so they only jump to the top | `index.html:79,85,90` |
| The waitlist form posts to `#`, so emails go nowhere | `index.html:106` |
| About, Contact, Terms and Privacy are empty links, on a page that asks for email | `index.html:113` |
| At 320–414px the page is 720px wide, because the three-column grids never stack | `styles.css:51,60` |
| On phones the nav links disappear with nothing in their place | `styles.css:114` |
| Delivery is Tuesday to Saturday, but the page sells Sunday pastry and "Sourdough Sundays" | `index.html:50` against `24,84,89,105` |

## Floor (must fix)

- **Invented proof (46a):** Acme, Globex, Initech, Umbrella and Hooli are fictional companies (`index.html:36`). The 10,000+ fans, 10x, 99.9%, 50K+ and three testimonials look invented too (`31, 40–42, 67–69`). Remove whatever you can't back up; fake reviews are also unlawful in the UK.
- **Gradients (2a):** `styles.css:9,15,76,90,102`.
- **Emoji as icons (30a):** `index.html:11,18,24,31,49–51,65,67–69,104`, plus the ticks and flame at `78–89`.
- **Stock copy (19):** "Revolutionize", "seamless", "all in one place", "game-changing", "Made with 💜" (`index.html:25,26,47,67,114`).
- **Contrast (40):** logos, "trusted by" line, form field edge, "Get Started" and "Most Popular". By my reading of the colours, the price periods and footer address (`styles.css:93,109`) and the closing band text (`102–104`) fail too.
- **Keyboard focus (26a):** no `:focus-visible` style anywhere. The email field also has no label (`index.html:107`).
- **Labels (54, 67):** the badge above the headline (`index.html:24`) and the tracked capitals (`35`).
- **Code and density:** colours and fonts bypass tokens (48), pure white (7a), `overflow-x: hidden` (34), button labels wrap on phones (49a), and one screen holds 127 words (58).

## Reflex (generated-looking defaults)

- **Template shape (6b, 8, 9):** a centred hero, then evenly spaced, centred blocks.
- **Cards and chrome (3, 42):** icon-over-heading tiles and the default nav.
- **Decoration (29, 38iii, 74):** blurred orbs, glows, gradient words in headings and stock Tailwind colours.
- **Type (1):** `styles.css:4` names Inter but never loads it, so visitors get whatever their system has.
- **Spacing and states (24b, 26b, 44c, 59, 77):** off-scale padding, no pressed or disabled states, a short hero and thin sections.
- **Ending (85):** the page closes on a waitlist for something else instead of on choosing a plan.

**Finish:** straight quotes, unbalanced headings, no tabular figures, five font weights and no meta description.

**Linter false alarms:** "How It Works" is a real heading, not a label (54). The FAQ boxes are not cramped (72). The dark button does inherit white text (41).

## Check these facts with the bakery

- "Organic Ingredients", when the text under it never says the flour is organic.
- "Nothing else" in the ingredients, when there are seeded and rye loaves.
- £12 a **month** for a weekly loaf is about £2.77 delivered, and £49 for six a week is about £1.88.
- "Start Free Trial" and "first week free": what is the offer?
- "Watch Demo" has no demo, and "your account" has no sign-in.
- "Six breads" are promised, but the "Breads" link shows no list.

## What depth to choose

- **Polish** clears the broken layout and nearly all the Floor findings, but keeps the template.
- **Full redesign** is what I recommend: there is no brand look here worth keeping, and the real bakery details could lead the page.

Either way, a redesign keeps existing claims unless you say otherwise, so **tell me to remove the invented ones**. I also need real checkout and form addresses, and photos of your bread if you have them.

The linter's raw count was 121 FAIL, 19 REFLEX and 18 WARN, mostly repeats; the full list is in `.hallmark/before.txt`, with screenshots in `.hallmark/before/`. The first line of `styles.css` says the page is deliberately generic; I audited it as if it were going live.
