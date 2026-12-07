# CELPIP-General: official test format and scoring mechanics

Research date: 2026-12-03. Scope: test structure, timing, scoring, rating, delivery. Strategy, resources and tech are covered in other reports.

## 0. How to read this report

### Verification tags

| Tag | Meaning |
|---|---|
| **[official ✔]** | Read directly by me from an official source that loaded normally (the official free practice test on `instructionalproducts.paragontesting.ca`, CELPIP's own slide deck hosted by CIC News, the IRCC page on canada.ca). |
| **[official, via search]** | Attributed to a `celpip.ca` page or PDF, but seen only through web-search summaries/snippets. **Not verified against the primary page.** Wording may be approximate. |
| **[third-party]** | From a prep site or other non-official source. Where the site says it is quoting celpip.ca, that is noted, but I could not check the quote. |
| **[derived]** | My own arithmetic or observation from an official source (e.g. counting words in an official sample passage). |

### Access limits that shape the confidence of this report

- `celpip.ca` (pages and PDFs) returns HTTP 403 to automated requests. I did not try to get around it.
- `web.archive.org` copies could not be fetched from this environment (the connection is dropped by the egress proxy). A snapshot of the test-format page exists (2026-08-28) but I could not read it.
- The web-search budget for this session ran out part-way through. Several planned checks were not done; they are listed in section 10.
- The strongest primary evidence in this report is the **official free CELPIP-General practice test (Starter Set)**, which I walked page by page (both Test A and Test B, 64 + 63 pages) and whose on-page timers and instructions I read from the page source. Copyright line on those pages: "Copyright 2026 - Paragon Testing Enterprises".

### Source keys

Official, read directly:

- [FOST] — official free practice tests landing page: <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST>
- [FOST-A] — Practice Test A start page: <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/StartTest/5a5782ac-e850-4e00-b6d0-2b282c811b2f>
- [FOST-B] — Practice Test B start page: <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/StartTest/9742a83b-63ab-437e-a447-02a1b09353e1>
- [PS-W] — Performance Standards for the Writing Test (explanation page): <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/189fcffb-c108-4e51-98ae-aecc7584c3ee>
- [PS-S] — Performance Standards for the Speaking Test (explanation page): <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/49f4e35e-e21b-46ed-96ad-d10a193f4ba0>
- [RAW-L] — "Raw Scores and CELPIP Levels for the Listening Test": <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/c53a723b-d863-4626-ba04-2b9ee30a0286>
- [RAW-R] — "Raw Scores and CELPIP Levels for the Reading Test": <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/ab363a2e-108f-47a9-9942-9f610b94259c>
- [LEVELS-OLD] — "CELPIP/CLB Levels" chart inside the practice test: <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/0086ca01-1145-48a0-973c-8f230249e9f2>
- [TRANS-A] — Practice Test A listening transcripts: <https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/c36ddc1f-ff75-4909-a3ee-809e8779d067>
- [WEBINAR24] — CELPIP slide deck (August 2024) hosted by CIC News: <https://www.cicnews.com/wp-content/uploads/2024/08/CELPIP-Webinar-CICNews-August-FINAL-1-2.pdf>
- [IRCC] — IRCC Express Entry language test page: <https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html>

Official, blocked (seen via search only):

- [C-FORMAT] <https://www.celpip.ca/take-celpip/test-format/> (also <https://www.celpip.ca/test-format-scoring/>)
- [C-GENERAL] <https://www.celpip.ca/celpip-general/>
- [C-OVERVIEW] <https://www.celpip.ca/take-celpip/overview/>
- [C-RESULTS] <https://www.celpip.ca/take-celpip/test-results/>
- [C-POLICIES] <https://www.celpip.ca/take-celpip/policies-forms/>
- [C-CONTACT] <https://www.celpip.ca/about-us/contact-us/>
- [C-TESTDAY] <https://www.celpip.ca/take-celpip/test-day-information/>
- [C-SCC] Score Comparison Chart: <https://www.celpip.ca/prepare-for-celpip/score-comparison-chart/>
- [C-BLOG-SCORE] "Updates to CELPIP Score Reports and Scoring Chart": <https://www.celpip.ca/blog/updates-to-celpip-score-reports-and-scoring-chart/>
- [GB-2026-07] Guidebook for Test Takers, July 2026: <https://www.celpip.ca/wp-content/uploads/2026/07/Guidebook-CELPIP-Test-Takers-July-2026.pdf>
- [GB-2026-06] Guidebook for Test Takers, June 2026: <https://www.celpip.ca/wp-content/uploads/2026/06/Guidebook-CELPIP-Test-Takers-June-2026-3.pdf>
- [GB-2025-12] Guidebook for Test Takers, December 2025: <https://www.celpip.ca/wp-content/uploads/2025/12/Guidebook-CELPIP-TestTakers-2025.pdf>
- [LP-2026] Listening Pro Study Pack 2026: <https://www.celpip.ca/wp-content/uploads/2026/03/Listening-Pro-Study-Pack-2026.pdf>
- [RP-2026] Reading Pro Study Pack 2026: <https://www.celpip.ca/wp-content/uploads/2026/03/Reading-Pro-Study-Pack-2026.pdf>
- [SP9-2026] Speaking Pro Target 9+ Study Pack 2026: <https://www.celpip.ca/wp-content/uploads/2026/02/Speaking-Pro-Target-9-Study-Pack-2026-1.pdf> (revised May 2026: <https://www.celpip.ca/wp-content/uploads/2026/05/Revised-Speaking-Pro-Target-9-Study-Pack-2026.pdf>)
- [WP9-2026] Writing Pro Target 9+ Study Pack 2026: <https://www.celpip.ca/wp-content/uploads/2026/10/Writing-Pro-Target-9-Study-Pack-2026.pdf>
- [OV-2026] CELPIP-General Overview Study Pack 2026: <https://www.celpip.ca/wp-content/uploads/2026/03/CELPIP-General-Overview-Study-Pack-2026.pdf>
- [LD-2026] CELPIP Level Descriptors, May 2026: <https://www.celpip.ca/wp-content/uploads/2026/05/CELPIP-Level-Descriptors-May2026.pdf>
- [LD-2020] CELPIP Level Descriptors, 2020: <https://www.celpip.ca/wp-content/uploads/2020/05/CELPIP-Level-Descriptors.pdf>
- [PSTD-2023] CELPIP Performance Standards PDF: <https://www.celpip.ca/wp-content/uploads/2023/05/CELPIP-Performance-Standards.pdf>
- [SG-2026] CELPIP Score Guide, January 2026: <https://www.celpip.ca/wp-content/uploads/2026/01/CELPIP-Score-Guidance-2.pdf>
- [CEFR-2025] "Mapping the CELPIP Test Scores Onto the CEFR", November 2025: <https://www.celpip.ca/wp-content/uploads/2025/11/Mapping-CELPIP-CEFR-SS-Report-Nov2025.pdf>
- [DATA-2024] 2024 CELPIP data report: <https://www.celpip.ca/wp-content/uploads/2025/07/2024-CELPIP_DataReport-1.pdf>
- [POD-11] Official CELPIP Podcast #11, interview with a rater: <https://www.celpip.ca/blog/the-official-celpip-podcast-episode-11/>
- [POD-2] Official CELPIP Podcast #2, busting myths: <https://www.celpip.ca/blog/the-official-celpip-podcast-episode-2-busting-celpip-myths/>

Third-party (loaded normally):

- [TD-FORMAT] <https://www.talkdrill.com/blog/exams/celpip/test-format-general-and-ls/>
- [TD-RESULTS] <https://www.talkdrill.com/blog/exams/celpip/results-and-re-evaluation/>
- [PC-FORMAT] <https://practicecelpip.ca/blog/celpip-test-format>
- [PC-WRITE] <https://practicecelpip.ca/blog/celpip-writing-score-chart>
- [PC-SPEAK] <https://practicecelpip.ca/blog/celpip-speaking-test-format-guide>
- [PC-RESULTS] <https://practicecelpip.ca/blog/celpip-results-timeline-and-score-report>
- [CF-FORMAT] <https://celpify.com/blog/celpip-test-format>
- [CF-SCORED] <https://celpify.com/study/general/how-is-celpip-scored>
- [CF-WRITE] <https://celpify.com/study/writing/celpip-writing-score-chart>
- [CF-LISTEN] <https://celpify.com/study/listening/celpip-listening-parts-explained>
- [PX-CHART] <https://prepex.ai/celpip/score-chart>
- [PX-SCORED] <https://prepex.ai/blog/how-is-celpip-scored>
- [PX-SPEAK] <https://prepex.ai/celpip/speaking-score-chart>
- [PX-REEVAL] <https://prepex.ai/celpip/re-evaluation>
- [PX-TESTDAY] <https://prepex.ai/celpip/test-day-checklist>
- [PX-LS] <https://prepex.ai/celpip/general-vs-general-ls>
- [BL-CHART] <https://bandladder.com/guides/celpip-score-chart>
- [CT-LEVELS] <https://www.celtestpip.com/learn/celpip-levels-explained>
- [CT-SPEAK] <https://www.celtestpip.com/learn/celpip-speaking-score-comparison>
- [CG-RUBRIC] <https://www.celpipguide.com/score-rubric>
- [AIC-HOME] <https://celpipaicoach.com/blog/can-you-take-celpip-online-from-home>
- [KOALA] <https://thekoalanews.com/celpip-test-now-accepted-for-australian-migration-visas/>
- [WIKI] <https://en.wikipedia.org/wiki/Canadian_English_Language_Proficiency_Index_Program>

---

## 1. Changes and version drift, 2024–2026 (read this first)

No source I could reach shows a redesign of the task types in 2024–2026: the six Listening parts, four Reading parts, two Writing tasks and eight Speaking tasks are the same in the 2024 slide deck, the 2026 study packs and the live official practice test. What did change is listed below.

| # | What changed | Old | Current | Status |
|---|---|---|---|---|
| 1 | **Published section times** | Listening 47–55 min, Reading 55–60, Writing 53–60, Speaking 15–20, total "about 3 hours" ([WEBINAR24] **[official ✔]**; [GB-2025-12] **[official, via search]**) | Listening 46–55, Reading 43–56, Writing 53, Speaking 15 ([C-GENERAL], [C-FORMAT], [GB-2026-07] **[official, via search]**) | The new figures appear on most celpip.ca pages and in the July 2026 Guidebook; the CELPIP-General LS page and the December 2025 Guidebook (still linked) show the old ones ([TD-FORMAT] **[third-party]**). No announcement of a content change was found. The per-part Reading timers in the official practice test (11 + 9 + 10 + 13 = 43 min) match the new lower bound exactly, so the new numbers look like a more precise statement of the same test, with the upper bound covering an unscored part **[derived]**. |
| 2 | **Bottom of the level scale** | "M" (CLB 0, 1, 2) | Levels 0, 1, 2 replace M on score reports and score charts; "NA" = component not administered ([C-BLOG-SCORE] **[official, via search]**; [CT-LEVELS], [PC-RESULTS] **[third-party]**) | One third-party guide dates this to December 2023 ([PX-CHART]). The official practice test and the official raw-score charts still print "M" ([LEVELS-OLD], [RAW-L], [RAW-R] **[official ✔]**). |
| 3 | **Average Score on the report** | none | CELPIP-General reports show an "Average Score" (not on LS reports); it "does not equate to a CLB level" and IRCC does not use it ([C-BLOG-SCORE], [C-CONTACT] **[official, via search]**; [TD-RESULTS] **[third-party]**) | Same blog post as #2. |
| 4 | **Level descriptor labels** | 12 and 11 "Advanced proficiency in workplace and community contexts", 10 "Highly effective…", 9 "Effective…" ([LEVELS-OLD], [WEBINAR24] **[official ✔]**) | 12 "Expert proficiency in high-stakes social, educational, or workplace contexts", 11 "Advanced proficiency in high-stakes…", 10 "Highly effective proficiency in some high-stakes…", 9 "Effective proficiency in some high-stakes…", with a CEFR column ([C-RESULTS], [C-OVERVIEW] **[official, via search]**) | New Level Descriptors PDF dated May 2026 ([LD-2026]); CEFR mapping study dated November 2025 ([CEFR-2025]). |
| 5 | **Writing scoring** | Human raters only | "The CELPIP Writing Test is scored by an AI-human hybrid system that combines artificial intelligence with our human rating panel." "All CELPIP writing scores are reviewed and verified by our rating team." ([C-CONTACT] FAQ **[official, via search]**; quoted identically by [PC-WRITE], [CF-SCORED], [PX-SCORED] **[third-party]**) | **Start date not found.** The results page still describes four to six human writing raters and does not mention AI. Speaking is described as human-rated only. |
| 6 | **Time to results** | "4 to 5 calendar days" ([WEBINAR24] **[official ✔]**, August 2024) | "2–4 business days after their test date" ([C-RESULTS], [GB-2026-06] **[official, via search]**); the overview page says 3–4 business days | See section 6.6. |
| 7 | **Paper score reports** | Hard copies mailed | PDF only; hard copies discontinued ([TD-RESULTS], [PC-RESULTS] **[third-party]**, no date) | Not verified officially. |
| 8 | **Unscored practice tasks** | December 2025 Guidebook lists an unscored practice task at the start of Listening, Reading and Speaking ([TD-FORMAT] **[third-party]**) | July 2026 Guidebook's component table does not show it ([TD-FORMAT]); one site says the 2026 packs dropped the Listening/Reading practice question ([CF-FORMAT]); a search summary of the 2026 Speaking pack still mentions a Practice Task (30 s prep / 60 s speak) ([SP9-2026] **[official, via search]**) | **Unresolved.** See section 2.5. |
| 9 | **Acceptance** | Canada (IRCC) | Also accepted by Australia's Department of Home Affairs for visas (reported 2026-02-20, [KOALA] **[third-party]**) | Context only; no effect on format. |

Claims I found but could **not** substantiate and consider unreliable: "Writing has become scenario-based, Speaking is AI-interactive" (a teaser on a course-seller's page, no source: <https://turkville.ca/en/news/celpip-sinavi-yeni-format-2026> **[third-party]**). The official practice test shows no such thing.

---

## 2. Test structure

### 2.1 Overview

| Component | Parts / tasks | Scored items | Time (current pages) | Time (older pages) | Sources |
|---|---|---|---|---|---|
| Listening | 6 parts | 38 questions | 46–55 min | 47–55 min | [C-GENERAL], [GB-2026-07] **[official, via search]**; 38 questions confirmed in [FOST] score page **[official ✔]** |
| Reading | 4 parts | 38 questions | 43–56 min | 55–60 min | same; 38 questions confirmed **[official ✔]** |
| Writing | 2 tasks | 2 responses | 53 min | 53–60 min | same; 53 min confirmed in the practice test Writing instructions **[official ✔]** |
| Speaking | 8 tasks | 8 responses | 15 min | 15–20 min | same; "Try to complete this practice Speaking Test in 15 minutes" **[official ✔]** |

- **Total test time.** Official wording varies: "under 3 hours" ([C-GENERAL]), "about 3 hours… done in one sitting" ([GB-2026-07]), "under 2 hours and 50 minutes" ([C-OVERVIEW]) — all **[official, via search]**. The official practice test, which has no unscored items, says "You should give yourself 2 hours and 39 minutes" ([FOST-A] **[official ✔]**). Sum of the current ranges is 157–179 min **[derived]**.
- **One sitting, no separate speaking appointment** ([WEBINAR24] **[official ✔]**). "No scheduled break" is stated only by a third party ([CF-FORMAT]); an unscheduled break does not stop the timer ([PX-TESTDAY] **[third-party]**).
- **Order:** Listening → Reading → Writing → Speaking ([FOST-A] complete-test flow **[official ✔]**).
- **No going back.** "On the official test, once you leave a page, you cannot go back to it to change your answers." "In the official test, once you have completed a section and moved to the next one, it is not possible to return to it." ([FOST] **[official ✔]**)
- **No replay.** "In the official test, audio and video tracks will only play once and users will not have access to a playbar." ([FOST] **[official ✔]**)
- **Part order may vary.** "Please note that the order of question types on the official test may differ from the order presented here." (practice test Listening instructions, [FOST-A] **[official ✔]**)

### 2.2 Listening (38 scored questions)

General rules, all **[official ✔]** from [FOST-A]/[FOST-B] unless tagged otherwise:

- Every audio and video clip plays once. Questions in Parts 1–3 are also played as audio, once each.
- In Parts 1–3 the question is heard, not printed: the practice test renders only the answer options for these items **[derived from page source]**. Four options per question; options are usually text, sometimes pictures (Test A, Part 1, Question 1 has four picture options).
- In Parts 1–3 there is one question per screen with its own 30-second timer.
- In Parts 4–6 all questions for the part appear together after the clip ends, each answered from a drop-down menu with four options, under one shared timer.
- A context screen precedes each part (e.g. "You will hear a conversation between a woman and a man. The man is a bus driver and the woman is a passenger…"). In Part 1 this screen also shows a picture.
- Note-taking on paper is expected: "Paper and pencils will be provided at the official test for note-taking."
- Accents: "Uses Canadian accents in the listening passages" ([WEBINAR24] **[official ✔]**).
- Volume control is available ([WEBINAR24] **[official ✔]**).

| Part | Exact name | Scored Qs | Input | Speakers | Question format | Answer time in the official practice test | Approx. part time (study pack) |
|---|---|---|---|---|---|---|---|
| Practice | Practice Task | 0 (unscored) | Short clip | — | 1 question | not in the free practice test | 1 question, about 1 min ([LP-2026] older editions **[official, via search]**); see 2.5 |
| 1 | Listening to Problem Solving | 8 | One conversation in **3 sections**, each "about 1 to 1.5 minutes long"; audio only | 2 (a man and a woman) | After each section, 2 or 3 questions (3+3+2 in Test A, 2+3+3 in Test B). Question heard once; 4 options (text or pictures) | 30 s per question; 10 s pause before the next section | about 8 min |
| 2 | Listening to a Daily Life Conversation | 5 | One conversation, "about 1.5 to 2 minutes long"; audio only | 2 | 5 questions, each heard once; 4 text options | 30 s per question | about 5 min |
| 3 | Listening for Information | 6 | One conversation (interview style), "about 2 to 2.5 minutes long"; audio only | 2 | 6 questions, each heard once; 4 text options | 30 s per question | about 6 min |
| 4 | Listening to a News Item | 5 | One news item, "about 1.5 minutes long"; audio only | 1 | 5 sentence-completion items shown together; drop-down, 4 options each | 205 s shared timer (3 min 25 s) | about 5 min |
| 5 | Listening to a Discussion | 8 | **Video**, "about 1.5 to 2 minutes long" ("You will watch a 2-minute video") | 3 (e.g. a woman and two men) | 8 questions shown together; drop-down, 4 options each. Questions refer to speakers by appearance ("the man in the sweater") | 240 s shared timer (4 min) | 9 min |
| 6 | Listening for Viewpoints | 6 | One report, "about 3 minutes long"; audio only | 1 narrator reporting several viewpoints | 6 sentence-completion/question items shown together; drop-down, 4 options each | 260 s shared timer (4 min 20 s) | about 8 min |

Sources for the table: names, question counts, clip lengths, question formats and timers are **[official ✔]** from the practice test pages ([FOST-A], [FOST-B]); speaker counts are **[official ✔]** from the transcripts ([TRANS-A]); "approx. part time" is **[official, via search]** from [LP-2026]. A third-party page gives "3 minutes to answer" for Part 4 ([CF-LISTEN]); the practice test timer I read is 205 seconds.

Transcript length in the two free tests, questions included, so slightly inflated: Part 1 ≈ 530–540 words, Part 2 ≈ 405–420, Part 3 ≈ 430–470, Part 4 ≈ 180–200, Part 5 ≈ 455, Part 6 ≈ 390–465 **[derived]** ([TRANS-A]).

Conflict: one search summary of the March 2026 Listening pack described Part 1 as "one audio clip (about 1.5–2 minutes)", while the January 2026 pack and the live practice test show three sections of 1–1.5 minutes. The practice test is the more credible source; the summary probably mixed up rows.

### 2.3 Reading (38 scored questions)

General rules, all **[official ✔]** from [FOST-A]/[FOST-B]:

- Each part is one screen: text on the left, questions on the right ("Reading: Text and questions on the same screen", [WEBINAR24]).
- Every question is a drop-down menu. Part 3 has five options (A–E); all other items have four.
- Each part has its own countdown timer ("Watch the timer in the top right corner"). Within a part you can change any answer until its timer ends; you cannot return to an earlier part.
- Difficulty rises from Part 1 to Part 4 ([RP-2026] **[official, via search]**).
- No on-screen highlighting or note-taking ([CF-FORMAT] citing [RP-2026] **[third-party]**).

| Part | Exact name | Scored Qs | Time (practice-test timer) | Input | Question format |
|---|---|---|---|---|---|
| Practice | Practice Task | 0 (unscored) | not in the free practice test | — | see 2.5 |
| 1 | Reading Correspondence | 11 | 660 s = **11 min** | A personal or business message (email/letter), about 345–370 words in the free tests | 6 questions on the message, then a reply to the message (about 130–135 words) with 5 blanks. All drop-down. |
| 2 | Reading to Apply a Diagram | 8 | 540 s = **9 min** | A diagram (e.g. comparison of four travel options with prices and durations, a schedule, a brochure) plus an email about it (about 175–190 words) | 5 blanks inside the email, then 3 questions. All drop-down. |
| 3 | Reading for Information | 9 | 600 s = **10 min** | A four-paragraph informational passage labelled A–D (about 390 words) | 9 statements; for each choose the paragraph A–D that contains the information, or "E. Not given in any of the above paragraphs". |
| 4 | Reading for Viewpoints | 10 | 780 s = **13 min** | An article presenting several people's opinions (about 355–360 words) | 5 questions on the article, then a reader's comment on the article (about 125–155 words) with 5 blanks. All drop-down. |

Sources: names, counts, timers and formats **[official ✔]** ([FOST-A], [FOST-B]); word counts **[derived]** from those two tests only. The same per-part times (11, 9, 10, 13 minutes) are in [RP-2026] **[official, via search]**. Older packs describe Part 4 as 5 + 5 questions; the March 2026 pack's table just says 10 — the practice test shows 5 + 5.

### 2.4 Writing and Speaking

See sections 3 and 4.

### 2.5 Unscored content

- **Unscored items in Listening and/or Reading.** "Unscored items can be found anywhere within the Listening and/or Reading Tests and will have the same format as the scored content." Test takers "will not be able to tell scored content from unscored content." "Time spent on unscored content is included in the total test time and does not take time away from scored tasks." ([GB-2026-07] **[official, via search]**)
- The practice test says the same thing in its own words: the official Listening and Reading sections "may be slightly longer as [they] might contain additional questions included for research and development purposes." ([FOST-A] **[official ✔]**)
- **How many.** Not stated as a number anywhere I could reach. The 2025 Listening pack is summarised as saying "there may be one unscored part" and that you will not be told which ([LP-2026] 2025 edition **[official, via search]**; [CF-FORMAT] **[third-party]**). The published time ranges fit that: Listening 46–55 (the longest part is 9 min), Reading 43–56 (the longest part is 13 min) **[derived]**.
- **Which section gets the extra part** on a given day: not found.
- **Writing and Speaking:** no source reports unscored scored-looking tasks. Speaking has (or had) one unscored **Practice Task** before Task 1; a search summary of the 2026 Speaking pack gives it as 30 s preparation / 60 s speaking and calls it optional ([SP9-2026] **[official, via search]**). The December 2025 Guidebook lists "one unscored Speaking practice task followed by these eight scored Speaking tasks" ([PC-SPEAK] **[third-party]**).
- **Practice tasks in Listening and Reading:** listed in older packs (1 question, about 1 minute) and in the December 2025 Guidebook; reported absent from the July 2026 Guidebook table and the 2026 packs ([TD-FORMAT], [CF-FORMAT] **[third-party]**). Status on the live test today: **not verified**.
- The free official practice test contains **no** practice tasks and **no** unscored items ([FOST-A], [FOST-B] **[official ✔]**).

---

## 3. Speaking: the eight tasks

All times below were read from the timers in the official practice test page source (identical in Test A and Test B) and match the official study packs. **[official ✔]** ([FOST-A], [FOST-B]; cross-checked with [SP9-2026] **[official, via search]**)

| Task | Exact name | Prep | Speak | Prompt | Example from the official practice test |
|---|---|---|---|---|---|
| Practice | Practice Task (unscored) | 30 s | 60 s | text | not in the free practice test; see 2.5 |
| 1 | Giving Advice | 30 s | 90 s | Text only | "A friend is looking for a summer job. Advise him about different ways he can find work for the summer." |
| 2 | Talking about a Personal Experience | 30 s | 60 s | Text only, with suggested angles | "Talk about a great time you had with a family member or friend… What happened and why was it memorable?" |
| 3 | Describing a Scene | 30 s | 60 s | **Picture** (a busy illustrated scene) | "Describe some things that are happening in the picture below as well as you can. The person with whom you are speaking cannot see the picture." |
| 4 | Making Predictions | 30 s | 60 s | **Picture** | "In this picture, what do you think will most probably happen next?" |
| 5 | Comparing and Persuading | 60 s to choose + 60 s to prepare | 60 s | **Two options with pictures and bullet facts; then a third option appears** | Stage 1: choose one of two homes (no speaking; "If you do not choose an option, the computer will choose one for you."). Stage 2: "Your family is suggesting another house. Persuade your family member that what you chose is more suitable by comparing the two." |
| 6 | Dealing with a Difficult Situation | 60 s | 60 s | Text scenario with **a choice of two people to speak to** | "Choose ONE: EITHER Talk to your cousin. Explain why she cannot move in for a year. OR Talk to your roommate. Explain why your cousin should be allowed to move in…" |
| 7 | Expressing Opinions | 30 s | 90 s | Text question | "Do you think that young adults should pay rent to their parents if they do not move out by the age of 21? Explain your reasons." |
| 8 | Describing an Unusual Situation | 30 s | 60 s | **Picture** of an odd object or scene, with a phone-call scenario | "…Phone a member of your family. Provide a full and clear description of the table and ask if you can buy the table." |

Mechanics:

- Totals: preparation 6 min, speaking 9 min, 15 min in all **[derived]**.
- The practice test introduces Task 5 as "made up of THREE parts: Choose an option; Preparation time; Speaking" **[official ✔]**.
- The screen shows a preparation countdown, then a recording countdown with a progress bar; a tone marks the start and end of recording in the practice test **[official ✔, from page source]**.
- "On the official test, if you do not finish a task in the time provided, the screen will move to the next task. You cannot go back to the previous task." **[official ✔]**
- "Some tasks are text only. Some tasks are text with an image. Each task has preparation time and speaking time. Responses are recorded and rated later." ([WEBINAR24] **[official ✔]**)
- There is no live examiner: "Speaking: No eye contact or body language worries" ([WEBINAR24] **[official ✔]**).
- Whether you can end a response early and skip ahead on the official test: **not found**.
- Whether Task 4 reuses the Task 3 picture: [PC-SPEAK] **[third-party]** says it uses the same visual situation; in the official practice test the two tasks sit on separate screens each with its own image, and I did not compare the images. **Not verified.**

---

## 4. Writing

| Task | Exact name | Time | Length | Prompt structure |
|---|---|---|---|---|
| 1 | Writing an Email | 1620 s = **27 min** | "about 150-200 words" | A short scenario ("Read the following information"), then: "Write an email to [recipient] in about 150-200 words. Your email should do the following things:" followed by **three bullet points** (e.g. state the problem, complain about the service, describe the resolution you want). |
| 2 | Responding to Survey Questions | 1560 s = **26 min** | "about 150-200 words" | A survey heading and short scenario, then: "Choose the option that you prefer. Why do you prefer your choice? Explain the reasons for your choice. Write about 150-200 words." followed by **Option A** and **Option B**, each one or two lines. |

All of the above **[official ✔]** from [FOST-A]/[FOST-B] (timers and prompt text).

- Total 53 minutes. "On the official test, if you do not finish Task 1 in 27 minutes, the screen will move to Task 2. You cannot go back to Task 1." **[official ✔]** ([FOST-A])
- Whether unused Task 1 time carries over to Task 2: the timers are separate; **no carry-over is implied**, but I found no explicit statement.
- **On-screen tools.** "Writing: Word count, spell check, and editing" ([WEBINAR24] **[official ✔]**). The practice test shows a live word counter under the text box ("N words") **[official ✔]**. The 2025 Guidebook lists "a personal timer, word counter, and spell-check" ([GB-2025-12] **[official, via search]**).
- **How spell check behaves** (underline only, or suggestions): not found in an official source.
- **Screen layout.** Scenario and instructions on the left, response box on the right ([OV-2026] 2025 edition **[official, via search]**); the practice test uses a single large text area **[official ✔]**.
- **Tone.** Task 1 is an email about an everyday matter, pitched between very formal and very casual depending on the recipient ([OV-2026] **[official, via search]**).
- **Word count and scoring.** "Is the word count within the given range?" is one of the Task Fulfillment questions raters consider ([PS-W] **[official ✔]**). No fixed penalty or cut-off for going over or under is published ([PX-CHART] family of pages **[third-party]**).
- **Weighting.** "Each task is worth 50% of your Writing score." ([PS-W] **[official ✔]**)

---

## 5. Scoring: levels, CLB, raw-score conversion

### 5.1 Level scale and equivalences

Current chart as reported from celpip.ca ([C-RESULTS], [C-OVERVIEW] **[official, via search]**; full table as transcribed by [CT-LEVELS] **[third-party]**, which says it copied celpip.ca in October 2026):

| CELPIP level | CLB | CEFR | Descriptor label |
|---|---|---|---|
| 12 | 12 | C2 | Expert proficiency in high-stakes social, educational, or workplace contexts |
| 11 | 11 | C1 | Advanced proficiency in high-stakes social, educational, or workplace contexts |
| 10 | 10 | C1 | Highly effective proficiency in some high-stakes social, educational, or workplace contexts |
| 9 | 9 | B2 | Effective proficiency in some high-stakes social, educational, or workplace contexts |
| 8 | 8 | B2 | Good proficiency in more demanding social, educational, or workplace contexts |
| 7 | 7 | B2 | Adequate proficiency in somewhat demanding social, educational, or workplace contexts |
| 6 | 6 | B1 | Developing proficiency [in] everyday social, educational, or workplace contexts |
| 5 | 5 | B1 | Acquiring proficiency in everyday social, educational, or workplace contexts |
| 4 | 4 | A2 | Adequate proficiency for daily life activities |
| 3 | 3 | A2 | Some proficiency in limited contexts of personal relevance |
| 2 | 1 or 2 | A1 | Limited ability in contexts related to immediate needs |
| 1, 0 | — | — | Insufficient information to assess |
| NA | — | — | Not administered |

Older chart, still shown inside the official practice test ([LEVELS-OLD] **[official ✔]**): 12 and 11 "Advanced proficiency in workplace and community contexts"; 10 "Highly effective proficiency in workplace and community contexts"; 9 "Effective…"; 8 "Good…"; 7 "Adequate…"; 6 "Developing…"; 5 "Acquiring…"; 4 "Adequate proficiency for daily life activities"; 3 "Some proficiency in limited contexts"; M "Minimal proficiency or insufficient information to assess" = CLB 0, 1, 2.

- **CLB.** "The CELPIP-General Test scores have been calibrated against the Canadian Language Benchmarks (CLB) levels" ([LEVELS-OLD] **[official ✔]**). Levels 3–12 equal the same-numbered CLB.
- **IRCC.** For Express Entry the IRCC table tops out at "CLB 9 and above = CELPIP 9+"; levels 4–8 map one-to-one; only CELPIP-General is accepted; results must be "less than 2 years old" ([IRCC] **[official ✔]**). So levels 10–12 earn no additional Express Entry language points beyond CLB 10 thresholds in the CRS; they matter for the user's personal target, not for IRCC.
- **Whole levels only**, no half bands; each skill is reported separately; there is no overall pass score ([WIKI], [CF-SCORED] **[third-party]**).
- **CEFR.** The Bookmark standard-setting method was used for Writing and Speaking in the November 2025 mapping study ([CEFR-2025] **[official, via search]**). The January 2026 Score Guide gives per-skill CEFR ranges that differ slightly from the single-column chart (e.g. B2 = Writing 7–9 but Speaking 7–8; C2 = Writing 12 but Speaking 11–12) ([SG-2026] **[official, via search]**).
- **Australia (context).** Reported DHA mapping: Superior English = Listening 10, Reading 10, Writing 12, Speaking 10; Proficient = L9 R8 W10 S8; Competent = 7 each ([KOALA] **[third-party]**).

### 5.2 Official raw-score → level chart (Listening and Reading)

Read directly from the official practice test. **[official ✔]** ([RAW-L], [RAW-R]). The same ranges are reported for the celpip.ca results page ([C-RESULTS] **[official, via search]**).

| CELPIP level | Listening: correct out of 38 | Reading: correct out of 38 |
|---|---|---|
| 10–12 | 35–38 | 33–38 |
| 9 | 33–35 | 31–33 |
| 8 | 30–33 | 28–31 |
| 7 | 27–31 | 24–28 |
| 6 | 22–28 | 19–25 |
| 5 | 17–23 | 15–20 |
| 4 | 11–18 | 10–16 |
| 3 | 7–12 | 8–11 |
| M | 0–7 | 0–7 |

Official note, verbatim: "This chart is provided as an approximate guide only. Since different questions may have different levels of difficulty and may therefore be equated differently, the actual raw score required for a certain level may vary slightly from one test to another. This also explains why some score ranges have a slight overlap."

Consequences for a level-12 target:

- **The official chart does not separate levels 10, 11 and 12.** No official raw-score cut for level 11 or level 12 exists in any source I reached. Any chart that splits them (for example "12 = 37–38") is a third-party estimate.
- What is certain: Listening needs at least 35/38 and Reading at least 33/38 just to enter the 10–12 band, and the band's ceiling is 38. A level 12 therefore sits somewhere in the top three or four raw points on Listening and the top five or six on Reading, shifting by test form.
- Each correct answer is one point; blanks count as wrong; there is no penalty for a wrong answer ([LP-2026] **[official, via search]**; [CF-SCORED] **[third-party]**).
- Scores are equated across test forms; raw scores are not shown on the score report ([CF-SCORED] **[third-party]**).
- Listening and Reading are computer-scored ([C-RESULTS] **[official, via search]**).

### 5.3 How Writing and Speaking are rated

**Dimensions (identical structure for both skills).** Four dimensions, with sub-factors as listed in the CELPIP Performance Standards. The sub-factor lists come from [PSTD-2023]/[C-RESULTS] **[official, via search]** and are reproduced consistently by [CG-RUBRIC], [PC-WRITE], [PX-SPEAK] **[third-party]**. The guiding questions are **[official ✔]** from [PS-W] and [PS-S]. Note the practice-test pages call the first dimension "Coherence/Meaning"; current celpip.ca material calls it "Content/Coherence".

| Dimension | Writing: sub-factors | Speaking: sub-factors |
|---|---|---|
| Content/Coherence | Number of ideas; Quality of ideas; Organization of ideas; Examples and supporting details | same four |
| Vocabulary | Word choice; Suitable use of words and phrases; Range of words and phrases; Precision and accuracy | same four |
| Readability (W) / Listenability (S) | Format and paragraphing; Connectors and transitions; Grammar and sentence structure; Spelling and punctuation | Rhythm, pronunciation, and intonation; Pauses, interjections, and self-correction; Grammar and sentence structure; Variety of sentence structure |
| Task Fulfillment | Relevance; Completeness; Tone; Word count | Relevance; Completeness; Tone; Length |

Official guiding questions raters consider, verbatim ([PS-W], [PS-S] **[official ✔]**):

*Writing*

1. Coherence/Meaning — "how smoothly and effectively the ideas flow together to form a meaningful and coherent whole." Are the ideas explained clearly? Are the ideas well organized so that the reader can easily follow what has been written? Can the test taker express precise meaning and/or explore deeper levels of meaning?
2. Vocabulary — "how well the test taker uses vocabulary, idioms and phrases to make his/her ideas understandable." Is the range of words sufficient to complete the task? How well is the test taker using words that help express precise ideas clearly? Can the test taker combine words to express precise meaning?
3. Readability — "how intelligible and fluent your writing is." How much do errors in word form, spelling and punctuation interfere with readability? Does the test taker's control of grammar and syntax interfere with or improve readability? Is there complexity and variety in the sentence structure? Does the test taker use paragraphing and formatting to improve readability? Are connectors and transitions used appropriately and effectively?
4. Task Fulfillment — "how well the content of the response addresses the task requirements." How well does the response address the task? How complete is the response? Is the tone of the response appropriate for the social context of the task? Is the word count within the given range?

*Speaking*

1. Coherence/Meaning — Are there enough ideas, and have they been explained clearly? Are the ideas well organized so that the listener can easily follow what is being said? Can the test taker express precise meaning and/or explore deeper levels of meaning?
2. Vocabulary — Is the range of words sufficient to complete the task? How well is the test taker using words that help express precise ideas clearly with minimal pausing and hesitation? Can the test taker combine words to express precise meaning?
3. Listenability — "how intelligible and fluent your speaking is." How much do problems with rhythm, pronunciation and intonation interfere with listenability? How fluent is the response (listen for hesitations, interjections, and/or self-correction)? Does the test taker's control of grammar and syntax interfere with or improve listenability? Is there complexity and variety in the sentence structure?
4. Task Fulfillment — How well does the response address the task? How complete is the response? Is the tone of the response appropriate for the social context of the task? Is the response long enough?

**Number of raters — sources disagree (see section 9).**

| Source | Speaking | Writing |
|---|---|---|
| celpip.ca results page ([C-RESULTS] **[official, via search]**; quoted by [PC-WRITE], [TD-RESULTS], [PX-SCORED]) | "Each CELPIP speaking performance is rated by three to five speaking raters" | "each CELPIP writing performance is rated by four to six writing raters" |
| Score Guide 2026 and 2024 data report ([SG-2026], [DATA-2024] **[official, via search]**) | "at least three certified raters" | "at least three certified raters" |
| Practice-test Performance Standards pages ([PS-S], [PS-W] **[official ✔]**, undated, probably older) | "One rater scores four of your responses, and a second rater scores the other four." | "Two raters rate each task" (four task scores in all) |
| Rater interview podcast ([POD-11] **[official, via search]**) | — | each of the two tasks goes to two raters; handout says the level is calculated from 4–6 raters |
| Contact-page FAQ ([C-CONTACT] **[official, via search]**) | human raters | "AI-human hybrid system"; all scores "reviewed and verified by our rating team" |

The readings are reconcilable: a performance (all eight speaking answers, or both writing tasks) is spread across several raters so that no single rater sees everything, with at least two independent ratings per writing task, and extra raters are added when ratings disagree. That reconciliation is my inference, not an official statement.

**Rating process** ([C-RESULTS] **[official, via search]**; details as relayed by [CF-WRITE], [PX-SPEAK], [PC-WRITE] **[third-party]**):

- Raters work independently and "have no knowledge of the ratings assigned by other raters". They are assigned at random and do not see the test taker's name, other component scores, or the level the test taker needs.
- "If the ratings are in disagreement, a benchmark rater is automatically assigned to assess the performance." Benchmark raters are experienced raters with a record of consistent accuracy and do not see the initial ratings.
- Each rater gives a rating in each of the four dimensions; each dimension has five performance levels ([C-SCC]/[PSTD-2023] as relayed by [PX-SCORED], [CF-WRITE] **[third-party]**).
- Rater qualifications reported from the results page: undergraduate degree; TESL Canada-recognised certification or graduate training in language education or linguistics; three or more years of experience; native English speaker or CLB 11–12; resident in Canada when rating ([CF-WRITE] **[third-party]**).
- "The raters will never look at your notepaper" ([C-POD-9 family] **[official, via search]**, CELPIP podcast on test features: <https://www.celpip.ca/blog/the-official-celpip-podcast-episode-9-test-features/>).

**From ratings to a level.**

- Practice-test wording **[official ✔]**: Writing — "The four category ratings from one rater are combined into one score for that task. Two raters rate each task, and all four task scores are combined into one overall score for your Writing skills. Each task is worth 50% of your Writing score." ([PS-W]) Speaking — "The four category ratings from one rater are combined into one score for that task… The eight task scores are combined into one overall score for your Speaking skills." ([PS-S])
- Results-page wording **[official, via search]**: the Speaking and Writing component scores "are derived from the dimensional ratings assigned by the raters" and "then transformed into a CELPIP level. The transformation rules have been established by English language experts who participated in a standard setting exercise." ([C-RESULTS])
- **Not published:** the weighting of the four dimensions, the weighting of the eight speaking tasks (the practice-test page implies equal treatment but does not say so), the rounding rule, and the exact role of the AI component in Writing.
- There is no per-task score on the report; one level per skill ([PC-WRITE] **[third-party]**).

### 5.4 Re-evaluation

From [C-RESULTS] and [C-POLICIES] **[official, via search]**, relayed consistently by [TD-RESULTS], [PX-REEVAL], [PC-RESULTS] **[third-party]**:

- Request within **six months of the test date**, for some or all components.
- **One re-evaluation per component** of a given test. Requests are "final sale, and cannot be cancelled once the request has been submitted."
- Fee is paid when applying and depends on the components chosen. **Amount not found on any official page.** Third-party figure: about CAD 55 plus tax per component (<https://celpip.examhero.ca/study-guides/celpip-re-evaluation> **[third-party]**, unverified).
- Outcome in "approximately one to two weeks"; cannot be expedited.
- Refund: "If a score level changes for a re-evaluated component, the re-evaluation fee for this component will be refunded" (results page); the policies page/FAQ limits this to increases in Speaking or Writing.
- "Requesting a re-evaluation of the Listening and Reading components is unlikely to result in a change in your scores as they are computer rated."
- Whether a score can go down: CELPIP staff said on the 2021 podcast that scores are not lowered on re-evaluation ([POD-2] as relayed by [PX-REEVAL] **[third-party]**); current policy pages reportedly do not address it.
- Whether new raters are used: not stated.

### 5.5 Time to results, report, validity

- **Online results:** "2–4 business days after their test date" ([C-RESULTS], [GB-2026-06] **[official, via search]**). The overview page says 3–4 business days. August 2024 slides said "4 to 5 calendar days" ([WEBINAR24] **[official ✔]**). Business days exclude weekends and holidays. Results cannot be expedited ([TD-RESULTS] **[third-party]**); the old paid "Express Rating" option described on Wikipedia (2016) does not appear in current sources.
- **Delivery:** email notice, then a PDF score report downloaded from the CELPIP account ([WEBINAR24] **[official ✔]**: "PDF score reports are available for download in your CELPIP Account").
- **Report contents:** one level each for Listening, Reading, Writing, Speaking, plus the Average Score ([PC-RESULTS] **[third-party]**).
- **Validity:** IRCC requires results less than two years old ([IRCC] **[official ✔]**). celpip.ca pages reportedly disagree with each other on how long CELPIP itself treats scores as valid (two years on the format page, five years on the results page) ([TD-RESULTS] **[third-party]**). Not verified.

---

## 6. Level descriptors for Writing and Speaking, levels 9–12

**Important limitation.** The authoritative text is the Level Descriptors PDF (May 2026) [LD-2026] and the interactive Score Comparison Chart [C-SCC]. I could not open either. The search tool's extraction of the PDF was column-scrambled, so nothing below should be treated as verbatim unless it is in quotation marks and attributed. **Before the app shows descriptor text to the user, someone should open [LD-2026] in a browser and copy the level 9–12 rows by hand.**

Format of the official descriptors: for each level and each of the four dimensions there are one to three "At this level, I can:" statements ([LD-2026], [SP9-2026] **[official, via search]**). Unlike the Listening/Reading raw-score chart, the descriptors **do** separate levels 10, 11 and 12 ([CT-LEVELS] **[third-party]**).

### 6.1 Writing

Short excerpts that [PC-WRITE] **[third-party]** presents as quotations from [LD-2026]:

| Level | Content/Coherence | Vocabulary | Readability | Task Fulfillment |
|---|---|---|---|---|
| 9 | "Short formal and informal texts of some complexity"; key ideas supported with "relevant facts, descriptions, details or quotations" | words and phrases that give "accurate" details, descriptions and comparisons | well-organized paragraphs; "control of a range of complex and diverse structures" | "Follows some formal and most informal conventions", for a defined audience |
| 10 | same text type as level 9, with "a range of" supporting facts, descriptions, details or quotations | words and phrases that give "precise" details, descriptions and comparisons | "Connects ideas and makes transitions within and between paragraphs" | "Follows most formal and informal conventions", for a defined audience |
| 11 | "Formal and informal texts for a range of purposes" | "Specialized, formal and common" words | "good control of a broad range of structures" | tone and style "usually" appropriate |
| 12 | "Complex formal and informal texts for a full range of purposes" | words that "express precise meaning" | "Very good control of a very broad range of structures" | tone and style appropriate; "precisely" communicates ideas |

The level 9 and 10 cells are corroborated by a second site quoting the same PDF ([CF-WRITE] **[third-party]**). The level 11 and 12 cells rest on [PC-WRITE] alone.

Sample-response commentary on the Score Comparison Chart, as summarised by search ([C-SCC], [WP9-2026] **[official, via search]**): a level 12 sample is praised for vivid, precise language and a clear, organized response; a level 10 sample for precise vocabulary and a tone that is "formal but friendly."

### 6.2 Speaking

Approximate content of [LD-2026], reconstructed by the search tool from scrambled text (**[official, via search]**, low confidence on exact wording):

| Level | Content/Coherence | Vocabulary | Listenability | Task Fulfillment |
|---|---|---|---|---|
| 10 | ideas supported with clear descriptions or reasons | a range of concrete and abstract language, with some figures of speech | good control of a broad range of complex grammatical structures; mostly fluent delivery | adjusts speaking style and tone to a broad range of audiences and situations |
| 11 | communicates for a range of purposes (one step below "full range") | broad vocabulary (one step below "very broad") | not recovered | not recovered |
| 12 | handles demanding, non-routine tasks for a full range of purposes; presents ideas with precise descriptions/details | very wide vocabulary, concrete and abstract, with a broad set of idioms and figures of speech | very good control of a very broad range of grammatical structures; consistently fluent rhythm, pronunciation and intonation | adapts language to the situation and the listeners |

A third-party paraphrase of the same PDF, which groups 10–12 together ([CT-SPEAK] **[third-party]**, explicitly "in our own words… not quoted"): Content/Coherence — handles demanding, unfamiliar situations and develops ideas fully with clear and precise detail; Vocabulary — a wide range of concrete and abstract language, with idioms and figurative expressions used naturally; Listenability — good to very good control of a broad range of complex grammar, with speech that flows naturally almost all the time; Task Fulfillment — adapts style and tone to a broad range of listeners and situations, with meaning coming across precisely.

Score Comparison Chart, level 12 Listenability, as summarised by search ([C-SCC] **[official, via search]**): near-complete control of complex grammar and very fluent delivery.

Level 9 profile from the Speaking Pro Target 9+ pack ([SP9-2026] **[official, via search]**): can handle complex details, feelings and attitudes in familiar and less familiar contexts; some control of complex grammar; adequate professional vocabulary; mistakes rarely make it hard to understand meaning.

### 6.3 Low-reliability material (do not build on it)

- A public GPT prompt reproduces what looks like a garbled copy of the **2020** writing descriptors ([LD-2020]) — e.g. level 10 Vocabulary "Choose specialized, formal, and common words to express my precise meanings" (<https://github.com/B3o/GPTS-Prompt-Collection/blob/main/21/CELPIP%20Writing%20Estimator.md> **[third-party]**). It conflicts with the 2026 excerpts above on which level gets which phrase and should not be used.
- One prep site's speaking chart ("Near-native fluency", "Native-like fluency") is its own invention, not CELPIP wording (<https://celpify.com/study/speaking/celpip-speaking-score-chart> **[third-party]**).

---

## 7. What distinguishes top-band (10–12) performance — official statements only

1. **Precision and depth are the recurring official markers.** The rater guiding questions that plainly target the top of the scale: "Can the test taker express precise meaning and/or explore deeper levels of meaning?", "Can the test taker combine words to express precise meaning?", "Is there complexity and variety in the sentence structure?" ([PS-W], [PS-S] **[official ✔]**).
2. **The level labels climb from "effective" to "expert" and from "some high-stakes" to "high-stakes" contexts.** 9 Effective / some high-stakes; 10 Highly effective / some high-stakes; 11 Advanced / high-stakes; 12 Expert / high-stakes ([C-RESULTS] **[official, via search]**).
3. **The descriptor ladder from 10 to 12 is a ladder of range and control** (wording approximate, see section 6): purposes go from defined audiences (10) → "a range of purposes" (11) → "a full range of purposes" (12); grammar control from "good control of a broad range" → "very good control of a very broad range"; vocabulary from precise details (10) → specialized, formal and common words (11) → words that express precise meaning with idiomatic/figurative range (12); tone from "follows most formal and informal conventions" (10) → "usually appropriate" (11) → appropriate, communicating "precisely" (12).
4. **What CELPIP tells level-9 candidates to improve** — the implied gap to 10+: use a wider variety of complex grammatical structures; use more context-specific vocabulary; reduce grammar, word-choice and pronunciation errors; adjust tone and style to the situation ([SP9-2026] **[official, via search]**).
5. **Fluency at the top:** level 12 Listenability is described as near-complete control of complex grammar with very fluent delivery ([C-SCC] **[official, via search]**); the Listenability standard explicitly counts "hesitations, interjections, and/or self-correction" ([PS-S] **[official ✔]**).
6. **Task Fulfillment still applies at the top:** address every part, appropriate tone for the social context, word count in range / response long enough ([PS-W], [PS-S] **[official ✔]**). Nothing official says top-band answers should exceed 200 words.
7. **Listening/Reading:** the only official statement is the raw-score chart: 35–38 (Listening) and 33–38 (Reading) map to "10–12" as a block, with form-to-form variation ([RAW-L], [RAW-R] **[official ✔]**).
8. **Not found:** any official document titled or focused on "how to reach 11–12". CELPIP's "Target 9+" materials cover roughly levels 8–12 but their samples sit "at or around a level 9" ([SP9-2026] **[official, via search]**). The Score Comparison Chart has sample responses with analysis at every level including 10, 11 and 12 ([WEBINAR24] **[official ✔]**: "2 Writing and 2 Speaking responses at every CELPIP Level, with analysis") — this is the single most useful official resource for top-band calibration and it could not be read in this session.

---

## 8. Test delivery details that affect practice realism

| Aspect | Fact | Source |
|---|---|---|
| Delivery | Fully computer-delivered, one sitting, at a test centre | [WEBINAR24] **[official ✔]** |
| At-home / online version | **None found.** Official FAQ as quoted by a third party: "The CELPIP Test is fully computer delivered. However, the test must be completed in person at one of our test centres." Search of celpip.ca surfaced no remote-proctored option. "CELPIP Online" appears only as the name of the online *study materials* portal ("Welcome to Your CELPIP Online Study Materials!"). | [AIC-HOME] **[third-party]**; [FOST] **[official ✔]** for the portal name |
| Input devices | Mouse and keyboard for Reading and Writing; headset with microphone for Listening and Speaking, supplied by the centre | [C-TESTDAY]/[C-CONTACT] **[official, via search]** |
| Keyboard | Standard English QWERTY | [CF-FORMAT] citing [C-TESTDAY] **[third-party]** |
| Notes | Pen or pencil and notepaper are supplied and handed back at the end; you may not bring your own paper or pens. "Paper and pencils will be provided at the official test for note-taking." | [C-TESTDAY] **[official, via search]**; [FOST-A] **[official ✔]** |
| Timer | On-screen countdown, top right; each part, task and preparation period has its own timer | [FOST-A] **[official ✔]** |
| Auto-advance | When a timer expires the test moves on; no return to earlier pages | [FOST-A] **[official ✔]** |
| Audio | Plays once, no playbar, cannot be paused; volume control available | [FOST] , [WEBINAR24] **[official ✔]** |
| Writing tools | Word count, spell check, basic editing | [WEBINAR24] **[official ✔]** |
| Speaking | Recorded by computer and rated later; no examiner; other candidates may be speaking or typing in the same room | [WEBINAR24] **[official ✔]**; room noise from [PX-TESTDAY] **[third-party]** |
| Minimum screen for the official practice test | 1024 × 768; desktop, laptop or tablet | [FOST-A] **[official ✔]** |
| Differences between the free practice test and the real test | The practice test lets you go back, gives a playbar, does not record speech, requires clicking NEXT instead of auto-advancing, and has no unscored items | [FOST-A] **[official ✔]** |

**CELPIP-General vs CELPIP-General LS.**

| | CELPIP-General | CELPIP-General LS |
|---|---|---|
| Components | Listening, Reading, Writing, Speaking | Listening and Speaking only |
| Length | about 3 hours | about 1 hour 10 minutes |
| Use | Permanent residence (IRCC), professional designation | Canadian citizenship |
| Format of shared components | — | Same six listening parts and eight speaking tasks |

Sources: [WEBINAR24] **[official ✔]** for uses; [C-GENERAL] and the LS page (<https://www.celpip.ca/celpip-general-ls/>) **[official, via search]**; [PX-LS], [TD-FORMAT] **[third-party]**. The official LS practice test exists alongside the General one ([FOST] **[official ✔]**). For Express Entry "you must take the CELPIP-General test" ([IRCC] **[official ✔]**).

### Simulation parameters taken from the official practice test (all **[official ✔]**, [FOST-A]/[FOST-B])

```
LISTENING
  P1  3 sections x (audio ~60-90 s) ; questions 3+3+2 or 2+3+3 ; question audio once ; 30 s/question ; 10 s gap between sections
  P2  audio ~90-120 s ; 5 questions, audio once each ; 30 s/question
  P3  audio ~120-150 s ; 6 questions, audio once each ; 30 s/question
  P4  audio ~90 s ; 5 dropdown items on one screen ; 205 s total
  P5  video ~90-120 s, 3 speakers ; 8 dropdown items on one screen ; 240 s total
  P6  audio ~180 s ; 6 dropdown items on one screen ; 260 s total
READING (one screen per part, all dropdown)
  P1  660 s ; 6 questions + 5 blanks in a reply
  P2  540 s ; 5 blanks in an email about a diagram + 3 questions
  P3  600 s ; 9 statements -> paragraph A-D or E (not given)
  P4  780 s ; 5 questions + 5 blanks in a reader comment
WRITING
  T1  1620 s ; email, 3 bullet points, ~150-200 words ; live word count
  T2  1560 s ; survey, Option A / Option B, ~150-200 words ; live word count
SPEAKING (prep s / speak s)
  T1 30/90  T2 30/60  T3 30/60 (picture)  T4 30/60 (picture)
  T5 60 choose + 60 prep / 60 (two options, then a third)   T6 60/60 (choose one of two listeners)
  T7 30/90  T8 30/60 (picture)
  [Practice task 30/60, unscored - reported, not in the free test]
UNSCORED
  Real test may add one unscored, indistinguishable part to Listening and/or Reading (up to ~9 min / ~13 min)
```

---

## 9. Conflicts between sources

| # | Topic | Version A | Version B | More credible |
|---|---|---|---|---|
| 1 | Section times | L 46–55, R 43–56, W 53, S 15 (current celpip.ca pages, July 2026 Guidebook) | L 47–55, R 55–60, W 53–60, S 15–20 (Dec 2025 Guidebook, LS page, 2024 slides, older packs, most prep sites) | A. It is newer, and the practice-test timers (Reading 43 min, Writing 53, Speaking 15) match it exactly. |
| 2 | Total time | "under 3 hours" / "about 3 hours" | "under 2 hours 50 minutes"; practice test "2 hours and 39 minutes" | All compatible: 2 h 39 without unscored content, up to about 3 h with it. Plan for 3 hours. |
| 3 | Number of raters | Results page: 3–5 speaking, 4–6 writing | Score Guide/data report: "at least three" for both; practice-test pages: two raters per writing task, two raters for speaking | Results page for the current process; the practice-test wording is older. All agree on independent multiple ratings. |
| 4 | Who scores Writing | Results page: human raters only | Contact FAQ: "AI-human hybrid system", verified by the rating team | The FAQ is probably newer. Treat Writing as hybrid-scored; start date unknown. |
| 5 | Lowest band label | "M" (practice test, raw-score charts, many prep sites) | 0, 1, 2 and NA (score reports and current chart) | B for score reports; M survives only on older charts. |
| 6 | Level labels | "…in workplace and community contexts"; 11 and 12 both "Advanced" | "…high-stakes social, educational, or workplace contexts"; 12 "Expert" | B (current); A is still displayed in the practice test. |
| 7 | Raw score chart for 10–12 | Official: 10–12 as one block (35–38 / 33–38) | Various prep sites split 10, 11, 12 or give 36–38 for the block | Official. Splits are estimates. |
| 8 | Time to results | 2–4 business days | 3–4 business days; 4–5 calendar days (2024); 8 business days (Wikipedia, 2015–16) | 2–4 business days (results page, 2026 Guidebook). |
| 9 | Score validity per CELPIP | two years (format page) | five years (results page) | Unresolved; IRCC's "less than 2 years old" governs for immigration. |
| 10 | Re-evaluation refund | refunded if the level "changes" | refunded only if Speaking/Writing increases | Unresolved; confirm at checkout. |
| 11 | Re-evaluation scope | all four components may be requested (official, with a warning for L/R) | only Writing and Speaking accepted (some prep sites) | Official: all four, but L/R "unlikely to result in a change". |
| 12 | Listening Part 1 audio | three sections of 1–1.5 min | "one audio clip 1.5–2 min" (one search summary of the March 2026 pack) | Three sections — verified in the live official practice test. |
| 13 | Unscored practice tasks | present at the start of Listening, Reading, Speaking (Dec 2025 Guidebook; older packs) | absent from the July 2026 Guidebook table and reportedly from 2026 L/R packs | Unresolved. Build them as optional. |
| 14 | First rubric dimension name | "Coherence/Meaning" (practice-test pages) | "Content/Coherence" (current pages and PDFs) | "Content/Coherence" is current. |
| 15 | CEFR for level 9 | B2 (results-page chart) | Score Guide table places Speaking 9 in C1 | Skill-dependent; use the Score Guide per skill, the chart as a summary. |
| 16 | Listening structure | six parts | "eight parts, only seven given" (Wikipedia, citing a 2015 page) | Six parts. Wikipedia's format section is a decade out of date. |
| 17 | Listening Part 4 answer time | 205 s (practice-test timer) | "3 minutes" (prep site) | 205 s as observed; the real test may differ by form. |
| 18 | 2026 "new format" | no change to task types | "Writing scenario-based, Speaking AI-interactive" (one course-seller teaser) | No change; the claim is unsupported. |

---

## 10. Facts not verified against an official source

1. Everything tagged **[official, via search]** — in particular the current section times, the exact results-page wording on raters, the AI-human hybrid sentence, the 2–4 business-day turnaround, the re-evaluation rules, and the unscored-content wording from the July 2026 Guidebook. They are consistent across independent third-party quotations, which raises confidence, but I did not see the pages.
2. **Verbatim level 9–12 descriptors** for Writing and Speaking ([LD-2026], [C-SCC]). Section 6 is partial and approximate; Speaking level 11 Listenability and Task Fulfillment were not recovered at all.
3. **Raw-score cut-offs for levels 11 and 12** in Listening and Reading — not published.
4. **How many unscored items/parts**, and in which section they appear on a given test.
5. **Whether the unscored practice tasks still exist** in the 2026 live test (Listening, Reading, Speaking).
6. **When AI-assisted Writing scoring began** and what the AI does. A 2025 arXiv paper on LLM autoscoring reliability in a large-scale writing assessment surfaced in search (<https://arxiv.org/pdf/2507.19980>) and may relate to CELPIP; I did not read it.
7. **Re-evaluation fee** amount, and whether a re-evaluated score can go down.
8. **Spell-check behaviour** in the Writing interface, and whether copy/cut/paste are available.
9. **Whether a Speaking response can be ended early**, and whether unused Writing Task 1 time is lost (implied by separate timers, not stated).
10. **Per-dimension and per-task weighting** in Writing and Speaking beyond "each [writing] task is worth 50%".
11. **Five performance levels per dimension** and the rater qualification list — relayed by third parties from celpip.ca.
12. **Hard-copy score reports discontinued**, and CELPIP's own validity period (two vs five years).
13. **Rater count for the practice task / handling of off-topic or blank responses** — not found.
14. **Test-centre conditions** (shared room, partitions, keyboard layout) — third-party only.
15. **No at-home CELPIP** — supported by a third-party quotation of the official FAQ and by the absence of any such option in search results, but not read on celpip.ca.

Suggested follow-up when a human can open celpip.ca in a browser: copy [LD-2026] levels 9–12, the results page rating section, the July 2026 Guidebook component table and unscored-content paragraph, and the contact-page FAQ entry on Writing scoring.
