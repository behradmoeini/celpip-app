# 04 — CELPIP-General: Listening, Reading and Vocabulary (target: level 12)

Research date: 2026-12-03. Audience: app builders serving a repeat test-taker aiming at 12 in Listening and Reading.

## 0. How to read this report

### Evidence labels

| Label | Meaning |
|---|---|
| **[official-direct]** | Read first-hand from an official Paragon/Prometric page that serves normally: the free online sample tests and the *CELPIP Focus – Listening and Speaking* companion site on `instructionalproducts.paragontesting.ca`, plus official CELPIP webinar slides hosted on cicnews.com. Structure, timers, question text, transcripts, answer keys and media durations were inspected directly. |
| **[official-snippet]** | An official celpip.ca page or PDF whose content reached me only through web-search summaries. celpip.ca refuses automated access (HTTP 403) and I did not work around it; web.archive.org was unreachable from this environment. Treat wording as approximate until someone opens the PDF by hand. |
| **[third-party]** | Prep companies, settlement agencies, forums. Quality varies a lot (see §12 for errors found). |
| **[analysis]** | My own inference from the official samples. Not a published fact. |
| **not found** | Looked for, could not establish. |

### What could not be verified

- celpip.ca pages and PDFs (Listening/Reading Pro Study Packs 2026, Overview Study Pack 2026, Guidebooks, Score Guidance, 2024 Data Report): **not read first-hand**.
- Reddit: not reachable by the search tool. CanadaVisa forum: behind a bot wall. First-hand reports of 12 scorers are therefore thin (§11).
- The shared web-search budget ran out before I could search for third-party charts that split levels 10/11/12, and for more score reports.
- The official sample tests carry a 2026 copyright footer but their content is older (one email is dated 2015; the Focus book is ©2018). They are stated by Paragon to be "identical in format to the official test", but the live test may have drifted in small ways.

### Official sample material inspected (all [official-direct])

| Item | URL |
|---|---|
| Free CELPIP-General Practice Tests A and B (Listening + Reading walked page by page) | https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST |
| Test A listening transcripts | https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/c36ddc1f-ff75-4909-a3ee-809e8779d067 |
| Test B listening transcripts | https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/05e25620-b4f8-4581-8465-6f07bf350bf1 |
| Listening raw-score chart | https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/0bd7b82e-d6f3-41a6-8884-fc0f39fd6c34 |
| Reading raw-score chart | https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST/View/ffa8311d-fee2-48aa-912e-79551eec1f67 |
| LS sample tests (same listening content as General A/B) and "Test Components, Timing, and Scoring" | https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST2 and .../FOST2/View/ab0da6c5-3148-48f5-850a-b0ff45686580 |
| *CELPIP Focus – Listening and Speaking* companion site (transcripts for one extra practice set per part, plus teaching clips) | https://instructionalproducts.paragontesting.ca/InstructionalProductResources/CelpipFocusListeningAndSpeaking |
| Focus "Test Practice" question PDFs, Parts 1–6 | .../InstructionalProductResources/Content/AdditionalWebsiteContent/Unit2/Part1/TestPracticeListeningPart1.pdf (and Part2, Part3; Unit3 Part 4; Unit4 Part 5; Unit5 Part 6) |
| CELPIP webinar slides, Feb 2024 | https://www.cicnews.com/wp-content/uploads/2024/02/CELPIP-Webinar-CICNews-February-2024-Final-1.pdf |

So the evidence base for format is **3 official item sets per listening part** (Tests A, B, Focus) and **2 official sets per reading part** (Tests A, B).

---

## LISTENING

## 1. Format, part by part

### 1.1 Whole test

| Fact | Value | Source |
|---|---|---|
| Scored questions | 38 (8 + 5 + 6 + 5 + 8 + 6) | [official-direct] sample tests; [official-snippet] Listening Pro Study Pack 2026 |
| Total time | "46–55 minutes" on the current celpip.ca CELPIP-General page and mid-2026 Guidebook; "47–55" in the Feb 2024 official webinar slides, the 2020 teacher guidebook and (per snippet) the March 2026 Listening Pro pack | [official-snippet] / [official-direct] slides. **Conflict inside official material: 46 vs 47.** |
| Why a range | The free sample (scored parts only) runs 38 minutes; the official test is listed at 47. Paragon's note: "There are 6 Listening parts on the test. One of these will appear twice on the official test." So the unscored content is **a whole extra part of one of the six types**. | [official-direct] LS "Test Components" page |
| Unscored items | Present; same format as scored; cannot be identified; time for them is added, not taken from scored tasks. The 2026 pack says "there may be one unscored part". | [official-snippet] celpip.ca CELPIP-General page, Guidebook 2025, Listening Pro 2026 |
| Practice Task | Unscored, 1 question, about 1 minute, before Part 1. Not included in the free sample test. What it contains: **not found** officially (E2 Language describes "a single short audio with one question"). One search summary could not confirm it is still in the 2026 overview. | [official-snippet] Listening Pro packs, Guidebook 2025; [third-party] E2 |
| Plays | Every clip, and every spoken question, plays **once**. No playbar on the real test. | [official-direct] |
| Speakers | "All speakers use English as a native language and have Canadian accents." | [official-snippet] Listening Pro 2026; [official-direct] slides: "Uses Canadian accents in the listening passages." |
| Notes | Pen and paper provided; notes are not scored. | [official-direct] sample test start page |
| Wrong answers | No penalty; blanks score zero. | [official-snippet]; [official-direct] slides |
| Going back | "On the official test, once you leave a page, you cannot go back to it to change your answers." | [official-direct] |

**Critical point that most third-party guides get wrong:** in every listening part the questions appear (or are spoken) **after** the audio. You cannot preview questions before listening. [official-direct: sample-test page flow and on-screen instructions, e.g. "You will hear a news item once… Then 5 questions will appear."]

### 1.2 Per-part table

Audio lengths in the "Stated" column are Paragon's on-screen wording. "Measured" is my `ffprobe` measurement of the official sample media files (Test A / Test B). Word counts are from the official transcripts (Test A / Test B / Focus set where available), ±5%.

