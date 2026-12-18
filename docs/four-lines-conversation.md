# Four lines: the conversation (2026-12-17)

The raw answers behind app/data/four-lines.json. Three readers answered one brief alone (round 1), then read each other and answered again (round 2): Claude Fable 5.2 (medium effort), GPT-6.3 Astra via Codex, and Gemini 4 Neon (xhigh). Claude Opus 5.5 wrote the brief and gathered the page.

Outcome: 'is not X' (all three, Fable changed sides); passive naming, with no one who calls (all three), in the form 'That is called X' (Fable and Astra; Neon finds it strained with plurals); 'That is why' only where the Chinese has 故 (Fable and Astra; Neon dissents and would follow the Sanskrit tena everywhere); the gift verse (Astra's, chosen by all three).

---

## Round 1 · fable

Reading is done: I checked the brief, the instance list, the Chinese witness and Vaidya's Sanskrit. My round 1 answer follows.

#### 1. Translation

**Template:** "What the Tathāgata calls X is no X. That is called X."
With 是故: "…is no X. That is why it is called X."

- **"That is why" only where the Chinese has 是故.** Kumārajīva's 是故 follows Sanskrit `tasmāt` in three of four cases: Section 8 (`sources/vajracchedika-gretil.txt:76`), 14 (`:102`), 17 (`:130`). His 是名 follows `tena`. Section 9 is the exception: all four fruits have `tenocyate`, and only 阿那含 gets 是故名. This compares with Vaidya's late text, not with Kumārajīva's own source.
- **Keep "That" in every instance.** 是 points back at the negation, so "That is called X" carries the link that `tena` carries. "We call it X" (Sections 17 to 31) loses 是 and reads as "even so, we call it X".
- **"is no X".** The Sanskrit negation is a noun compound: `arajas`, `adhātu`, `akāya`, `apāramitā`. "No X" keeps the noun. An a-compound can also mean "without X". I believe Paul Harrison argues for that reading (uncertain).
- **Nobody speaks the naming.** The negation has a speaker (如來說, `tathāgatena bhāṣitā`). The naming has none (是名, `ucyate`). Use "is called", not "we call" or "he calls".
- **Negation-only (5, 14, 25):** stop after "is no X". The Sanskrit also stops there (`:70`, `:110`), so add no third step.
- **Kin forms (9, 21, 22, 23, 29):** keep each section's own middle clause, then "That is called X."

**Current renderings I question:**

| Severity | Where | Finding |
|---|---|---|
| major | Sections 17, 25 (`app/data/sections.json:159`, `:241` region) | "no such thing as all things" and "no such thing as having a self" turn 非 into 無. The sutra uses 無 separately (實無有法名阿羅漢). Use "are no all things" or "is no having a self". |
| major | Section 8 | "Merit has no fixed nature of its own" hides the pattern. The Sanskrit is the full form (`askandha`, `:76`). "Fixed" is added, and 福德多 is "much merit", not "great". |
| minor | Section 9 | 是故名阿那含 has no "That is why". The English also names the gloss ("entering the stream"), not the person (須陀洹). |
| minor | Section 10 | "That's what he calls a large body" gives the naming a speaker. |
| minor | Sections 17 to 31 | "We call it X", as above. |

A new wording in Sections 9 and 21 can touch their `noteAt` phrases.

**Gaps in the instance list** (the page links every instance):
- Section 29: 故名如來 and `tenocyate tathāgato` (`:171`). This is the kin form on the name Tathāgata itself.
- Section 14: 若心有住，則為非住 is negation-only and is not listed.
- The list shows no Sanskrit for Section 14 and misses one line in 13. The source has `tenocyante paramapāramiteti` (`:106`) and `tenocyante dvātriṃśan…` (`:100`).
- Section 17's Sanskrit has `tenocyante sattvā` (`:134`) where the Chinese has no such clause.

#### 2. Meaning

The sutra explains its own "therefore" twice.
- Section 30: "If that gathering of specks really existed, the Buddha would not speak of a gathering of specks."
- Section 9: Subhūti dwells nowhere, and for that reason he is called one who dwells in peace.

**The reading I hold: naming without grasping.** The formula is about what is said (`bhāṣita`) and the notion (相, `saṃjñā`) that grows around a name. I look for the thing the name claims to hold. I find nothing that stands by itself. For that reason the name is only a name, and I can use it freely. Section 3 gives the purpose: a bodhisattva who holds the notion of a being is no bodhisattva. This reading sits close to the two-truths reading. It keeps the weight on practice, not on a theory of what exists.

**Billy's reading, best form.** A name is given to parts and conditions that come together. No ship exists apart from the planks, and no single plank is the ship. So "ship" is no ship, and the word is an honest label for the gathering. The chariot in the Milindapañha makes the same argument. Section 30 nearly says it: a world is a gathering of specks.

**Strongest objection.** Section 30 negates the specks, the world and the single whole (一合相) in one passage. The parts reading needs real planks, and the sutra leaves none. The formula also applies to things that have no planks: the perfection of wisdom, merit, wholesome practices, views of a self. The parts reading is a true first step. The sutra then removes the step.

**Other readings.**
- Madhyamaka: because things are empty, they can function. Nāgārjuna says this in MMK 24.
- Suzuki's "logic of soku-hi" treats "A is not-A, therefore A" as a logic of its own. Shigenori Nagatomo's paper develops it. I think it over-reads a teaching move as a logic.
- Chan reads the formula as a practice of non-abiding (應無所住).

#### 3. Four lines

> I name a thing.
> I look for what the name holds, and nothing stays in my hand.
> So I can use the name and hold nothing.
> That is called the thing.

#### 4. Dissent

I expect two disagreements.

1. **"That is why" everywhere.** Others may follow the Sanskrit `tena` in every instance. I keep it only for 是故. The page shows Kumārajīva's Chinese, he had 是故 and used it rarely, and "That" already carries the link. If Billy wants the causal force everywhere, the Four lines page can state it once and quote the Sanskrit.
2. **The parts reading as the main reading.** I hold it as the first step and not the last one, because Section 30 negates the parts.

#### Summary

- Use one template: "…is no X. That is called X." Add "That is why it is called X" only for 是故.
- Give the naming no speaker.
- Two renderings change the meaning: "no such thing as" (17, 25) and the hidden pattern in Section 8.
- The instance list misses Section 29 and one clause in Section 14.
- I read the formula as naming without grasping. The Theseus reading is a first step that Section 30 itself goes past.

---

## Round 1 · astra

### Four lines — an independent reading

#### 1. Translation

I would give the full form one recognizable rhythm throughout the book.

> The Tathāgata says that X is not X.  
> It is called X.

For example, in [Section 13](https://diamond.windupworkshop.com/#/p/13):

> The Tathāgata says that a world is not a world. It is called a world.

**Keep the repetition.** The reader gets to recognize the sentence before knowing what the Buddha will put into it next. Eventually, the reader can try it with something the Buddha hasn't mentioned.

##### Three translation choices

**“Is not X.”** 非 negates the identification. The Sanskrit often does something similar with a negative prefix. English “no” sometimes introduces an unintended judgment. “Ordinary people are no ordinary people” (§25) sounds like praise. “Is not” also lets the reader hear the same word on both sides of the negation.

**“It is called X.”** 是名 leaves the person doing the naming unspecified. Sanskrit ucyate is passive. “We call it” introduces a community of speakers. “He calls it” assigns the naming to the Buddha. Both are interesting interpretations. I would leave the question open wherever the text does.

**“That is why” where the Chinese gives a reason.** The English belongs beside Kumārajīva's Chinese. Preserve the difference between 是名 and 是故名. Explain the Sanskrit alternative prominently on the new page.

Section 9 gives us an unusually clear test. Kumārajīva uses 是名 for the stream-enterer and once-returner, then 是故名 for the nonreturner. Vaidya has tenocyate for all three. Translating all three identically would lose something a reader of the Chinese can hear.

##### The variants

| Form | Treatment |
|---|---|
| 是故名 (§§9, 17) | “That is why it is called X.” |
| 是故如來說 (§§8, 17) | “That is why the Tathāgata says…” Keep what he actually says. |
| 是故如來說名 (§14) | “That is why the Tathāgata calls it true appearance.” |
| Negation alone (§§5, 14, 25) | Stop at the negation. Let the missing third step be audible. |
| Related forms (§§9, 21, 22, 23) | Keep the particular absence. Nothing to enter, nothing to teach, nothing to gain, nothing higher or lower. Then give the name. |

Keep variations within the nouns too. In §10, the Buddha denies “body” and the name returns as “a large body.” In §13, the thirty-two marks become “no marks.” These differences matter.

##### Where I would change the current English

- **§9.** “That's called returning once” changes the person named into an event. 斯陀含 is the once-returner. Restore the person in all three answers. Restore the explicit reason in the third.
- **§10.** “That's what he calls a large body” supplies a speaker for 是名. “It is called a large body” preserves the distinction.
- **§17.** “What we call all things are no such thing as all things” is difficult English. Try “The things called all things are not all things. That is why they are called all things.”
- **§30.** I would reconsider “a single whole” for 一合相. “The appearance of a single whole” keeps 相 visible. Sanskrit piṇḍagrāha brings out the act of grasping something as one mass. The difference deserves a note.

One caution about the witnesses. In §14, the Chinese restores the name of the perfection of patience. Vaidya stops at its negation. The two texts sometimes differ in the presence of an entire step.

I would also add [§19](https://diamond.windupworkshop.com/#/p/19), [§28](https://diamond.windupworkshop.com/#/p/28) and [§29](https://diamond.windupworkshop.com/#/p/29) to the page's related passages. The last has 故名如來. The Tathāgata comes from nowhere and goes nowhere. That is why he is called Tathāgata.

#### 2. Meaning

I hear three movements.

1. Give something a name.
2. Release the belief that the name identifies something with a nature all its own.
3. Use the name again.

The third movement interests me most. The sutra gives us the word back.

##### Billy's ship

Replace every plank of the ship of Theseus, one at a time. At what point did the ship leave?

The strongest version of Billy's reading includes the arrangement of the planks, the work of the builders, the repairs, the voyages and the people who recognize the ship. There is no additional ship hiding among those conditions. Their coming together lets us speak of a ship.

The strongest objection comes from the sutra itself. Section 13 denies the particles of dust too. Section 30 denies their gathering, the world and its apparent unity. Even the smallest remaining component receives the same treatment.

We cannot finish the inquiry by finding the things that are finally real.

And consider a bowl. I hand it to you. I might be giving it to you, returning it or asking you to fill it. Every component of the bowl can stay the same. Where, among those components, is the gift?

##### Other readings

**The two truths.** Conventionally, the ship sails. Examined for an independent nature, no ship can be found. Both statements concern the same ship. This reading explains how the negation and the return can coexist.

**Dependent arising and emptiness.** The ship can be built, repaired and sailed precisely because it depends on conditions. Nāgārjuna connects dependent arising, emptiness and dependent designation in [Fundamental Verses on the Middle Way, 24.18](https://icabs.repo.nii.ac.jp/record/421/files/%E7%A0%94%E7%A9%B6%E7%B4%80%E8%A6%81%20%E7%AC%AC%EF%BC%92%EF%BC%91%E5%8F%B7%EF%BC%88%E6%A8%AA%E7%B5%84%EF%BC%9A%E6%96%8E%E8%97%A4%E6%98%8E%EF%BC%89.pdf#page=32). This Madhyamaka reading gives the strongest account of the word “why.” The Diamond itself does not use the term śūnyatā.

**Language.** The last clause changes the question. We began by asking what something is. We end by hearing what it is called. That distinction saves us from having to accept a formal contradiction.

**Zen.** D. T. Suzuki's [logic of soku-hi](https://philarchive.org/archive/MUISAS#page=5) understands affirmation as passing through negation. I value his insistence that the negation makes a difference to the affirmation. I would retain the sutra's more modest final verb, “called.”

**Practice.** The sentence does something to the person saying it. Each repetition gives me another opportunity to notice what I have taken hold of. Section 6 even warns me against taking hold of the denial.

This is the reading I hold, together with dependent arising.

My decisive passage is [Section 14](https://diamond.windupworkshop.com/#/p/14). Give for the benefit of every living being. All living beings are no living beings.

The instruction to give remains.

I can let go of my idea of who needs help, my idea of what help looks like, and my claim to being the helper. I can then ask the person in front of me what they need.

#### 3. Four lines

My own verse, offered as an echo of the sutra.

> I call it a gift.  
> On its own, it’s no gift.  
> That’s why I call it a gift.  
> Here.

#### 4. Dissent

I expect disagreement about “that is why.”

I would put it at the center of the new page and preserve its relative rarity in the Chinese translation. The Sanskrit gives Billy substantial grounds for hearing it throughout.

My deeper disagreement is with any reading that treats the third step as a concession to ordinary speech.

I think the third step is the freedom the sentence offers. I can use the name again without requiring anything to live up to it.

---

## Round 1 · neon

#### 1. Translation

**Template for the full form (`如來說 X，即非 X，是名 X`):**

> What the Tathāgata calls X is not X; that is why it is called X.

Use "are" and "they are" for plurals. Keep the Chinese speaker: "the Buddha" (`佛說`), "the World-Honored One" (`世尊說`), or "What is called X" (`所謂`, `所言`, `X者`). When Chinese negates only a compound's head noun, keep that cut ("the thirty-two marks are not marks; that is why they are called the thirty-two marks", [sections.json](../app/data/sections.json#L127)). That mirrors Sanskrit privatives like `pṛthivīrajas` / `arajas` ([sanskrit.json](../app/data/sanskrit.json#L25)).

**Three choices (verified in [sections.json](../app/data/sections.json) and [sanskrit.json](../app/data/sanskrit.json)):**

- **Say "that is why" in every three-step form.** All 36 Sanskrit closures across 18 sections use a causal word: `tenocyate` / `tenocyante` or `tasmāducyante`. Kumārajīva compresses `tenocyate` to `是名` 27 times and writes explicit causal forms (`是故名`, `是故如來說`, `故名`, `以...而名`) 7 times. Section 9 shows these are variants of one hinge: four `tenocyate` lines ([sanskrit.json](../app/data/sanskrit.json#L21)) become `是名`, `是名`, `是故名`, and `以...而名` ([sections.json](../app/data/sections.json#L86)). Sections 19 and 30 confirm the logic: if X really existed, the Buddha would not call it X ([#L181](../app/data/sections.json#L181), [#L290](../app/data/sections.json#L290)). Uncertain: Kumārajīva's 401 CE Indic source is lost, so exact alignment with Vaidya's 1961 Sanskrit stays unverified.
- **Say "is not X," not "is no X."** Chinese `非` denies identity ("is not"); `無` denies an obtainable entity ("there is no"). In English, "is no X" implies a fake X compared with a real X, or slips into "no such thing as X." "Is not X" translates `即非` and Sanskrit `a-` privatives plainly.
- **Say passive "it is called X," not "we call it X."** Both `是名` and `ucyate` are passive or impersonal; neither text says "we." Adding "we" suggests casual human talk. Sections 18, 19, and 30 show the Tathāgata using these names.

**Variants:**

- `是故名` / `故名` (9, 17, 29): "that is why it is called X" ("he is called X" for persons).
- `是故如來說` / `是故如來說名` (8, 14, 17): keep the speaker ("that is why the Tathāgata calls it X" / "says merit is great").
- Negation-only (5, 14, 25): stop at step 2 ("What the Tathāgata calls X is not X"). Exclude conditional disqualifications in Sections 3 and 17 (`若菩薩有...即非菩薩`).
- Kin forms without `非 X` (9, 14, 21, 22, 23, 28, 29): close with "...; that is why it is called X."

**Verified findings in current data:**

- **Major — Section 9 person/act mismatch ([sections.json](../app/data/sections.json#L82), [#L86](../app/data/sections.json#L86); [sanskrit.json](../app/data/sanskrit.json#L21)):** `須陀洹` (`srotaāpanna`), `斯陀含` (`sakṛdāgāmī`), and `阿那含` (`anāgāmī`) name persons. English renders step 3 as acts ("entering the stream," "returning once," "no return"), breaking step 1's "once-returner" and "nonreturner."
- **Major — Existential over-negation ([sections.json](../app/data/sections.json#L82), [#L159](../app/data/sections.json#L159), [#L177](../app/data/sections.json#L177), [#L241](../app/data/sections.json#L241)):** "No such thing as" turns essence negation (`即非一切法`, `以福德無故`, `則非有我`) into flat denial. In Section 19, it clashes with "if merit had any substance" and risks the extinction view rejected in Section 27 ([#L259](../app/data/sections.json#L259)).
- **Major — Missing instances ([FOUR-LINES-INSTANCES.md](the round-1 instance list, not kept); [glossary.json](../app/data/glossary.json#L544)):** Sections 19, 28, 29, and 32 are missing ([sections.json](../app/data/sections.json#L181), [#L272](../app/data/sections.json#L272), [#L281](../app/data/sections.json#L281); [sanskrit.json](../app/data/sanskrit.json#L31), [#L40](../app/data/sanskrit.json#L40), [#L41](../app/data/sanskrit.json#L41), [#L44](../app/data/sanskrit.json#L44)). Section 14's Sanskrit is blank ([#L95-L96](the round-1 instance list, not kept); [sanskrit.json](../app/data/sanskrit.json#L26) holds seven clauses). Section 13 drops `tenocyante dvātriṃśanmahāpuruṣalakṣaṇānīti` ([sanskrit.json](../app/data/sanskrit.json#L25)). Sections 9, 14, and 17 drop Chinese clauses; disqualifications ([#L3](the round-1 instance list, not kept), [#L109](the round-1 instance list, not kept)) and the title ([#L70](the round-1 instance list, not kept)) are mixed in.
- **Minor — Invented agents and glosses:** Section 10 renders `是名大身` as "what he calls a large body" ([sections.json](../app/data/sections.json#L91)); 12 sections add "we call." Section 8 adds "fixed ... of its own" to `福德性` ([#L73](../app/data/sections.json#L73)). Section 21 narrows `無法可說` to "put into words" and turns quotative `眾生眾生者` (`sattvāḥ sattvā iti`) into "we keep calling living beings" ([#L195](../app/data/sections.json#L195)).
- **Nit — GRETIL typos:** [sanskrit.json](../app/data/sanskrit.json#L21) has `sa sakṛdāgāmina` (for `na`); [#L26](../app/data/sanskrit.json#L26) has `bhḥtasaṃjñeti` (for `bhūtasaṃjñeti`).

#### 2. Meaning

The readings below interpret the verified text.

**Strongest readings:**

- **Two truths and emptiness (Madhyamaka):** Step 1 gives a conventional label. Step 2 denies independent essence (`svabhāva`). Step 3 restores naming because empty, interdependent things change and bear names. Nāgārjuna's Mūlamadhyamakakārikā (ch. 24) argues emptiness enables ordinary speech and practice. Caveat: this sutra omits `śūnyatā` and `svabhāva` ([glossary.json](../app/data/glossary.json#L543-L544)).
- **Therapeutic non-grasping:** Sections 2 and 17 ask how to settle the mind. Each turn cuts clinging to merit (8, 19), stages (9), awakening (22), and "ordinary people" (25). Step 3 blocks clinging to nonexistence (6, 27).
- **Pragmatic naming:** Words point rather than hold solid objects. Step 2 breaks reification; step 3 returns the word to use.
- **Logic of `soku-hi` (D. T. Suzuki):** Suzuki (Essays in Zen Buddhism, Third Series; Studies in Zen) writes "A is not-A, therefore it is A" as a non-Aristotelian logic of insight. Critique: Suzuki drops "called" (`是名` / `ucyate`), turning naming into paradoxical identity.
- **Chan/Zen performative use:** East Asian Chan (Platform Sutra story on Section 10, [sections.json](../app/data/sections.json#L92)) uses the pattern to drop attainment on the spot.

**Billy's ship-of-Theseus reading:**

- **Best form:** Look at a ship. No ship-core exists apart from shifting planks, nails, water, and crew. Without a fixed core, the ship changes parts and stays a ship. That openness is why the name works.
- **Strongest objection:** The sutra negates parts too. Section 13 says particles of dust are not particles of dust ([sections.json](../app/data/sections.json#L127)). Section 30 negates specks (`paramāṇusaṃcaya`), the world, and the unified whole (`一合相` / `piṇḍagrāha`, "grasping at a mass" in [sanskrit.json](../app/data/sanskrit.json#L42)). Parts-and-wholes reduction swaps a solid ship for solid planks; this sutra leaves no solid floor. Many targets also lack physical parts: patience (14), stream-entry (9), teaching (21), and views of self (31).

**Reading I hold:**

I hold **non-grasping therapy backed by emptiness of fixed substance**. Sections 2, 10, and 17 show the sutra aims to release attachment. Yet therapy alone cannot explain the counterfactuals in Sections 19 and 30. If merit had substance, or if specks really existed, the Buddha would not call them so. Only what lacks self-enclosed substance can arise through conditions and bear a name.

#### 3. Four lines

Give a thing a name, and look closely.
What you named is not a fixed thing.
Nothing in it stands alone.
That is why it is called by its name.

#### 4. Dissent

I expect dissent on two choices: **"that is why"** for bare `是名`, and passive **"it is called"** over **"we call it."**

A reader loyal to Kumārajīva's terse prose may argue bare `是名` deliberately omits `故`, and repeating "that is why" 27 times feels heavy. A reader focused on this site's warm phone voice may prefer "we call it."

I hold both choices on textual grounds. All 36 Sanskrit closures carry a causal word (`tena` or `tasmāt`). Section 9 shows Kumārajīva rotating `是名` and `是故名` for the same `tenocyate`. Dropping "that is why" flattens a startling hinge into a shrug. "We call it" invents an agent absent from both texts and hides that the Tathāgata uses these names.

I also expect dissent on Meaning from therapy-only readers or defenders of Suzuki's "A is not-A, therefore A." Sections 19 and 30 answer therapy-only views with explicit counterfactuals. `是名` and `ucyate` answer Suzuki by insisting on "called," not "is."


---

## Round 2 · fable

### Round 2 answer (Fable)

#### 1. Where I change my mind

**"Is not X."** I move to Astra's and Neon's side.
- Astra's example decides it: "ordinary people are no ordinary people" (Section 25) sounds like praise.
- Neon's point matches my own round 1 finding. The current text already moved from "is no X" to "no such thing as" in Sections 17 and 25.
- My own repair, "is no having a self", was poor English. "Is not having a self" reads plainly for 則非有我 (`sources/zh.json:26`).

**Section 9 as evidence.** Neon is right that I counted too narrowly. Kumārajīva gives four different closings for four `tenocyate` lines: 是名, 是名, 是故名, 以…而名. That weakens my claim that his 是故 follows `tasmāt`.

**Instances.** I accept Sections 19 and 28 as related passages.
- Section 19 has the sutra's own counterfactual: 若福德有實，如來不說得福德多 (`sources/zh.json:20`). Vaidya has the full form there (`sources/vajracchedika-gretil.txt:142`).
- Section 28 has 是故說不受福德 (`sources/zh.json:29`) and `tenocyate parigrahītavya` (`:169`).

#### 2. Where I still disagree

**Against Neon: "that is why" for every 是名.** Neon's case is strong. The Sanskrit closures I read all carry `tena` or `tasmāt`, and Sections 19 and 30 state the reason outright. I did not verify Neon's count of 36.

My case is this:
- The English sits beside Kumārajīva's Chinese on the page. A reader who taps 是名 finds no 故 in it.
- Kumārajīva wrote 故 in some places and not in others. One English closing for all of them removes a difference the reader can see.
- "That is called X" is not a shrug. "That" points back at the negation, as 是 does.
- Twenty-seven repeats of "that is why" turn a pointing into an argument. The sutra argues the point only twice, in Sections 19 and 30.

**Against Neon: "no such thing" in Section 19.** I checked this claim against the witness. The Chinese there has 無: 以福德無故 (`sources/zh.json:20`). So the English follows the Chinese at that place. The over-negation finding holds for Sections 17 and 25 only, where the Chinese has 非.

**Against Astra: "It is called X."** Astra's template drops the demonstrative. "It is called X" after a negation reads as "even so". "That is called X" keeps 是 and keeps the link. Astra and I agree on the rest of the closing.

Astra's caution about Section 14 is correct. The Chinese gives 是名忍辱波羅密, and Vaidya stops at `saiva apāramitā` (`:108`).

#### 3. Final votes

**(a) "is not X".** 非 denies that the thing is X, and "no X" moves toward praise or toward non-existence in this text's own English.

**(b) "That is why" only where the Chinese has 是故 or 故.** The translation is of Kumārajīva, and "That is called X" already carries the link. The Four lines page can state once that the Sanskrit says "for that reason" in every case.

#### 4. What to tell Billy about the ship

All three readers agree, so I would say this:

Your reading is the right door. It is also the oldest one: the Buddhist chariot argument makes the same move. The sutra walks through that door and keeps walking. In Section 30 it says the specks are not specks, and the single whole is not a single whole. So the planks get the same treatment as the ship. No level remains that is finally real.

Astra's bowl shows the second limit. Every part of a bowl can stay the same while it changes from a gift to a return. The gift is not among the planks.

Your "which is why I call it" matches the Sanskrit `tena` more closely than most English versions do. On that point the text supports you.

#### 5. The verse

I would put Astra's verse on the page. It is the only one of the three that does the third step and does not only describe it. "Here" hands the thing over. It is also in Billy's own "I call it" voice. I withdraw mine.

One revision, to match vote (a):

> I call it a gift.
> By itself, it is not a gift.
> That is why I call it a gift.
> Here.

The verse says "that is why" and the template does not. That difference is acceptable, because the verse is Billy's echo and not a translation.

#### Summary

- I change to "is not X".
- I keep "That is called X", with "That is why" only for 是故 and 故.
- Neon's Section 19 finding does not hold against the Chinese.
- The ship reading is a true first step that Section 30 goes past.
- Astra's verse goes on the page, with "is not" in line 2.

---

## Round 2 · astra

### Four lines — Round 2

#### 1. Where I changed my mind

Fable persuaded me to replace “It is called X” with **“That is called X.”** The demonstrative invites me to look back at what just happened. “It” lets me imagine an object that survived the whole operation unchanged.

My revised template is:

> What the Tathāgata calls X is not X.  
> That is called X.

Both readers persuaded me about §8. “Merit has no fixed nature of its own” puts our interpretation into the Buddha's conversation. The Chinese preserves the repetition in 是福德即非福德性. I would try “This merit is not the nature of merit.” Let the margin explain the difficulty.

Neon also persuaded me to give the causal reading greater prominence in the discussion. Sections 19 and 30 explicitly explain why the Buddha can speak this way. I gave too little attention to those passages in Round 1.

#### 2. Where I still disagree

##### With Fable on “is no X”

Fable's strongest argument concerns the Sanskrit negative compounds. “No X” gives the negation a compactness that resembles the Sanskrit.

And English brings its own associations. “He is no teacher” suggests that someone else qualifies as a real teacher. “No ordinary people” (§25) can mean extraordinary people. Neither implication belongs in this formula.

Fable's proposed “are no all things” (§17) shows the difficulty most clearly. A reader already has a demanding thought to consider. I want the grammar to help.

##### With Neon on “that is why” everywhere

I counted the Sanskrit occurrences again. Neon is right about the 36 closures across 18 sections.

The difficulty is correspondence. In §14, Kumārajīva restores the name of the perfection of patience where Vaidya ends with the negation. In §21, Chinese restores the name of teaching the Dharma where Sanskrit has no corresponding tenocyate. Conversely, §17 has a Sanskrit naming of living beings absent from the Chinese.

We cannot establish what stood behind every 是名 from this Sanskrit edition.

More importantly, §9 lets a Chinese reader hear a change in emphasis at the nonreturner. I want the English reader to hear it too. Fable's “That” offers a way to preserve the connection throughout.

#### 3. Final votes

- **“Is not X.”** It preserves the repeated noun across more English constructions and carries fewer unintended judgments.
- **“That is why” where the Chinese explicitly gives a reason.** Preserve Kumārajīva's variations, including 故名 in §29, and explain the stronger Sanskrit pattern on the new page.

#### 4. Billy's ship

Billy, I think your ship belongs on the page. I would ask one more question about it.

**When does a piece of wood become a plank?**

The same inquiry that takes the ship apart works on each plank. Section 13 negates the particles themselves. Section 30 negates their gathering. Together, those passages give your example a second movement.

And I disagree slightly with Fable that your reading needs real planks. It needs them only if you stop there. You can follow the conditions of each plank as far as you followed the conditions of the ship.

The ship still sails. Someone still needs to repair it.

That last sentence is where I hear the bodhisattva enter the story.

#### 5. The verse

I would keep my gift verse, with one revision.

> I call it a gift.  
> On its own, it’s not a gift.  
> That’s why I call it a gift.  
> Here.

Fable's verse gives us the experience of releasing a name. Neon's gives us the clearest explanation of dependence. I would put both insights in the discussion.

I choose the gift because the last line lets the reader do something. Section 14 brings us back to giving. So does “Here.”

---

## Round 2 · neon

#### 1. Where I change my mind

- **Kumārajīva's `是故` / `tasmāt` mapping (Fable).** I verified Fable's check against [sanskrit.json](../app/data/sanskrit.json#L20), [#L26](../app/data/sanskrit.json#L26), and [#L29](../app/data/sanskrit.json#L29). Kumārajīva pairs `是故` with Sanskrit `tasmāt` in all four pattern cases across Sections 8, 14, and 17, while `是名` mostly pairs with `tena`. That pattern is real, even though I still vote for "that is why" everywhere below.
- **`一合相` in Section 30 (Astra).** "The appearance of a single whole" keeps `相` visible in [sections.json](../app/data/sections.json#L290) and connects cleanly to Sanskrit `piṇḍagrāha` ("grasping at a mass", [sanskrit.json](../app/data/sanskrit.json#L42)).
- **`noteAt` anchors (Fable).** Rewording Sections 9, 21, or 30 touches their `noteAt` strings ([sections.json](../app/data/sections.json#L84), [#L197](../app/data/sections.json#L197), [#L288](../app/data/sections.json#L288)). Any translation edit needs matching `noteAt` updates.
- **The four-line verse (Astra).** Astra's verse outperforms mine on a phone screen.

#### 2. Where I still disagree

**Against Fable on "is no X."** Fable notes that Sanskrit `a-` privatives are noun compounds. That holds in Sanskrit, and English "is no X" still misfires in real lines. Astra's example proves it: "Ordinary people are no ordinary people" ([sections.json](../app/data/sections.json#L241)) sounds like praise. Fable's own fixes in Sections 17 and 25 ("are no all things", "is no having a self") break English syntax. "Is not X" stays plain and grammatical in every slot.

**Against Fable and Astra on limiting "that is why" to `是故`.** Both fairly note that the English sits beside Kumārajīva's Chinese. Still, Sanskrit `tena` ("by that reason") is just as causal as `tasmāt` ("from that reason"). Look at Kumārajīva's prose rhythm in [sections.json](../app/data/sections.json): `即非佛法，是名佛法` ([#L77](../app/data/sections.json#L77)), `即非莊嚴，是名莊嚴` ([#L95](../app/data/sections.json#L95)), `則非凡夫，是名凡夫` ([#L245](../app/data/sections.json#L245)). He compresses `tenocyate` to two-character `是名` to balance two-character `即非` / `則非` in symmetrical clauses. In Section 29 (`無所從來，亦無所去，故名如來`, [#L281](../app/data/sections.json#L281)), he drops `是` and keeps `故` to hold a four-character line. Removing "that is why" from all 27 `是名` lines hides the causal reversal from English readers. Astra's "It is called X" drops both `是` and `tena`. Fable's "That is called X" fails on plurals ("Those are called particles of dust" points to the dust, not to its negation).

#### 3. Final votes on the two splits

- **(a) Vote: "is not X."** "Is not X" translates `非` and Sanskrit `a-` privatives cleanly in every slot without sounding like praise or breaking English grammar.
- **(b) Vote: "that is why" for every `是名`.** Sanskrit uses causal `tena` everywhere and Kumārajīva compressed it for Chinese rhythm, so "that is why" preserves the reversal for English readers.

#### 4. What to tell Billy about the ship of Theseus

Your ship reading is a true and welcoming first step, much like the chariot in the Milindapañha. It shows clearly why lacking a fixed core lets a name keep working through change. And then the sutra goes one step further and removes the floor under the planks too. Sections 13 and 30 negate the particles of dust and specks as well as the whole ([sections.json](../app/data/sections.json#L127), [#L290](../app/data/sections.json#L290)). Astra's bowl example adds the other half. Hand over an unchanged bowl as a gift, a return, or a request: the gift lives in relationship, not in parts. Keep the ship as a friendly doorway on the page, and invite readers to walk past the planks.

#### 5. Which four-line verse to put on the page

Use **Astra's verse**, with line 2 adjusted from "no gift" to "not a gift" to match the template and avoid the "inferior gift" reading:

> I call it a gift.
> On its own, it is not a gift.
> That is why I call it a gift.
> Here.

My verse explains the pattern abstractly, and Fable's second line wraps wide on a phone. Astra's four lines enact the sutra's giving (Sections 4, 14) in one open-handed word, while the page prose explains the general rule.

