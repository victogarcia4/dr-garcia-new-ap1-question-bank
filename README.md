# BIOL 2401 | Applied Question Bank

An English-language, case-based practice bank for Human Anatomy & Physiology I. Created for Dr. Victor Garcia M, LSC-North Harris Faculty. Pure HTML, CSS, and JavaScript. No sign-in, back end, analytics, or student data.

## Run or publish

This repository contains the tested **single-file edition** (`index.html`), with all HTML, CSS, JavaScript, assets and 1,807 questions embedded. It is the same standalone file delivered to the instructor.

- **Preview:** Download and open `index.html` in your browser. The linked course slides require internet.
- **Netlify:** Import this repo, leave build command blank, and publish the repository root (`.`). This is set in `netlify.toml`.
- **Modular source:** The separately delivered Netlify Source ZIP is the editable edition, with chapter JSON, separate CSS/JS, course coverage, and tests. If deploying that edition, import the ZIP's source into a repository and publish its `site` directory instead.

## Use

| Mode | Behavior |
| --- | --- |
| Study | One item at a time. Previous/Next are available. Check Answer immediately shows the key, written rationale, and specific source slide. The 60-second timer warns without skipping; time spent off an item in the session does not use that item's remaining time. |
| Exam | One item at a time, forward only. Submitting advances; expiry advances automatically with the selected answer or records a blank. The final score includes blanks; review shows only incorrect and unanswered items, each with its rationale. |
| Exam Builder | Filter by chapter, Bloom level, and, for a single chapter, learning objective. Set quantity and shuffle. Preview or replace one item at a time without changing its chapter and Bloom level. Export Brightspace Question Library CSV or an instructor audit CSV with key, rationale, and source. |

Extended timings are available for practice accommodations. This browser-only app is **not a secure testing system**: the client downloads the original practice bank and its keys. Do not reuse its public questions unchanged on a high-stakes exam. Exams exported to Brightspace contain question items, not LMS time limits, navigation rules, accommodations, or result-release settings. Configure those in D2L and test a small import before assigning. The CSV uses the instructor’s five-column MC block format and the documented D2L `Feedback` field. [D2L import documentation](https://community.d2l.com/brightspace/kb/articles/5039-import-questions-into-the-question-library).

## Instructional design and maintenance

- Assessed knowledge comes from the [published BIOL 2401 course app](https://dr-garcia-anatomy-and-physiology-1.netlify.app/). The clinical and everyday vignettes are original practice scenarios, not copied graded or official NCLEX items. They are not treatment guidance.
- In the modular edition, each `site/data/chXX.json` row has an ID, chapter, SLO, precise slide ID, Bloom level, one short stem, four options, a zero-based correct option, and a written explanation. On launch, the linked question bank rotates fixed answer positions; a learner can also shuffle choices per session.
- `Create` is explicitly labeled **design selection**. Choosing a proposed model, plan, or demonstration does not demonstrate the ability to create original work. To measure true creation, use a constructed response or performance task.
- The modular edition's `coverage.json` records item counts, Bloom and SLO coverage, and SHA-256 hashes of the course slide and objective modules used. Exact source mappings and item format were checked automatically; faculty review remains appropriate before using any item for grades. Source slide modules are not redistributed in the public site.
- In the modular edition, to revalidate against live slides and rebuild the optional standalone HTML, use Node.js with curl installed, then run `node refresh-course-snapshot.mjs && node build.mjs --standalone`. Review changed course titles, slide IDs, and teaching content before accepting updates. These scripts do not modify the course app.
- Lone Star colors and supplied North Harris logo follow the [LSC Brand & Logo Styleguide](https://www.lonestar.edu/college-departments/marketing-communications/brand-and-logo-styleguide.htm). The supplied portrait and logo appear in the footer only.