| Part | Qs | Audio structure | Stated length | Measured length | Script words | Speakers | How the question arrives | Answer format | Answer time | Return to earlier Qs? |
|---|---|---|---|---|---|---|---|---|---|---|
| Practice task | 1 (unscored) | not found | ~1 min total | n/a | n/a | not found | not found | not found | not found | not found |
| 1 Listening to Problem Solving | 8 | One conversation in **3 sections**. After section 1: 2–3 questions; section 2: 3 questions; section 3: 2–3 questions (A: 3/3/2, B: 2/3/3). 10-second "Preparation Time" screen before sections 2 and 3. A context sentence and a photo are shown first. | each section "about 1 to 1.5 minutes" | 40/53/44 s (A); 64/45/38 s (B) | 419 (125/158/136); 424 (171/141/112) | 2 (man + woman) | **Heard**, once (~5 s clip). Question text is not shown; only the options are on screen. | 4 options, single choice. One item per set has **4 photo options with no text** (A: Q1; B: Q2). The rest are short text options. | **30 s per question**, one question per screen | No |
| 2 Listening to a Daily Life Conversation | 5 | One conversation, then 5 questions | "about 1.5 to 2 minutes" | 2:07 (A); 1:44 (B) | 331; 360 | 2 | Heard, once, one at a time | 4 text options | 30 s per question | No |
| 3 Listening for Information | 6 | One conversation in which one speaker supplies information to the other (interview with a researcher; customer and sales clerk) | "about 2 to 2.5 minutes" | 2:30 (A); 2:05 (B) | 346; 381 | 2 | Heard, once, one at a time | 4 text options | 30 s per question | No |
| 4 Listening to a News Item | 5 | One news report | "about 1.5 minutes" | 1:06 (A); 1:09 (B) | 171; 187; Focus 183–230 | 1 newsreader (reports others' words) | **Read.** All 5 appear on one screen after the audio. | Sentence completion: each stem ends in a drop-down with 4 options | One shared timer: **205 s (3:25)** for all 5 in the sample | Yes, within the screen until time is up or NEXT |
| 5 Listening to a Discussion | 8 | One **video** | "about 1.5 to 2 minutes" ("a 2-minute video") | 2:02 (A); 1:55 (B) | 417; 433; Focus ~450 | **3** (A: 2 men + 1 woman; B: 1 woman + 2 men; Focus: 2 men + 1 woman) | Read. All 8 on one screen after the video. | Full questions, each with a drop-down of 4 options | One shared timer: **240 s (4:00)** for all 8 in the sample | Yes, within the screen |
| 6 Listening for Viewpoints | 6 | One report or presentation | "about 3 minutes" | 2:59 (A); 3:05 (B) | 506; 445; Focus 429 | 1 presenter reporting 2–4 named people's views | Read. All 6 on one screen after the audio. | Sentence completion with drop-downs (some full questions in the Focus set) | One shared timer: **260 s (4:20)** for all 6 in the sample | Yes, within the screen |

Timer values were read from the sample-test page code (`paragon.pt.timer.start(30|205|240|260)`), identical in Tests A and B. [official-direct]

**Official per-part durations** in the Listening Pro Study Pack 2026 [official-snippet]: Part 1 ≈ 8 min, Part 2 ≈ 5, Part 3 ≈ 6, Part 4 ≈ 5, Part 5 ≈ 9, Part 6 ≈ 8. My reconstruction from the sample (audio + answer timers) gives roughly 7, 5, 6, 4.5, 6 and 7.5 minutes. Parts 1–4 and 6 agree; **Part 5 does not** (≈6 min in the sample vs "about 9" in the pack). Unresolved: either the live Part 5 answer window is longer than 4:00, or the pack figure includes screens I did not count, or the search summary is imprecise. Make timers configurable in the app.

**Delivery speed** [analysis, from transcript words ÷ measured duration; durations may include a short lead-in so true rates are slightly higher]:

| Part | Words per minute (A / B) |
|---|---|
| 1 | ~180–185 / ~160–185 |
| 2 | ~155 / ~210 |
| 3 | ~140 / ~185 |
| 4 | ~155 / ~160 |
| 5 | ~205 / ~225 |
| 6 | ~170 / ~145 |

Part 5 is the fastest speech in the test, with three people and overlapping turn-taking. Part 6 is the longest stretch of dense, formal prose.

### 1.3 What is on screen in Part 5 [official-direct]

- The instruction sentence introduces the setting and sometimes the names ("One woman, Anna, and two men, Paul and George, are on break at work").
- Questions identify speakers **by appearance or position**, sometimes with a name attached: "the man in the sweater", "the man wearing short sleeves", "Paul, the man on the right", "the woman in the video", and once "the woman they talked about" (a person who is only mentioned).
- Official guidance [official-snippet]: clothing and objects are not tested for their own sake; facial expression and body language are there to help you infer feelings.

---

## 2. Question types and how the traps are built

### 2.1 Official taxonomy

CELPIP itself names three question types, used for both Listening and Reading [official-snippet, Listening Pro and Reading Pro packs]:

1. **General meaning**: draws on a large stretch or the whole clip.
2. **Specific information**: one detail, usually stated once.
3. **Inference**: not stated outright; flagged by "probably", "most likely"; attitudes come through tone (and body language in Part 5).

The packs also say: never expect an answer choice to repeat the audio word for word.

### 2.2 Finer taxonomy observed in the official sets [official-direct + analysis]

Stems below are paraphrased patterns, not copies.

| Type | Typical stem | Where it appeared |
|---|---|---|
| Gist / topic | "What is the main topic being discussed?"; "The news item is about …" | P2 Q1, P4 Q1, P5 Q1, P6 Q1 |
| Speech function | "In the discussion, what were the speakers mainly doing?" (considering options / disputing / estimating / encouraging) | P5 |
| Rhetorical structure | "The news item ends with …" (analysis / criticism / questions / instructions) | P4 |
| Stated detail | who, what, where, how long, which object | every part, densest in P1–P3 |
| Reason / cause | "Why can't she …?"; "Why does he tell her he is glad?" | P1, P2, P3 |
| Purpose of an utterance | "Why does the man ask whether she drives or takes the bus?"; "Why does the woman mention a stepladder?" | P2, P3 |
| Attitude / feeling, one-word options | options such as *relief, anxiety, confusion, disinterest*; *admiration, envy, gratitude, scorn* | P1, P2, P5 |
| Manner of response | "What best describes the driver's response?" (makes a guess / refuses / shows the way) | P1 |
| Prediction / next step | "What will she probably do next?"; "What will likely happen next?" | P1 last item of a section, P3 last item |
| "Which statement is true / most likely true?" | four unrelated statements about the whole section | P1, P2 |
| Implication | "What does this part of the conversation imply?"; "What can we tell from this conversation?" | P1 |
| Role / relationship | "What is the woman's occupation?"; "likely relationship of the man to the woman" | P2, P3 |
| Attribution | "What does [named speaker] believe?" | P5, P6 |
| Agreement / disagreement | "What do they all agree on?"; "What do X and Y disagree on?"; "What do both X and Y believe about …?" | P5 |
| Outcome / unresolved | "What does X agree to do?"; "What issue remains unresolved?" | P5 last item |
| Deduction from scattered facts | "Who must be the best speaker of French?"; "What is definitely true of the club's allophones?" | P5 |
| Counterfactual | "What would Paul have done if he had known sooner?" | P5 |
| Extrapolation | "Which saying would X probably agree with?"; "Which policy would X probably support?"; "Who would most likely agree with X?" | P5, P6 |
| Negative completion | "With the prototype, she won't be able to …" | P4 |

### 2.3 Distractor design by part [analysis of official answer keys]

**Part 1 (problem solving)**
- *Everything is mentioned.* In the photo item all four pictures show things that occur in the dialogue (for the park set: petting zoo, restaurant, playground, fountain). The key is the one that matches the question's exact target ("eventually hoping to find"), not the first or most recent thing mentioned.
- *Rejected or superseded option.* A route, vehicle or plan that was proposed and then ruled out reappears as an option (green tour bus vs the small red shuttle; walking vs shuttle).
- *Wrong actor.* True action, wrong person ("She was looking for her smartphone" when he used his).
- *State across sections.* The answer to a section-3 item depends on a fact from section 1 or 2 (lateness, earlier bad directions).
- *Yes/no plus qualifier.* "Yes, and on time" vs "Yes, but a bit late" vs two "No, …" options.
- *Near-synonym adjectives.* "boring" vs "difficult"; "exciting" vs "enjoyable".

**Part 2 (daily life)**
- *Partly true reason.* All four reasons are in the dialogue; only one answers this "why" (she is short of sleep because of a deadline, not because the baby is awake, although the baby is discussed).
- *Suggestion declined vs accepted.* Several suggestions are made; items ask which was made, or which was actually done.
- *Unstated-but-entailed fact.* "Which statement is most likely true?" (he mentions parents and siblings overseas and friends, never a spouse → "not married").
- *Function of a question.* A casual-sounding question turns out to set up advice.

**Part 3 (information)**
- *Attribute swap between items being compared.* Which pillow is "most popular", which is "for pain relief", which "loses its shape": each property belongs to exactly one product and the options cross them over.
- *Speaker's opinion vs facts given.* "Which option best describes the man's opinion?"
- *Over-reading the expert.* Options state a stronger causal claim than the expert made (she explicitly denies "perfectionism causes depression").
- *Role inference.* Occupation is inferred from "our study", "our participants", never stated.

**Part 4 (news)**
- *Topic vs. named entity.* Gist options include a salient person or place from the report ("an Australian doctor") instead of the event.
- *Time frame.* Done vs planned vs expected ("have not yet received" vs "are doing well").
- *Degree.* What she can see (shapes, movement) vs cannot (details).
- *Implied stance of an official.* "His comments suggest he is …" with two cognitive options (aware / confused) and two emotional ones (ashamed / angry).
- *Second mention is the key.* Fine detail from the last third of a 65-second clip.

**Part 5 (discussion, video)**
- *Right idea, wrong speaker.* The standard trap. Each proposal belongs to one person; options attribute it to another.
- *Proposed vs adopted.* Three or four proposals are floated; one is adopted at the very end by the person who initially raised a different idea.
- *Partial agreement.* "Do not get me wrong, I am upset too, but …" The speaker shares the feeling and rejects the conclusion.
- *Mentioned-only people.* Names of absent people are used as distractors and once as a speaker-like option.
- *Proverbs and sayings as options* (four idiomatic sayings; you must know all four to answer).
- *Arithmetic or logic from scattered facts* (group counts, who is called a model speaker).
- *Emotion words at C1–C2* (scorn, envy).

**Part 6 (viewpoints)**
- *Right idea, wrong person* across 2–4 named people with job titles.
- *Presenter's framing vs a source's view.* Some sentences are the presenter's own commentary.
- *Topic-adjacent option.* An option reuses the report's vocabulary (jobs, Shakespeare, essays) but states something nobody said.
- *Scope words.* "province" vs "country"; "some prisoners" vs "prisoners"; "proposed law" vs "law".
- *Concession structure.* A source accepts one premise and rejects the conclusion ("would reduce quantity but raise quality").
- *Extrapolation to a new case.* "Who would most likely agree with her?" lists groups never mentioned in the report.

Third-party trap names that match these observations [third-party: PrepEx, CELPIP Simulator, celprep.io]: corrected information, rejected suggestions, time-shifted information, hedged agreement ("I suppose that could work" is not a yes), speaker mix-ups.

---

## 3. Raw scores for 10, 11 and 12, and where the last marks go

### 3.1 Official chart [official-direct]

"Raw Scores and CELPIP Levels for the Listening Test" (Paragon sample-test site):

| Correct out of 38 | CELPIP level |
|---|---|
| 35–38 | 10–12 |
| 33–35 | 9 |
| 30–33 | 8 |
| 27–31 | 7 |
| 22–28 | 6 |
| 17–23 | 5 |
| 11–18 | 4 |
| 7–12 | 3 |
| 0–7 | M |

Paragon's caveat: approximate guide only; items are equated, so the raw score for a level "may vary slightly from one test to another", which is why ranges overlap.

### 3.2 Split between 10, 11 and 12

**Not found.** No official source splits the 35–38 band, and every third-party chart I could open (CELTESTPIP, Celpify, PrepEx, practicecelpip.ca, celpipguide.ca) keeps 10–12 as one row. An earlier search summary mentioned one unnamed guide putting 12 at "36 to 38"; I could not open or verify it.

[analysis] The band has only four raw values (35, 36, 37, 38) for three levels, and 35 also belongs to level 9. A workable planning assumption:

| Level | Likely raw score | Wrong answers |
|---|---|---|
| 12 | 37–38 | 0–1 |
| 11 | 36–37 | 1–2 |
| 10 | 35–36 | 2–3 |

This is inference, not a published cut. On an easy form 12 may need 38/38. **Design target for the app: 38/38 as the norm, with one error as the outer limit.**

### 3.3 How rare is a 12? [official-snippet, via third-party pages quoting the CELPIP 2024 Data Report]

| | Listening | Reading |
|---|---|---|
| Mean level, CELPIP-General 2024 | 8.22 (SD 2.29) | 7.21 (SD 2.39) |
| Share at level 12 | 6.5% | 2.5% |
| Share at level 11 | 9.3% | 8.3–8.5% |
| Share at level 10 | 18.0–18.5% | 7.8–8.1% |

The 12 figures are quoted consistently (Global Scholarships, PrepEx). The 10 and 11 figures differ slightly between pages, and PrepEx labels its table "2025 data report". Verify against the PDF: https://www.celpip.ca/wp-content/uploads/2025/07/2024-CELPIP_DataReport.pdf

### 3.4 Where strong candidates drop their last 2–4 marks

**No measured data found.** The following is [analysis] from the official item sets, plus the few consistent third-party observations.

1. **Parts 1–3: memory, not comprehension.** The question is spoken once after the clip, the stem is never displayed, and each item has 30 seconds. Forum posters call the section "basically a memory test" [third-party, CanadaVisa via search summary]. Losses come from "which statement is true" items (four unrelated claims to check against memory), from details in section 1 that are asked about only after section 1 ends, and from missing the 5-second spoken question itself.
2. **Part 5: attribution at speed.** About 420–450 words in two minutes from three people, followed by 8 questions in 4 minutes that refer to speakers by clothing or seat. Half the items in the official sets are inference (attitude, deduction, counterfactual, extrapolation).
3. **Part 6: three or four named positions in three minutes**, then extrapolation items ("which policy would he support").
4. **Part 4: the short clip punishes a single lapse.** Sixty-five seconds, five items, two of them about implied stance or text structure.
5. **Idiom and register gaps** in options (proverbs; *scorn*, *stepping stone*).
6. **Changing a correct answer late** [third-party: celprep.io].

---

## 4. Strategies used at the 11–12 level

Sources: official packs and slides where marked; otherwise [analysis] built on the verified format, with third-party agreement noted.

### 4.1 Principles that follow from the real format

- You never see questions before the audio, so "predict from the questions" does not apply. What you can predict from is the **context sentence** (and photo in Part 1): who is speaking, where, about what.
- In Parts 1–3 your notes are your only record. In Parts 4–6 you also have the options on screen, all at once, and you can answer in any order.
- Official: questions roughly follow the order of the audio; organise notes in order [official-snippet].
- Official: if you lose the thread, keep taking notes on what is being said now; dwelling on the gap costs more [official-snippet, CELPIP tips page].
- Official strategy list [official-direct, slides]: focus on what you understand, take useful notes, listen for main points and key details, listen for intonation and pauses, look for paraphrased ideas in the options, eliminate, answer everything.

### 4.2 Note-taking system (one layout per part)

Official advice [official-snippet]: set up the page before the clip starts; point form; abbreviations; a personal symbol system built before test day; in Part 5 "set up your notes for 3 speakers before the audio starts" and label each by on-screen position; in Part 6 note the issue, who is mentioned, their opinions and why, and use last names because the full name is given only once.

Recommended layouts [analysis]:

| Part | Layout | What must be on the page |
|---|---|---|
| 1 | Two columns (M / W), a horizontal line after each section | Goal or problem; every place/object named, in order; each suggestion with ✓ or ✗; numbers, colours, times; who did what; mood at the end of each section |
| 2 | Two columns (M / W) | Relationship; the problem; each suggestion and the reply (✓/✗ + reason); family or schedule facts; closing action |
| 3 | Left: questions asked by the non-expert. Right: the expert's answers. A small grid if products are compared (item × property) | Role of the expert; each property attached to the right item; corrections ("not X, but Y"); final recommendation; what happens next |
| 4 | 5W strip across the top, then a timeline | Who (name + role), what happened, where, when, cause; quoted reactions with speaker; what is done vs planned; how the item ends (advice, warning, question) |
| 5 | Three columns labelled by seat **and** a visual tag (L-sweater / M-woman / R-short sleeves), names added when heard | Per speaker: stance, reason, proposal. Arrows for agree (→✓) and disagree (→✗) between columns. Circle the adopted decision. Mark anything left open with "?" |
| 6 | One row per named person: surname, role, stance (+ / − / mixed), 1–2 reasons. Top line: the issue. Bottom line: what happens next | Presenter's own framing separately from sources; concessions ("yes X, but Y"); scope words (province, some, proposed) |

Symbols worth standardising: ✓ ✗ → ↑ ↓ = ≠ ? ! b/c w/ w/o, initials for people, "→✗" for a rejected proposal.

### 4.3 Part 5 specifically

- In the first five seconds, write the three seat tags. The questions will use appearance, not only names.
- Capture **who proposes, who objects, what is finally agreed, what stays open**. Those four slots answered 5 of 8 items in each official set.
- Watch faces when a speaker reacts without words; one item per set is an attitude item with single-word options.
- When the questions appear, do the attribution items first while the voices are still in memory, then the inference items.
- Budget: 8 items in 4:00 (sample timer) is 30 seconds each. Do a first pass at 20 seconds each and keep about a minute for the two hardest.

### 4.4 Part 6 specifically

- Expect 2–4 named people, each introduced as name + role, then referred to by surname.
- Listen for reporting verbs that mark stance: *argues, claims, warns, notes, admits, is adamant, begs to differ, questions*. Neutral verbs (*says, states*) introduce facts.
- Note the first and last sentences: the first frames the issue (gist item), the last states what happens next (final item in both official tests).
- For extrapolation items, reduce each person to a one-line principle ("Levin: no price regulation") and test the options against it.

### 4.5 Stamina and recovery

- Train at **55 minutes continuous**, not 38: add a duplicate part to every full mock, placed at random, so the candidate cannot tell which block is unscored. [analysis from the official "one part appears twice" note]
- Listening is first in the test, followed directly by Reading (43–56 minutes). Full mocks should run both back to back.
- Third-party claim that concentration drops after about 30 minutes [CELPIP Simulator] is plausible but unsourced.
- After a missed item in Parts 1–3: pick the best remaining option before the 30 seconds end (no penalty), then look at the next screen. The next question arrives within seconds and is heard once.
- After a missed stretch in Parts 4–6: keep writing; use the on-screen options afterwards to reconstruct, since four options often reveal the structure of what was said.
- Do not change an answer in the last seconds without a concrete reason from your notes.

### 4.6 Practice method that fits the 12 target [analysis + third-party agreement]

- One play only, real timers, no pausing, then check; replay only during review.
- Error log per miss: part, question type (§2.2), trap type (§2.3), the exact line in the transcript, why the wrong option looked right. Official packs recommend classifying question types after checking answers.
- Transcript work: underline about ten key phrases and write synonyms for them [official-snippet, podcast #21]; this is paraphrase training.
- Practise above test speed (1.1–1.25×) for Parts 5 and 6.

---

## READING

## 5. Format, part by part

### 5.1 Whole test

| Fact | Value | Source |
|---|---|---|
| Scored questions | 38 (11 + 8 + 9 + 10) | [official-direct] |
| Per-part time | 11, 9, 10 and 13 minutes (sample timers 660, 540, 600, 780 s) | [official-direct]; matches Reading Pro Study Pack 2026 [official-snippet] |
| Total time | Scored parts sum to **43 minutes**. Current celpip.ca figure: "43–56 minutes". Older official figure: "55–60 minutes" (Feb 2024 slides, 2020 guidebook, and per snippet still in the 2026 Reading Pro pack). | [official-direct] / [official-snippet]. **Conflict inside official material.** |
| Why a range | 43 + one extra unscored part (9–13 minutes) = 52–56. | [analysis], consistent with the official unscored-item statements |
| Practice Task | Listed as unscored in the 2025 Guidebook. Not in the free sample. Content: not found. | [official-snippet] |
| Layout | Passage on the left, questions on the right, same screen. Each part is one screen with one timer. | [official-direct] |
| Movement | Free within a part until its timer ends or you press NEXT. No return to an earlier part. Unused time does not carry over. | [official-direct]; [third-party] CELTESTPIP for carry-over |
| Difficulty | Rises from Part 1 to Part 4: "Part 4 … will contain more complex vocabulary, sentence structure and ideas." | [official-snippet] podcast #23 |
| Scoring | Computer-scored, no penalty for wrong answers. | [official-snippet] |

### 5.2 Per-part table

Word counts measured from the two official sample tests (A / B).

| Part | Qs | Time | Text type | Words | Question format |
|---|---|---|---|---|---|
| Practice | 1? (unscored) | not found | not found | not found | not found |
| 1 Reading Correspondence | 11 | 11 min | A personal or semi-formal message (email/letter), 4–5 paragraphs | Message 365 / 337. Reply with blanks 101 / 96. | **Q1–6:** sentence stems completed from a drop-down of 4, about the message. **Q7–11:** a reply to the message with 5 blanks, each a drop-down of 4 (reply cloze). |
| 2 Reading to Apply a Diagram | 8 | 9 min | A diagram (comparison table, flyer, schedule) plus an email written about it | Diagram ≈ 100–150 words in 4 cells plus header/footer; email 157 / 141 | **Q1–5:** blanks inside the email (cloze, drop-down of 4), each requiring the diagram. **Q6–8:** stems about the writer, purpose, tone or situation. |
| 3 Reading for Information | 9 | 10 min | One expository passage in four labelled paragraphs A–D | 384 / 383 (paragraphs 73–116 words) | 9 statements. For each choose the paragraph that contains the information, **A, B, C, D, or E = "not given in any of the above paragraphs"**. |
| 4 Reading for Viewpoints | 10 | 13 min | A web article presenting an issue with 2–3 quoted, named people, then a reader's comment | Article 353 / 348 in 4–5 paragraphs. Comment 92 / 122. | **Q1–5:** stems about the article (drop-down of 4). **Q6–10:** blanks in the reader comment (cloze, drop-down of 4). |

### 5.3 Trap patterns by part [analysis of the official answer keys]

**Part 1**
- *Place and time bookkeeping.* Several cities or days are mentioned; the item asks where someone is *now* or which day the event happened, which must be computed (weekend + "first day at work" → Monday).
- *Feeling with the wrong object.* "sad about moving" vs "nervous about the language": right person, right emotional register, wrong cause.
- *"Most important detail"* item: three true details and one that the whole message exists to report.
- *Relationship inference* (old friends / neighbours / cousins / co-workers) from indirect clues.
- *Reply cloze:* each blank needs (a) a fact from message 1 and (b) fit with the reply sentence. Typical wrong options are facts from message 1 that do not fit this sentence, or that contradict a later sentence in the reply. One blank per set tests an inference the replier would make (a sofa is useless now because he is moving abroad).

**Part 2**
- *Cross-cell synonymy.* "Both allow for substantial descriptive content" must be matched to "plenty of room for text" in one cell and "substantial space for descriptions" in another.
- *Footer conditions.* Small print ("no email orders", "shipping outside the US is also available", sale applies to featured templates) answers one or two blanks.
- *Elimination by constraint.* The writer rejects an option for a reason that is only visible in the diagram (minimum order quantity; price; distance).
- *Q6–8 inference:* who the writer probably is, the tone pair ("interested and helpful" vs "confused and annoyed"), how the diagram reached them.
- *Wrong referent in the email.* The blank is about the train, and the options include true statements about the bus or plane.

**Part 3**
- Statements are paraphrased one level up in abstraction: "in jeopardy" for *endangered*; "connected to folklore" for *a legend explains*; "documenting behaviour patterns" for *observed and recorded through satellite tracking*; "used as a form of pest and illness control" for *introduced … for eating mosquito larvae*.
- **E occurs.** In the two official sets E was correct for 1 of 9 and 3 of 9 statements. Paragraph letters are not evenly distributed (A was the key three times in one set).
- Three kinds of E statement appeared:
  1. *Contradiction:* the passage says the opposite ("a sound understanding of mating behaviour" where the text says support for the theory is scarce).
  2. *Plausible extension:* topic is present, the claim is not ("eyes have inspired new vision technology" where the text only describes the eyes).
  3. *Blend:* two things from different places fused into a new claim ("Canadian dragonflies have unique hunting techniques"; British Columbia is mentioned in A, hunting in C), or a cause swapped ("maturation depends on nutrient intake" where the text says "depending on the species").
- Topic overlap between paragraphs: two paragraphs both mention the tusk, or both mention hunting; only one carries the stated information.

**Part 4**
- *Right idea, wrong person* among 3–4 named people (advocate, opponent, expert, the writer).
- *Author's stance.* "The author's tone indicates support for …" is answered from evaluative adverbs and adjectives in the narration ("Unfortunately", "Understandably", "It turns out … a common misconception").
- *Paragraph function.* "Paragraph one provides a …".
- *Extrapolation.* "X's views would likely be supported by …" lists groups not in the text.
- *Consequence chain.* "Y thinks implementing X's ideas would lead to …".
- *Negative stem.* "The intervention was not …".
- *Comment cloze.* The commenter takes a position relative to the people in the article, often mixed: agrees with A on one point, doubts A's remedy, ends up illustrating B's prediction. Blanks test (a) what a named person actually said, (b) the commenter's stance, (c) logical connectors ("Thus, I could become an example of" vs "Moreover, I am also doubtful of"), (d) a vivid restatement of an idea ("bouncing around on yoga balls").

Third-party trap names that fit [third-party, CELTESTPIP]: true but not in the text; real words, wrong line; one paragraph as the whole text; right idea, wrong person; too strong or too soft; same topic, other side; it breaks the sentence. Qualifier words to check: all/every/always, only, never/none, may/might/could.

---

## 6. Time plan, order of attack, and the two hard decisions

### 6.1 Official guidance

- Sequence: preview the screen → skim the passage → read the questions → scan for answers → answer everything [official-direct, slides].
- "Skim the main text 30–40 seconds max" [official-direct, slides]. Podcast #23: about 30 seconds for Parts 1–2, about a minute for Parts 3–4; skim by reading the first sentence of each paragraph [official-snippet].
- Part 2: study the visual first: who made it, how it is organised, how text and images connect [official-snippet, Reading Pro 2026].
- Part 3: find the topic of each paragraph, use topics to locate statements; choose E if the information is not stated [official-snippet].
- Part 4: identify each opinion, whose it is and the support given; compare them [official-snippet].
- If time is nearly out, select something for every blank [official-snippet].

### 6.2 Plan for a 12 candidate [analysis; consistent with CELTESTPIP's per-part pacing]

A 12 candidate is not short of time on Parts 1–2; the risk is carelessness there and depth on Parts 3–4. Time cannot be moved between parts, so spare minutes in Parts 1–2 should be spent **verifying**, not resting.

| Part | Budget | Order | Reading mode |
|---|---|---|---|
| 1 (11 min) | 0:45 skim; 5:00 for Q1–6; 3:30 for the reply; 1:45 verify | Message Q1–6 in order, then read the **whole reply** once before filling any blank | Scan for facts; close-read the sentences that carry dates, places, feelings |
| 2 (9 min) | 0:45 diagram (headers, units, footer); 4:30 for blanks 1–5; 2:00 for Q6–8; 1:45 verify | Diagram first, then the email top to bottom; Q6–8 last because they need the whole email | Scan the diagram per blank; read the email closely, it is short |
| 3 (10 min) | 1:15 label paragraphs with a 2–3 word topic; 7:00 for 9 statements (about 45 s each); 1:45 re-check every E and every statement you matched on a single word | Statements in order; park doubtful ones and return | Skim to map, then **close-read only the candidate paragraph** for each statement |
| 4 (13 min) | 3:00 read the article properly, noting each person's stance; 4:30 for Q1–5; 1:00 read the whole comment; 3:00 for Q6–10; 1:30 verify | Article items first, then comment | **Close reading.** Skimming is not enough for stance and tone items |

Rule for stuck items [third-party, CELTESTPIP]: past about 60–90 seconds, choose and move on; come back if time remains.

### 6.3 Part 3: deciding on E

[analysis]
1. Map first. One short label per paragraph.
2. For each statement, name the one or two paragraphs where it could live. If none, E is likely; still check any paragraph that shares a keyword.
3. Require **the whole statement** to be supported in one paragraph: subject, claim and any cause or comparison. A shared topic is not enough.
4. Choose E when the text contradicts the statement, when the claim adds a cause, purpose or consequence the text never gives, or when the statement merges facts from two paragraphs.
5. Do not use E as a refuge for unfamiliar words; an unknown word in the statement is usually a paraphrase of something that is there. The Mosaic guide makes the same point: use context and elimination, and match the specific aspect asked (physical vs behavioural differences).
6. Do not expect a balanced answer key. E may be the key once or three times.

### 6.4 Part 4: inference and attribution

[analysis]
1. While reading, build the same table as Listening Part 6: person, role, stance, reason.
2. Mark the narrator's evaluative words. They answer the tone item and tell you which side the article leans to.
3. For "would likely be supported by" items, reduce the person to a principle and apply it to each option.
4. In the comment, settle the commenter's overall stance before touching a blank. Then check each chosen option against the sentence before and after it; connector options are decided by the logic of the next clause.
5. Watch strength: "has reservations" is not "opposes"; "may" is not "will".

---

## 7. Reading raw scores and top-band error sources

### 7.1 Official chart [official-direct]

"Reading Test Score Conversion Chart" (Paragon sample-test site):

| Correct out of 38 | CELPIP level |
|---|---|
| 33–38 | 10–12 |
| 31–33 | 9 |
| 28–31 | 8 |
| 24–28 | 7 |
| 19–25 | 6 |
| 15–20 | 5 |
| 10–16 | 4 |
| 8–11 | 3 |
| 0–7 | M |

Same caveat as Listening: approximate, equated per form.

### 7.2 Split between 10, 11 and 12

**Not found** in any source. [analysis] Six raw values (33–38) cover three levels, with 33 shared with level 9. A planning assumption: 10 ≈ 33–34, 11 ≈ 35–36, 12 ≈ 37–38. Only 2.5% of 2024 test-takers reached Reading 12 against 6.5% for Listening (§3.3), so the Reading 12 cut is evidently demanding even though the 10–12 band is wider. **Design target: 37–38 of 38.**

One third-party chart seen in a search summary lists "37 to 45 = 10–12", which is impossible on a 38-item scale; ignore charts that do not total 38.

### 7.3 Typical error sources at the top band [analysis; no measured data found]

1. Part 3 E decisions and high-abstraction paraphrases.
2. Part 4 comment cloze: commenter stance and connector logic.
3. Part 4 tone, paragraph-function and extrapolation items.
4. Part 2 footer conditions and cross-cell comparisons.
5. Part 1 computed facts (day, current location) and "most important detail".
6. Low-frequency vocabulary in Parts 3–4 (§8.3) when the item hinges on one word.
7. Third-party observation: "many test takers run short of time in Parts 3 and 4" and "many say the real Reading felt harder than the official practice tests" [PrepEx FAQ, unsourced].

---

## VOCABULARY

## 8. What vocabulary matters at 10–12

### 8.1 Is there an official word list?

**No official CELPIP word list was found.** What exists:

| Resource | Status | Notes |
|---|---|---|
| Official CELPIP Podcast #19 "Tips for Learning New Vocabulary" (30 Nov 2021) | [official-snippet] | Recommends synonyms and antonyms as a starting point; show notes list a workbook called *Vocabulary Skills*, a video "Using Vocabulary on the CELPIP Test", and CBC.ca for Canadian usage. |
| *Vocabulary Skills* workbook | [official-snippet] | Listed in the podcast notes ("available via Chapters"); a UBC Press listing exists. Contents not inspected. |
| "Teaching Vocabulary for CELPIP" (celpip.ca blog, 28 Dec 2022) | [official-snippet] | Classroom activities: learning new language, retrieving known words, precision, register. No list. |
| Reading Pro Study Pack 2026 | [official-snippet] | Keep a vocabulary journal; work out part of speech and tone from context before looking a word up. Podcast advice: add two or three words a day with sample sentences. |
| CELPIP-authored CIC News article "11 Everyday Canadian English Phrases…" (June 2026) | [official-direct read of a sponsored article] | *How's it going?, no worries, I'm good* (declining), *give me a shout, hang out, grab a coffee, sounds good, for sure, take a rain check, the washroom, eh?* Says Listening can include idioms and you must infer intent. |
| Jackie Bolen, *CELPIP Vocabulary Builder, Levels 10–12* (2023) | [third-party] | Commercial workbook, not official. Contents not inspected. |
| CELTESTPIP "100+ words and phrases", Gurully "150+", examword "4000" | [third-party] | Generic lists. CELTESTPIP's claim of "about 5,000–8,000 word families" is unsourced. |
| Mosaic "High Level Vocabulary" (May 2025) | [third-party] | Eight sample words aimed at Speaking (*discernment, monotonous, precarious, adverse, versatile, resourceful, candour, eclectic*); advises mixing plain words, idioms and a few advanced words. |

### 8.2 Is the Academic Word List relevant?

**No official statement found.** [analysis of the official samples] AWL-type words are common in Reading Parts 3–4 and Listening Parts 4 and 6, but the words that make items hard are mostly outside the AWL:

- AWL-type: *intervention, implemented, sector, subsidize, distort, enhance, regulation, fluctuations, controversy, innovative, constraints, diversity, revenue, sustain, preliminary, detect, consumers, corporations, philosophy, comprehend*.
- Beyond the AWL (mid- and low-frequency general vocabulary): *exacerbate, amalgamated, purview, panacea, philanthropy, patronage, cohesiveness, elitist, adamant, estranged, thwarted, erratically, treacherous, havoc, susceptible, vigilant, incarceration, penitentiary, mottled, protrudes, morphology, salinity, quarry (prey), nymph, bumper crop, quota, bail-out, deterrent, circumvent, sedentary, impulsivity, unpremeditated*.

Conclusion: the AWL is a useful floor for Parts 3–4 and 4/6. It is not sufficient for 12. The gap is general C1–C2 vocabulary, idioms and stance language, learned in context and tested as **paraphrase recognition**.

### 8.3 Level of the lexis

- Official alignment [official-snippet, CELPIP Score Guidance 2026 and the Nov 2025 CEFR mapping report]: Listening and Reading **10–11 = C1, 12 = C2**; 7–9 = B2. CELPIP levels equal CLB levels by design (CELPIP 12 = CLB 12).
- [analysis] The texts themselves read as B2–C1 with a handful of C2 words per passage. Parts 1–2 (both skills) are B1–B2 everyday language. Reading Part 3 uses popular-science register; Reading Part 4 and Listening Part 6 use news-analysis register with abstract nouns and reporting verbs. Listening Part 5 is colloquial and idiomatic, which is hard in a different way.
- Top-band items are separated less by rare words than by inference, attribution and paraphrase. Vocabulary matters mainly in the **options and statements**, which are written more abstractly than the passage.

### 8.4 What to teach [analysis from official samples unless marked]

**Topic domains seen in official material**
- Transit and getting around: routes, transfers, shuttles, schedules, kiosks, commute, rush hour.
- Workplace: temp work, references, human resources, night shift, promotion, extension, deadline, relocation, notice, management, sales force, conference, waiver, liability, staffing cuts.
- Family and childcare: daycare, late fees, bedtime, in-laws visiting, graduation, moving abroad.
- Shopping and customer service: returns, repairs without charge, special orders, promotions, flyers, templates, order forms, shipping.
- Housing and neighbourhood: apartment manager, moving, power outage, fallen trees, backyard.
- Municipal and provincial affairs: mayor, city spokesperson, salting roads, a bill and its first reading, provincial legislature, marketing boards, deregulation, public funding.
- Health: allergies, physical therapist, ADHD, obesity, anxiety and depression, sleep, medical device, long-term care.
- Money and consumer protection: scams, monthly fees, financial literacy, bank statements, bail-outs, royalties.
- Education: high school programs, university, libraries, e-journals, note-taking.
- Environment and nature: Arctic and marine species, insects, habitats, migration, weather hazards (black ice, blizzard).
- Arts and media: government arts funding, advertising to children, illegal downloading, streaming.
- Law and justice: sentences, inmates, fines, amber alert, kidnapping.

The brief's list (housing, workplace, municipal issues, health, transport, environment, education, consumer complaints) is confirmed. Add **public policy controversies** and **popular science**, which carry Listening Part 6 and Reading Parts 3–4.

**Register**
- Parts 1–2 and Listening 5: conversational Canadian English with fillers and softeners.
- Listening 4 and 6, Reading 3 and 4: broadcast and feature-article register.
- Reading 1–2 cloze: tone matching (a customer-service reply must sound like one).

**Idioms and fixed expressions actually present in the official sets**
*over the moon, broke the news, count us in, needless to say, in any event, a full house, the more the merrier, two's company three's a crowd, less is more, a stepping stone, on the bright side, your best bet, not my cup of tea, good as new, a mix-up, not a happy camper, so be it, up front, a big deal, cold hard cash, with a vengeance, a thing of the past, not so fast, begging to differ, built on the backs of, the way of the future, strikes a chord, bottom line, not too keen on, leaning towards, a stamp of approval, hovering around, still reeling, the latest stunt, ride it out, jump ship, don't get me wrong, nodding off, catch up on sleep, spring something on someone, the "suits".*

**Phrasal verbs present**
*figure out, look up, drop off, hop on, get off, pick up (a language / the kids), set up, fill out, run into, go along with, make up for, sign up, pull over, pull up, take down (details), put out (an alert), get away, start up, shut down, sell off, factor in, come up with, pass along, check out, ring up, work out, come down (trees), turn on.*

**Collocations and compounds**
*meet a deadline, ask for an extension, take a day off, work the night shift, list someone as a reference, regular employment, raise awareness, issue a statement, exercise caution, live power line, hazardous conditions, visibility near zero, public consumption, fiscal choices, private sector, common good, market stability, personal development, behavioural record, come into force, impulse purchase, peak periods, set routes.*

**Opinion, hedging and stance**
- Spoken hedges: *I guess, I suppose, I'm afraid, kind of, pretty sure, maybe you could, I don't know if I can but, to be honest, the thing is, tell you what, that's pretty drastic, I wouldn't.*
- Reporting verbs (Listening 6, Reading 4): *claims, argues, asserts, notes, warns, admits, points out, suggests, believes, questions, is adamant, disagrees, expanded on, according to, in his view.*
- Evaluative sentence adverbs that reveal the writer: *unfortunately, understandably, fortunately, needless to say, it turns out.*
- Strength scale: *opposes / is wary of / has reservations / is dubious / is cautiously in favour / strongly supports.*

**Paraphrase and synonym recognition** (the core skill; examples from official keys)

| In the text or audio | In the option or statement |
|---|---|
| endangered | in jeopardy |
| a legend explains | connected to folklore |
| observed and recorded through satellite tracking | documenting behaviour patterns |
| reduce conflict and encourage personal development | diminish conflict and promote personal growth |
| not fluent in English | poor English language skills |
| change people's lives | transform some prisoners' lives |
| rebuilding cities after large disasters | specialists in town reconstruction |
| pale, "you don't look so good" | looked unwell |
| our most popular pillow | the store's best-selling pillow |
| leisure pursuits of society's wealthiest | pastimes of the elite |
| choose between poverty and changing professions | a decrease in the number of working artists |
| three weeks' notice of moving across town | in less than a month, the office will be moving |

Useful abstract nouns for options: *jeopardy, proximity, maturation, tactics, folklore, anatomy, interactions, constraints, purview, pastimes, incentive, drawback, misconception.*
Single-word feeling options: *relief, anxiety, confusion, disinterest, admiration, envy, gratitude, scorn, sympathetic, apathetic, cooperative, dubious, wary, annoyed, impressed.*

---

## 9. Canadian content, spelling and accents

### 9.1 Accents

- Official: native speakers with Canadian accents [official-snippet, Listening Pro 2026]; "Uses Canadian accents in the listening passages" [official-direct, slides]; "Single North American accent" [official-snippet, Teacher Guidebook 2024].
- Mosaic's blog speaks of a "variety of accents" [third-party]. This conflicts with the official line; go with official. For app audio: General Canadian / North American voices, male and female, varied ages; no British, Australian or non-native accents.

### 9.2 Spelling seen in official materials [official-direct]

Canadian spelling throughout: *colour, behaviour, neighbours, neighbourhood, centre, theatre, kilometres, practising* (verb), *cataloguing, program* (not programme), *-ize* endings (*recognized, theorize, privatized*). Some US forms also occur (*license plate*; one instance of *meter*). Options and passages use this spelling, so the app's content should too.

### 9.3 Canadian terms and references seen in official materials [official-direct]

- Everyday: *eh* (twice in one dialogue), *washrooms, line-ups, daycare, cab, parka, drive-thru, break room, community centre, long-term care facility, cell phone, transit, shuttle.*
- Institutions and civic life: *New Democratic Party, provincial legislature, first reading* of a bill, *provincial prisons, mayor, city spokesperson, Canadian Bankers Association, Canadian Wheat Board, marketing boards, federal/provincial, amber alert, Canadian Taxpayers League* (invented but plausible body), *Human Resources.*
- Language policy: *allophone* (explained inside the dialogue), English/French conversation club.
- Places: *B.C., British Columbia, Vancouver, Victoria, Calgary, Ontario, Toronto, University of Toronto, CN Tower, Halifax, Nova Scotia, Saskatchewan, the Arctic.* US places also appear (Seattle, Florida, Gainesville).
- Climate and culture: *black ice, blizzard, salt trucks, first snowfall, hockey games, Christmas, Easter.*
- Indigenous references: older material says *aboriginal* / *Aboriginals*; current Canadian usage is *Indigenous*. New items should use *Indigenous*.
- Units: metric in formal text (*kilometres per hour, centimetres*); imperial appears in speech (*30 feet*, *per acre or pound*).
- Money: dollars, written "$" or "dollars"; prices in flyers.

### 9.4 Terms asked about in the brief

*condo, strata, RRSP, toque*: **not found** in the official material I sampled. They are ordinary Canadian words and safe to use in authored items, but there is no evidence they are tested. The same goes for *loonie/toonie, hydro (electricity), GST/HST, TFSA, SIN, postal code, bylaw*. If used, make them inferable from context, as the official test does with *allophone*. The test explains or contextualises culture-bound terms; it does not test them as trivia. Official advice: answers come from the passage, not prior knowledge [CELPIP-authored CIC News article].

---

## 10. Authoring specifications for new practice items

All scenario descriptions are paraphrased summaries of official samples, for pattern only.

### 10.1 Listening

| Part | Script length | Duration | Speakers and voice | Scenario pattern (official examples, paraphrased) | Question mix to reproduce |
|---|---|---|---|---|---|
| 1 | 400–430 words in three sections of 110–170 | 40–65 s per section | Man + woman, usually strangers in a service encounter, or supervisor and newcomer. Polite, natural, some hesitation. | One practical problem that develops over three encounters: a passenger asks a bus driver for directions in a park, comes back lost, then gets a lift; a one-day temp is given a dull task, asks about jobs, then about music at work; a customer returns a backpack with a broken strap; a coat is missing at a theatre coat check; two colleagues fix a commercial. Each section changes the situation (new obstacle, new solution). | 8 items: 2–3 per section. Exactly one photo-option item (four things all mentioned). 2–3 stated details, 1–2 reasons, 1 attitude or manner item with one-word or short options, 1 "which statement is true", 1 prediction or implication. Spoken question about 5 s. |
| 2 | 330–360 words | 1:45–2:10 | Man + woman who know each other (co-workers, friends). | Everyday trouble and advice: a tired co-worker juggling a deadline, a baby and a husband on night shift; two night cleaners talk about sleep and family; choosing a gift for a boss; advice before an audition; planning a family trip. | 5 items: topic or problem, a suggestion made, a reason (with partly-true distractors), an inference ("most likely true" / purpose of a question), the closing action. |
| 3 | 345–380 words | 2:05–2:30 | Two speakers: one asks, one informs (interviewer + researcher; customer + sales clerk). | Expert interview on a study (perfectionism at work), or a product consultation comparing 3–5 options with properties (pillows; ceiling fans). | 6 items: role or purpose, 3 details that require the right property on the right item, 1 opinion or recommendation, 1 "what next" or "focus of next project". |
| 4 | 170–230 words | 1:05–1:20 | One newsreader, neutral broadcast tone. | Local or human-interest news with one named individual and one official or organisation: a first-of-its-kind medical implant; storm damage and the mayor's response; a senior hit by recurring charges and a new literacy program; cash handed over by mistake and returned; a guard's tip leads to a rescue; first snowfall chaos. Structure: event → person's experience → official reaction → what comes next or advice. | 5 sentence completions: gist, 2 details (one time-frame or degree), 1 implied stance or purpose, 1 on the ending or the wider point. |
| 5 | 415–450 words | 1:55–2:05 | Three speakers, mixed gender, fast, overlapping. Each has a consistent position. | Colleagues or club members react to a change and decide what to do: a growing conversation club (waitlist, bigger venue, second location); an office relocation announced at short notice; a rental shop's waiver and rainy-day losses; a postponed conference. 3–4 proposals; one adopted at the end, one left open. | 8 questions: 1 gist, 1 speech function or announcement detail, 2 attribution ("what does X believe"), 1 attitude (one-word options), 1 agree/disagree, 1 deduction or counterfactual, 1 outcome or unresolved issue. Refer to speakers by appearance or seat as well as name. |
| 6 | 430–510 words | about 3:00 | One presenter, formal. | A policy or social controversy with 2–4 named stakeholders (name + role), each with a stance and one or two reasons: sentence reductions for reading; limits on advertising to children; farm marketing boards; illegal downloading; technology in education. Ends with what happens next. | 6 sentence completions: gist, 1–2 factual conditions, 2–3 attribution items, 1 extrapolation or consequence. |

**Practice task:** content not found. If the app includes one, model it as a single short exchange with one easy question, clearly labelled unscored.

**Unscored block:** insert one duplicate part (any of the six types) into each full mock at a random position, visually identical to scored parts.

**Interface rules to reproduce:** one play; no seek bar; Parts 1–3 show options only while a ~5-second question clip plays, 30 s limit, auto-advance, no back; 10 s pause screens between Part 1 sections; Parts 4–6 reveal all items after the clip with shared timers of 205, 240 and 260 s (make configurable; see the Part 5 conflict in §1.2).

### 10.2 Reading

| Part | Text spec | Scenario pattern (official examples, paraphrased) | Item spec |
|---|---|---|---|
| 1 | Message 330–370 words in 4–5 paragraphs; reply 95–105 words with 5 blanks | A warm personal email with family news leading to an invitation (a son's graduation, a job abroad, a farewell party); a customer's email to a transit agency praising a driver, with back-story about moving and learning the routes. Reply comes from the recipient and answers the request. | Q1–6: 2–3 facts (one computed: where now, which day), 1 feeling with cause, 1 relationship or tone, 1 "most important detail" or description. Q7–11: blanks mixing recalled facts, an inference the replier would draw, and register-appropriate phrasing. |
| 2 | Diagram with 4 options × 3–5 attributes plus header and footer (100–150 words); email 140–160 words with 5 blanks | Travel options for a work trip (train, bus, plane, car with price, duration, features) and a colleague's email weighing them; a flyer with four product templates and prices, and a prospective customer's email. | Q1–5: each blank needs one diagram lookup; at least one comparison across cells and one footer condition. Q6–8: relationship or identity, purpose, tone or attitude (paired adjectives or single adjectives). |
| 3 | 380–390 words, four paragraphs of 75–115 words, labelled A–D, each with a distinct sub-topic but shared vocabulary | Natural science for a general reader (an Arctic whale; an insect order): classification and range, physical traits, life cycle or behaviour, research and open questions. History or current affairs are also possible [third-party, Mosaic]. | 9 statements, each a one-sentence abstraction of 1–2 sentences in a paragraph. 1–3 are E. Include one contradiction-type E and one plausible-extension E. Do not balance the letters artificially. |
| 4 | Article 345–355 words in 4–5 paragraphs; reader comment 90–125 words with 5 blanks | A feature on a contested practice with quotes: a teacher combining exercise with lessons (teacher, sceptical principal, medical expert); public funding for the arts (taxpayer advocate, arts organiser, sociologist). Narrator shows a mild lean through adverbs. The comment comes from someone with a personal stake and a mixed position. | Q1–5: gist, paragraph function or negative stem, attribution, consequence or extrapolation, author's tone. Q6–10: what a named person said, commenter's stance, a connector, a restatement, a personal conclusion. |

### 10.3 Difficulty progression

- Official: Reading gets harder from Part 1 to Part 4 [official-snippet, podcast #23].
- [analysis] Listening: Parts 1–3 are conversational with heavy memory load and audio-only questions; Parts 4–6 are informational with written items and more inference. Within a part, the first item is usually gist or an easy detail and the last is prediction, outcome or extrapolation.
- For a 12 candidate, author three tiers: (a) official-sample level, (b) +1: more attribute swaps, more E statements (3 of 9), faster Part 5 (230+ wpm), four stakeholders in Part 6, (c) +2: options that differ only in strength or scope, two-step inferences, C2 option vocabulary.

### 10.4 Item-writing rules distilled from the official keys [analysis]

1. The key never repeats the source wording; at least one distractor does.
2. Every distractor is anchored in something actually said or written (mentioned, proposed, rejected, said by someone else, true of another item).
3. One distractor per item is "too strong or too broad".
4. Options are parallel in grammar and similar in length; sentence-completion options all complete the stem grammatically.
5. Attitude items use single words or adjective pairs; include one near-synonym of the key that differs in polarity or intensity.
6. Inference items are answerable from two separate clues; no outside knowledge.
7. Culture-bound terms are explained in the text.

---

## 11. First-hand reports from high scorers

Evidence here is weak. Reddit could not be searched and CanadaVisa blocks automated reading; the items below reached me as search-engine summaries of CanadaVisa threads, mostly from roughly 2013–2019. Treat as anecdote.

| Report | Source |
|---|---|
| A poster with Reading 12 / Listening 12 (Speaking 8, Writing 9). No method details surfaced. | CanadaVisa thread, via search summary: https://www.canadavisa.com/canada-immigration-discussion-board/threads/celpip-exam-experience.135838/ |
| A poster with Reading 12 and Listening 11 after buying the official practice tests, saying they "repeat some questions almost word for word or at least very similar". Single unverified claim; do not present as fact. | CanadaVisa, via search summary |
| A poster who scored 9–10 on practice reading and 12 on the real test, i.e. practice reading felt a bit harder. | CanadaVisa, via search summary |
| "The real test is twice as hard as that free practice test, but the structure is the same." | CanadaVisa, via search summary |
| Listening described as "basically a memory test"; another reports listening practice scores swinging from 6 to 9 and inconsistent difficulty between tests; a counter-view that note-taking makes it manageable. | CanadaVisa threads (e.g. https://www.canadavisa.com/canada-immigration-discussion-board/threads/celpip-listening-test.454824/), via search summary |
| "Many say the real Reading felt harder than the official practice tests"; experiences with third-party mocks go both ways. | PrepEx FAQ (vendor, unsourced): https://prepex.ai/blog/celpip-faq |
| One user review says a vendor's tests were "very close" but "listening part is a little different from real exam". | CELTESTPIP reviews page (vendor-hosted) |

**Which materials match real difficulty?** No independent comparison found. Every "calibrated to the real test" claim located comes from the seller. The only materials with verified format fidelity are Paragon's own: the two free sample tests, the paid official practice tests, and the *CELPIP Focus* books. A sensible reading of the mixed anecdotes: the free samples show the format accurately and sit at or slightly below live difficulty, especially for Reading Parts 3–4 and Listening Parts 5–6.

**What 12 scorers practised:** not found in any detail.

---

## 12. Conflicts and third-party errors to keep out of the app

| Claim | Where | Verdict |
|---|---|---|
| "Read the questions before the audio starts." | Mosaic, CELPIP Simulator, several others | **Wrong for CELPIP.** Questions come after the audio in all six parts [official-direct]. |
| Part 3 is a monologue or announcement. | Mosaic, CELPIP Simulator, celprep.io | Not supported. All three official Part 3 sets are two-person conversations. |
| Part 1 is "3 short everyday dialogues". | celprep.io | It is one conversation in three sections. |
| Part 5 questions are audio-only. | lextest page | Wrong. Part 5 questions are written, all on one screen. |
| Part 5 discussion lasts 4–5 minutes. | search summary of a third-party guide | The official video is about 2 minutes. |
| Reading Part 3 is "3 short texts, 3 questions each" with no option E; Reading timings 13/10/13/15. | E2 Language guide | Wrong. One passage, paragraphs A–D, 9 statements, option E; timers 11/9/10/13. |
| Reading is "60 minutes, about 15 per part". | CELPIP Simulator blog | Wrong. |
| Listening and Reading have "two parts, 40 questions", with open-response and true/false items. | HZad "score 12/12" article | Wrong throughout. |
| Level 10 = 39–40 correct; 10–12 = 37–45 or 37–46. | celpippracticetest.com and others (search summaries) | Impossible on 38 items. |
| "Variety of accents." | Mosaic | Conflicts with official "Canadian accents". |
| Listening "48–55 questions". | a third-party format page (search summary) | Unsupported. 38 scored + one duplicate part (5–8) + 1 practice item gives about 44–47. |
| Listening total 46–55 vs 47–55 minutes; Reading 43–56 vs 55–60 minutes. | Different official documents | Unresolved within official sources. The 43–56 figure matches the per-part timers; 55–60 looks like legacy wording. |
| Part 5 takes about 9 minutes. | Listening Pro pack [official-snippet] | Sample-test timers give about 6. Unresolved. |
| CEFR for level 9: B2 or C1? | Score Guidance overall column vs per-skill columns [official-snippet] | Per skill, Listening/Reading C1 = 10–11 and C2 = 12. Overall-score mapping differs. |

---

## 13. Implications for the app (brief)

1. Simulate the real flow exactly: post-audio questions, spoken questions with hidden stems in Parts 1–3, 30-second auto-advance, shared timers in Parts 4–6, per-part reading timers that do not carry over.
2. Include an unidentifiable unscored duplicate part in full mocks; run Listening and Reading back to back (about 100–110 minutes).
3. Grade against a 12 standard of 37–38/38 and report errors by question type (§2.2) and trap type (§2.3, §5.3), since the remaining errors at this level are few and patterned.
4. Give Part 5 and Part 6 their own drills: attribution tables, extrapolation items, speed above 1×.
5. Reading Part 3: dedicated E-decision drills with the three E types. Reading Part 4: stance-tracking and connector-logic cloze drills.
6. Vocabulary: no list memorisation as the centrepiece. Build a paraphrase-pair trainer (text phrase ↔ option phrase), an idiom and phrasal-verb deck seeded from §8.4, a stance-verb scale, and one-word feeling options. Use Canadian spelling.
7. Keep every format constant in configuration, because official sources disagree on a few numbers.

---

## 14. Sources

### Official, read directly
- Paragon free sample tests, transcripts, answer keys, score charts, media: URLs in §0.
- CELPIP Focus – Listening and Speaking companion site and Test Practice PDFs: URLs in §0.
- CELPIP webinar slides (Feb 2024): https://www.cicnews.com/wp-content/uploads/2024/02/CELPIP-Webinar-CICNews-February-2024-Final-1.pdf
- CELPIP-authored articles on CIC News: https://www.cicnews.com/2026/06/11-everyday-canadian-english-phrases-every-celpip-test-taker-should-know-0676402.html ; https://www.cicnews.com/2025/06/tips-and-strategies-for-the-listening-component-of-your-celpip-test-0656901.html ; https://www.cicnews.com/2025/08/essential-strategies-for-the-reading-component-of-your-celpip-test-0858534.html

### Official, via search summaries only (blocked to automated access)
- Listening Pro Study Pack 2026: https://www.celpip.ca/wp-content/uploads/2026/03/Listening-Pro-Study-Pack-2026.pdf
- Reading Pro Study Pack 2026: https://www.celpip.ca/wp-content/uploads/2026/03/Reading-Pro-Study-Pack-2026.pdf
- CELPIP-General Overview Study Pack 2026: https://www.celpip.ca/wp-content/uploads/2026/03/CELPIP-General-Overview-Study-Pack-2026.pdf
- Guidebook for Test Takers (July 2026): https://www.celpip.ca/wp-content/uploads/2026/07/Guidebook-CELPIP-Test-Takers-July-2026.pdf ; 2025 edition: https://www.celpip.ca/wp-content/uploads/2025/12/Guidebook-CELPIP-TestTakers-2025.pdf
- Guidebook for Teachers (Oct 2024): https://www.celpip.ca/wp-content/uploads/2024/10/Guidebook-CELPIP-Teachers-Oct2024.pdf
- CELPIP-General page and test format pages: https://www.celpip.ca/celpip-general/ ; https://www.celpip.ca/take-celpip/test-format/
- CELPIP Score Guidance (2026): https://www.celpip.ca/wp-content/uploads/2026/01/CELPIP-Score-Guidance-2.pdf ; CEFR mapping report (Nov 2025): https://www.celpip.ca/wp-content/uploads/2025/11/Mapping-CELPIP-CEFR-SS-Report-Nov2025.pdf
- 2024 CELPIP Data Report: https://www.celpip.ca/wp-content/uploads/2025/07/2024-CELPIP_DataReport.pdf
- Official CELPIP Podcast #19 (vocabulary), #21 (listening), #23 (reading), #6 (time management): https://www.celpip.ca/blog/the-official-celpip-podcast-episode-19/ ; https://www.celpip.ca/blog/the-official-celpip-podcast-episode-21/ ; https://www.celpip.ca/blog/the-official-celpip-podcast-episode-23/ ; https://www.celpip.ca/blog/the-official-celpip-podcast-episode-6-time-management/
- "Teaching Vocabulary for CELPIP": https://www.celpip.ca/blog/teaching-vocab-for-celpip/

### Third-party
- PrepEx: https://prepex.ai/celpip/score-chart ; https://prepex.ai/blog/celpip-listening-test ; https://prepex.ai/blog/celpip-faq
- CELTESTPIP (Matthew Zare): https://www.celtestpip.com/learn/celpip-listening-score-comparison ; https://www.celtestpip.com/learn/celpip-reading-tips-strategies ; https://www.celtestpip.com/learn/celpip-vocabulary-essential-words-phrases
- Celpify: https://celpify.com/study/listening/celpip-listening-score-chart
- practicecelpip.ca: https://practicecelpip.ca/celpip-listening-score-chart ; celpipguide.ca: https://www.celpipguide.ca/wiki/celpip-listening-score-guide
- mycelpip.ca: https://mycelpip.ca/guide
- CELPIP Simulator: https://www.celpipsimulator.com/learn/listening-strategies ; https://www.celpipsimulator.com/blog/celpip-practice-score-vs-real-close-the-clb-gap-2026-tips
- celprep.io: https://www.celprep.io/academy/celpip-listening
- lextest Part 5 page: https://lextest-3x4.pages.dev/celpip/strategies/listening/discussion/
- MOSAIC engage: https://engage.mosaicbc.org/blog/celpip-tips-listening-test ; https://engage.mosaicbc.org/blog/celpip-tips-reading-part-3-reading-for-information ; https://engage.mosaicbc.org/blog/celpip-tips-reading-for-viewpoints ; https://engage.mosaicbc.org/blog/celpip-tips-high-level-vocabulary
- E2 Language: https://www.e2language.com/pages/guide/celpip-reading ; https://www.e2language.com/pages/guide/celpip-listening
- HZad: https://hzadeducation.com/2023/01/11/understanding-the-celpip-structure-tips-you-need-to-score-12-12/
- Global Scholarships: https://globalscholarships.com/celpip-score/
- CanadaVisa threads (search summaries only): https://www.canadavisa.com/canada-immigration-discussion-board/threads/celpip-exam-experience.135838/ ; https://www.canadavisa.com/canada-immigration-discussion-board/threads/celpip-listening-test.454824/ ; https://www.canadavisa.com/canada-immigration-discussion-board/threads/celpip-easier-than-ielts-or-not.462464/
- Jackie Bolen, *CELPIP Vocabulary Builder, Levels 10–12*: https://www.everand.com/book/647671153/CELPIP-Vocabulary-Builder-Levels-10-12-Ace-the-CELPIP-Exam-with-this-Vocabulary-Workbook (listing not readable; contents not inspected)
