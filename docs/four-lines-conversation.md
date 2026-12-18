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

---

# Round 3 (2026-12-18): Billie's new requests

Billie read the page and asked for more: share, not help; say which reader wrote the verse; link each listed thing to its line; a definition for tenocyate; a note on Section 17's difference; follow the Chinese throughout; make a tapped line blink where it lands; "Possible ways of reading"; Billie in the conversation; xyr reading of all who came before and come after; something visual and interactive; and Fable to think it all through. The brief (R3-BRIEF, not kept) gave Billie's words verbatim and Claude Opus 5.5's plan. Each reader answered alone.

Outcome: stable ids for the lines (Fable, Astra, Neon); keep the verse, and say its third line follows the Sanskrit (all three); hand-written canvas, not three.js (all three); Fable's scene of streams with no first point, Astra's connections that stay visible, everyone's names that open into their own sources; no ship widget (Fable and Astra; Neon would build it); the reading lets go of its own big picture (all three warned of a bigger self); title "Where do I end?" (Fable and Astra; Neon preferred "All who came before me"); 36 endings counted as 25 tenocyate, 9 tenocyante, 1 tenocyata and 1 tasmād ucyante; notes for Sections 9, 14, 17 and 21; English changes where two readers agreed or the Chinese is plain (Sections 6, 8, 9, 13, 14, 17, 21, 28); Section 16's number left open (Fable and Neon read 八百四千萬億 differently, and Astra asked to check it); Section 3's "holds on to" kept, because it carries Billie's margin phrase.

## Round 3 · fable

#### Round 3 · Fable

## 1. The plan

1. **Intro: agree.** Shorter: "…the four lines I want to spend time with and share with others." It echoes 為他人說.
2. **Which reader: change.** Astra wrote the verse (`docs/four-lines-conversation.md:401`). Neon gave it the present wording (`:440`). I chose it too (`:320`). Say all three.
3. **Inline links: agree, with stable keys (major).** `line-K` by position shifts when a line is added, and commit a6ecb14 added two. Give each item an `id`. Add a test that each `line` is found exactly once in its section's plain text.
4. **Blink: agree.** I believe `::highlight()` takes no CSS animation, so script has to toggle the highlight for the pulses. Match `trail.js:11` and leave that core copy unedited. The Range crosses drawer links in Sections 13 and 14. jsdom probably has no `CSS.highlights`, so test the range finder as a pure function. On reload, restore the saved place without a second jump.
5. **tenocyate: agree, fix two facts (major).**
   - I count 35, not 36, in 18 sections: 25 `tenocyate`, 9 `tenocyante`, 1 `tenocyata`. The page says 36 at `four-lines.json:10`.
   - "故 in a few places" is imprecise. 是故如來說 pairs with `tasmāt` (`sanskrit.json:26`, `:29`). `tenocyate` pairs with 是名, and with 故名 in Sections 9 and 29.
6. **Differences: agree on the place and the three quotes; all three match Vaidya** (`sanskrit.json:26`, `:29`, `:33`). **"Three" is incomplete (major).**
   - Section 9: the Sanskrit gives the name back to the arhat (`tenocyate - arhanniti`, `sanskrit.json:21`). The Chinese stops at 實無有法名阿羅漢 (`sections.json:86`).
   - Section 10: the Sanskrit closes the body twice (`:22`), the Chinese once.
   - Add a Section 9 note, or change the page to "for example in Sections 9 and 17".
7. See part 3.
8. **Agree.** Check tests that hold the old heading.
9. **Agree.** Also name the page's "I" once near the top. "This is the reading I brought" has no owner now.
10. **Change.** See part 2. Title: "Where do I end?" Place it after the ship, so "The sutra takes the planks too" answers both. Add the stars to that answer.
11. See part 4.

## 2. Billie's reading

**Relation.** It is the ship at the largest scale: I am made only of what is not me. It gives step 2 well. Step 3 needs one more thing: the name lives in use and relation, as in Astra's bowl.

**Fit.** Section 19's 因緣, Section 32's 有為法, and the reader's own questions (Section 1: "How far back can I follow that question?").

**Strain.**
- Sections 13 and 30 take the dust too. Stars, atoms and ancestors get no more standing than "me".
- "I am all of it" is a single whole, and Section 30 says a single whole is not a single whole. Billie's own note says it best: "What a wonderfully big idea of myself I have now" (`sections.json:296`).
- A singularity as the origin is a first plank. Section 6 warns against holding on to the negation too.

**Nearest ideas.** Dependent arising, and Nāgārjuna's verse already on the page. Thích Nhất Hạnh's interbeing: the self is made of non-self elements, from his commentary on this sutra (from memory; check before citing).

**Science fixes to the draft.**
- The early universe held gas, not dust. Dust needs stars first.
- Hydrogen was not made in stars (`practice.json:6` has it right).
- "The first cell" is not known; say "the earliest living cells".
- The singularity is a limit of the theory, not a place found.

**My version (about 220 words):**

> Here is another way I come to the four lines. It grows from three meditations.
>
> Start with blood. My DNA came from my two parents, and theirs from their parents, back past every name I know, to the earliest living cells. This body is also what I have eaten, drunk and breathed. Every atom in it was somewhere else first. Much of its hydrogen goes back to the first minutes of the universe. Its carbon, oxygen, calcium and iron were made in stars, and in the deaths of stars. Follow any of it back, and the trail runs to a hot, dense beginning.
>
> Then spirit. Most of my words and ideas reached me from someone else. Feelings do too: a stranger smiles, and something in me shifts. Even the thoughts that seem to start in me grow from all of this.
>
> Look for me apart from all of it, and nothing is left over. So I am not me. And all of it meets here, for now, so I can say "I". That is called me.
>
> Every thing and every idea can be looked at this way: the stars, the ancestors, and this big picture of myself too. And it moves on through me, to all who come after me.

## 3. The Chinese audit

The English follows Kumārajīva closely. Section 26's "Just so" and Section 32's six images are his, and the English keeps them. Four places lean elsewhere:

| Section | English | Chinese | Fix |
|---|---|---|---|
| 16 (`sections.json:150`), major | "eighty-four thousand million nayutas" | 八百四千萬億那由他; the Sanskrit has `caturaśīti`, 84 (`sanskrit.json:28`) | "eight hundred and four thousand…" |
| 6, 14 (`:55`, `:132`), minor | "the teaching's last five hundred years" | 後五百歲; "the teaching" is the Sanskrit's `saddharmavipralope` | "the last five hundred years" |
| 13 (`:123`), minor | "greater still" | 其福甚多; the Sanskrit has `bahutaraṃ` | "their merit would be very great" |
| 17 (`:159`), minor | "anyone who holds" | 若菩薩有 | "a bodhisattva who holds", as in Section 3 |

Softened, not Sanskrit (nits): Section 28 "have no need to" for 不應, and "without wavering" added to 得成於忍. Section 4 drops 於法. 微塵 is "particles" in 13 and "specks" in 30.

Each `en` edit touches `noteAt`, the plain-text hash, `four-lines.test.js`, the Library and the offline copy.

**Verse vote: keep it.** My round-2 reason holds (`:329`): the verse is Billie's echo, not a translation. "On its own" and "I call it" are in neither text. Billie's new preference moves me on one point: say beside the verse that line 3 follows the Sanskrit. If Billie wants the Chinese shape, line 3 becomes "That is called a gift." The choice is xyr taste.

## 4. The interactive parts

- **Vote: hand-written canvas.** `landscape.js` and `plates.js` are the precedent. The portable linker cannot follow a dynamic import, and about 700 KB is heavy for one scene. CSP is not a reason: three.js can be same-origin.
- **The scene has the strain from part 2.** Labelled shells and "one point far back" draw real planks and a first plank. "Points come back" reads as "it was me after all".
- **A better idea: a pattern in a stream.** Points flow in from every side, cross and flow out. Where they cross, a shape holds: me. No point stays. Tap an origin, and it opens into its own streams. The edge fades and has no last point. Step 2 shows only the streams. Step 3 shows the shape with the streams visible.
- **"Try it": yes, build it first.** It is the cheapest part and the closest to the practice. Let the reader type the whole phrase ("a cup", "my hand"). Say that nothing is stored.
- **Ship of planks: drop for now.** Three widgets thin the page, and the page calls the ship a first step.

## 5. Missing or risky on a phone

- Drag-to-turn fights the page scroll. Use `touch-action: pan-y`, or a slow turn with no drag.
- Canvas labels are invisible to screen readers. Keep the labels and the step text as real text.
- Cap the pixel ratio, and stop the loop off screen.
- The keyboard can cover the "Try it" lines. Put the lines above the box.
- Ten links in one sentence are small targets beside drawer and term underlines. Give them their own mark and enough line height.
- The page grows long. A short jump list at the top helps.
- Spelling: the brief says Billie, and the docs say Billy. Which one goes on the page?

## 6. Dissent

- The reading as drafted ends in a bigger self. I ask that it let go of the big picture too, in Billie's own Section 31 words.
- "Three notes" understates the differences (Section 9).
- I keep the verse's "That is why", against the general wish to follow the Chinese. I ask that the page say so beside the verse.
- One scene and one text box are enough for this page.

**Summary.** The plan is sound. The fixes that matter are the count (35), the 故 mapping, the Section 9 difference, stable line keys, the Section 16 number, and a scene with no first point. Nothing here was run in a browser or through the tests.

## Round 3 · astra

#### Four lines · Round 3 · Astra

## 1. The plan

1. **Agree.** “These are the four lines I want to spend time with and want to share with others.” Sharing leaves room for what comes back.

2. **Change.** “Astra (GPT-6.3 Astra, from OpenAI) wrote the first version of this verse. Fable and Neon chose it too.” All three revised the second line. Neon supplied the exact wording now on the page.

3. **Change.** Give each passage a permanent ID. Its position in a list can change. All 44 passages currently match their English exactly once. The ten links, in order, lead to §§8, 10, 13, 13, 13, 13, 18, 21, 25 and 30.

4. **Change.** Pulse the background gently. Keep the words visible. Keep the soft mark. Mark the exact words even in the fallback. The dust and world passages share a paragraph in §13.

5. **Change.** The definition is right. The count needs precision. I counted these forms in Vaidya.

   | Form | Count |
   |---|---:|
   | tenocyate | 25 |
   | tenocyante | 9 |
   | tenocyata (§10, line 11) | 1 |
   | tasmāducyante (§17, line 22) | 1 |

   Say “36 related endings in 18 sections.” Explain the plural and the alternative tasmāt. Correct my earlier account of §9 too. It has six tenocyate occurrences, including two for stream-entry and one for the arhat.

6. **Agree, with corrections.** Show all three comparisons. Give each a visible link beside the relevant English.

   - **§17, Sanskrit lines 27–30.** The proposed location and translation are right. The Sanskrit also gives Subhūti a reply before the extra sentence. Link to §21, where both texts restore the name of living beings.
   - **§14, line 18.** Preserve the Chinese spelling exactly. 忍辱波羅蜜，如來說非忍辱波羅蜜。是名忍辱波羅密。 The last character changes. Sanskrit says “The Tathāgata’s perfection of patience is itself not a perfection.”
   - **§21, line 4.** Sanskrit says “No thing called teaching the Dharma can be found.” Chinese restores the name. This difference concerns teaching. Both restore the name of living beings later.

   Another difference matters in §17, line 22. Sanskrit returns “all things are Buddha teachings.” Chinese returns simply 一切法, “all things.”

7. **Agree.** Follow Kumārajīva throughout the sutra. My audit follows below.

8. **Agree.** “Possible ways of reading” invites another reading.

9. **Change.** Begin with Billie. Xe asked the question, brought the ship and ancestors, shaped the English and challenged our answers. Name the three AI readers and Opus separately. Change “all the readers” elsewhere to “the three AI readers” where appropriate.

10. **Change.** Put “Where do I end?” immediately after the two ship readings. Billie has answered my question about the planks.

11. **Change.** Build the ancestors scene and the word exercise. Leave the ship illustration for later.

## 2. Billie's reading

The nearest practice I know is Thích Nhất Hạnh’s interbeing, especially [The Three Earth Touchings](https://plumvillage.org/key-practice-texts/the-three-earth-touchings).

Billie follows each condition into its own conditions. That meets the objection from §§13 and 30. Even the dust has a history.

My dissent concerns “So I am not me.” §17 denies a self in all things. §6 warns against grasping the denial. I can turn “I am everything” into another fixed identity. I can do the same with “I am nothing.”

And the future matters. Someone who comes after me can receive something I give today. §14 keeps that responsibility alive.

The science needs three corrections. Our [last common ancestor](https://www.nature.com/articles/s41559-024-02474-w) already had ancestors. [Hydrogen predates stars](https://science.nasa.gov/astrobiology/learning-resources/alp/are-we-really-made-of-star-stuff/). The Big Bang describes expansion throughout space. A [single starting point](https://lhea.gsfc.nasa.gov/archive/mather/faq/cosmology.html) is an inaccurate picture. The initial singularity remains uncertain.

### Where do I end?

> I am all who came before me.
>
> I start with blood. I inherited DNA from my parents. They inherited theirs from theirs. I can follow that thought back to ancestors who were single cells. I wonder what the first cells were like.
>
> Imagine a glass of water in my hand. I drink.
>
> When does the water become me?
>
> This body grows from water, minerals, proteins and other nutrients. Much of what I eat and drink was here when the Earth was young.
>
> Earlier generations of stars made the oxygen in that water. Some exploded and scattered what they had made. New stars and planets formed from gas and dust. Much of the hydrogen goes back to the first minutes after the Big Bang.
>
> And in spirit?
>
> Even the word “I” came to me from someone else. When they said it, who did they mean?
>
> Imagine a stranger smiles at me. Something in me changes. Even thoughts and feelings I call my own grow from things I might call “not me.”
>
> Can I find a separate me anywhere?
>
> I can ask this about anything. Even an idea.
>
> I am all who come after me.
>
> I smile at the next person I meet.
>
> Where does that smile end?

Link the three corresponding passages to `before`, `spiritual` and `after`.

## 3. Chinese audit

I compared all 32 sections. These are the additions and interpretive shifts I would change. Ordinary grammatical expansions are excluded. Agreement with Sanskrit alone cannot establish borrowing.

| § | English | Chinese | Proposed wording |
|---|---|---|---|
| 1 | near Śrāvastī | 舍衛國 | in the land of Śrāvastī |
| 1 | garden Anāthapiṇḍada gave | 給孤獨園 | Anāthapiṇḍada’s garden |
| 2 | How much he entrusts | 善付囑 | How well he entrusts |
| 3 | holds on to the notion | 有我相 | has the notion |
| 6, 14 | teaching’s last five hundred years | 後五百歲 | the later five hundred years |
| 6 | its denial | 非法 | what is not a teaching |
| 7 | its opposite | 非非法 | nor a nonteaching |
| 8 | calls it great merit | 說福德多 | says the merit is great |
| 11 | I couldn’t even count | 尚多無數 | even the rivers are countless |
| 14 | true appearance of things | 實相 | true appearance |
| 14 | eyes wide open | 有目 | eyes to see |
| 17 | can give rise | 當生 | are to give rise |
| 17 | nothing he could call | 無有法得 | nothing he attained as |
| 18 | beyond our grasp | 不可得 | cannot be obtained |
| 20, 26 | cannot see/recognize | 不應以 | do not look for … by |
| 21 | we can put into words | 無法可說 | there is no Dharma to teach |
| 24 | In each stands Mount Sumeru | 所有諸須彌山王 | all the Mount Sumerus |
| 25 | would hold to | 則有 | would have |
| 28 | without wavering | 得成於忍 | comes to acceptance |
| 28 | have no need to covet | 不應貪著 | let them neither covet nor cling |
| 30 | single whole | 一合相 | appearance of a single whole |
| 31 | can know | 應如是知 | are to know |

§§6 and 14 have explicit Sanskrit language about the teaching’s decline. §25 has Sanskrit ātmagrāha, grasping at self. These are the clearest parallels.

I would also verify §16’s numerical conversion of 八百四千萬億那由他 before retaining its precise English figure.

**Keep the gift verse.** Label it an original response to the sutra. “That is why” expresses our reading. “Here” performs the giving. Preserve Neon's dissent.

## 4. Interaction and phone reading

**Choose hand-written canvas.** Three.js adds little to this scene and complicates the offline copy.

Let readers tap an origin and discover its own conditions. Tap water to find hydrogen and oxygen. Tap a teacher to find another teacher. Let each path continue beyond the drawing.

I disagree with emptying the centre completely. That risks teaching disappearance. Keep the connections visible. Give the future its own movement when the reader reaches “Here.”

Keep the word exercise local and unsaved. Accept complete phrases such as “water,” “my hand” and “a cup.” Avoid inserting articles automatically.

Use real buttons and text. Preserve vertical scrolling, reduced motion, dark mode and Back navigation. Restore the open group and exact place. Test highlights across drawer links and wrapped lines.

My strongest recommendation is to let the reader follow a connection in either direction. That is what Billie adds to the ship.

## Round 3 · neon

Here is my round 3 review, grounded in the committed repository files. All code and text claims below are verified against the files unless marked as interpretation.

## 1. The plan

1. **Intro — Agree.** The new sentence matches Billie’s words and drops the helper frame that Section 3 questions.
2. **Which reader — Change (nit).** Astra wrote the verse in [four-lines-conversation.md](docs/four-lines-conversation.md#L180-L183), and revised line 2 to “not a gift” in round 2 after Fable and Neon proposed it ([#L324-L327](docs/four-lines-conversation.md#L324-L327), [#L401-L404](docs/four-lines-conversation.md#L401-L404)). Mention that round 2 edit briefly.
3. **Inline links (`#/p/N/line-K`) — Change (major).** Agree with linking each listed item inline, and fix three code issues:
   - **Unstable `K`:** Group order on [four-lines.json](app/data/four-lines.json#L16-L84) does not match text order. In Section 9, `line-1` (nonreturner) appears third in the text; in Section 8, `line-1` appears last. Order `K` by appearance in Section N, or use stable slugs.
   - **Direct loads miss data:** `needs(type, id)` in [reader.js](app/reader.js#L1741-L1760) drops `target` and skips `four-lines.json` on `#/p/N`. Pass `target` to `needs()` so direct visits load `four-lines`.
   - **Markup and ambiguity:** [markup.js](app/markup.js#L5) and [four-lines.test.js](tests/four-lines.test.js#L55) assume every `[[text|id]]` names a glossary entry. Add route-link support and update that test. Link “a body” to §10 (`非身`), “a world” to §13, and “living beings” to §21 (not §14, which stops at negation).
4. **Blink — Change (major).** Agree with the effect, and fix two technical defects in the plan:
   - **`::highlight()` does not run CSS animations.** CSS Custom Highlight API allows color, background, and text decoration, not `@keyframes`. Blinking a Custom Highlight requires a JS timer swapping highlight states, or temporary `<span>` wrappers (which animate in CSS without touching the source hash in [glossary.test.js](tests/glossary.test.js#L29-L41)).
   - **Split DOM nodes:** Six listed lines (§§9, 13, 14, 21, 23, 29) cross `<button class="term">` or `<a class="mark">` nodes. Late `settleTerms()` calls `node.replaceWith()` ([reader.js](app/reader.js#L326)) and invalidates a live `Range`. Build multi-node ranges across text nodes and re-apply after `settleTerms()`.
5. **`tenocyate` drawer — Change (major).** Agree with adding the drawer, and fix three verified bugs:
   - **Count is 35, not 36:** In [sanskrit.json](app/data/sanskrit.json#L20-L44), `tenocyate` / `tenocyante` / `tenocyata` occurs **35 times** in 18 sections. The 36th closure is **`tasmāducyante`** in Section 17 ([#L29](app/data/sanskrit.json#L29)). Fix both the drawer and [four-lines.json](app/data/four-lines.json#L10).
   - **`kind: "word"` fails tests without `zh`:** [glossary.test.js](tests/glossary.test.js#L76) requires `g.zh` for `word`. Adding `zh: "是名"` would inject `tenocyate` into Chinese chips ([reader.js](app/reader.js#L339)) and column highlights ([#L578](app/reader.js#L578)). Without `zh`, [terms.js](app/terms.js#L35-L38) skips `match`. Allow `g.zh || g.sa` in the test and scope by `zh` only when `g.zh` exists, or use `kind: "language"`.
   - **Reachability:** [glossary.test.js](tests/glossary.test.js#L80-L105) does not scan `four-lines.json`; add it.
6. **Where Chinese and Sanskrit differ — Change (minor).** Agree with `#/p/N/sanskrit` (preload `sanskrit` in `needs()`). Two text checks:
   - Section 14’s witness in [sections.json](app/data/sections.json#L136) reads `忍辱波羅蜜，如來說非忍辱波羅蜜。是名忍辱波羅密。` (period and final `密`, not `蜜`).
   - Section 17 is not the only Sanskrit-only naming-back: Vaidya also adds `tenocyate` in §9 (`arhanniti`, [sanskrit.json](app/data/sanskrit.json#L21)), §19 (`puṇyaskandha`, [#L31](app/data/sanskrit.json#L31)), and §32 (`saṃprakāśayediti`, [#L44](app/data/sanskrit.json#L44)), and doubles it in §10 ([#L22](app/data/sanskrit.json#L22)). Keep the three notes and phrase [four-lines.json](app/data/four-lines.json#L10) as examples.
7. **Chinese audit & verse — Agree with audit; keep the verse.** Details in Section 3.
8. **“Possible ways of reading” — Agree.** Fits Billie’s wording and Section 7.
9. **Billie in “Who talked this out” — Agree.** Credit Billie’s role clearly and keep the no-scholarly-review note.
10. **Billie’s reading — Change (minor).** Title it “All who came before me” to avoid duplicating the book subtitle “Where do I end?”. Fix the science and include “all who come after me” (missing from the plan’s draft body). Details in Section 2.
11. **Interactive parts — Change (major).** Agree on hand-written canvas over `three.js`; simplify the scene for phones. Details in Section 4.

## 2. Billie’s reading

**Relation to the pattern (interpretation).** Billie extends the ship reading from spatial parts to causal streams across time: DNA, food and atoms, stars, words, smiles, and what continues after xem. Look for an isolated “me” apart from these streams and nothing stays (`X is not X`); all of them meet here, so the word “I” works (`That is called X`).

**Fits:** Section 17 ([sections.json](app/data/sections.json#L163)) teaches all things have no self (`無我`). Sections 19 and 32 ([#L181](app/data/sections.json#L181), [#L308](app/data/sections.json#L308)) name causes and conditions (`因緣`, `有為法`). Section 27 ([#L263](app/data/sections.json#L263)) rejects utter extinction (`斷滅`), matching continuation.

**Strains:** Sections 13 and 30 ([#L127](app/data/sections.json#L127), [#L290](app/data/sections.json#L290)) negate the parts and the single whole (`一合相`), so stars, cells, and origins cannot serve as solid planks. Section 31’s own margin note ([#L296](app/data/sections.json#L296)) warns that “I am everyone before and after me” can inflate into a larger self (`我見`). Section 6 ([#L59](app/data/sections.json#L59)) warns against gripping the negation.

**Nearest tradition ideas:** Dependent arising (*pratītyasamutpāda*, e.g., *Saṃyutta Nikāya* 12; Nāgārjuna, *Mūlamadhyamakakārikā* 24.18); Huayan mutual interpenetration (from the *Avataṃsaka Sūtra* and Fazang); Thích Nhất Hạnh’s “interbeing” (*The Heart of Understanding*, 1988; *The Diamond That Cuts Through Illusion*, 1992) and continuation (*No Death, No Fear*, 2002, already cited in [practice.json](app/data/practice.json#L74)).

**Science fixes (verified):** Hydrogen formed minutes after the Big Bang, not in stars (already accurate in [practice.json](app/data/practice.json#L6)). Stars fuse heavier *elements* (not molecules), through both gentle stellar death and explosions. The early universe held hot plasma and gas, not dust. A Big Bang singularity is where general relativity’s equations hit a limit, not a proven point in space.

**Proposed reading (204 words):**

> Here is another way I come to the four lines. It grows from the meditations All who came before me, My spiritual ancestors and All who come after me.
>
> Start with blood and body. My DNA came from two biological parents, and theirs from theirs, back to the earliest cells of life. This body is also the water, air, minerals and nutrients I take in. Their atoms were part of other things back to the early Earth. The hydrogen formed minutes after the Big Bang, which our equations trace back to a hot, dense limit called a singularity. Heavier elements, like carbon, oxygen and calcium, were forged in earlier generations of stars that lived, died and exploded.
>
> Then spirit. Most of my words and ideas came from other people. Feelings travel too. Picture bumping into someone who smiles, and noticing a shift inside. Even thoughts and feelings that begin inside me grow from things I might call not me. And my atoms, words and actions continue into all who come after me.
>
> Look for a separate “me” apart from all of this, and nothing is left. No cell, star or idea stands alone either. So I am not me. And all of it meets here, so I can say “I”. That is called me. Every thing and every idea can be looked at this way.

## 3. Chinese audit (item 7) and vote on the verse

The sutra English in [sections.json](app/data/sections.json) already follows Kumārajīva’s Chinese at every major divergence from Vaidya’s Sanskrit. (Standard Sanskrit spellings for Indian names and terms are normal in translations of Kumārajīva.) Four minor spots in `en` and one in `voice` echo the Sanskrit or add outside the Chinese:

- **Minor — §§6 & 14 ([sections.json](app/data/sections.json#L55), [#L132](app/data/sections.json#L132)):** English adds “the teaching’s” to “last five hundred years” (echoing Sanskrit `saddharmavipralopa`, [sanskrit.json](app/data/sanskrit.json#L18), [#L26](app/data/sanskrit.json#L26)); §14 also drops `當來世`. Chinese: `後五百歲` / `若當來世，後五百歲`. Fix: “in the last five hundred years” (§6) and “in the age to come, in the last five hundred years” (§14).
- **Minor — §8 ([#L73](app/data/sections.json#L73)):** “calls it great merit.” Chinese: `是故如來說福德多` (no `名`; `多` is “much”, matching “much merit” above and §19). “Calls it” echoes Sanskrit’s naming clause ([#L20](app/data/sanskrit.json#L20)). Fix: “says the merit is much.”
- **Minor — §13 ([#L123](app/data/sections.json#L123)):** “their merit would be greater still.” Chinese: `其福甚多` (unlike `勝彼` in §§8, 11, 15, 32); comparative matches Sanskrit `bahutaram` ([#L25](app/data/sanskrit.json#L25)). Fix: “their merit would be very great.”
- **Minor — §16 ([#L150](app/data/sections.json#L150)):** “eighty-four thousand million nayutas.” Chinese: `八百四千萬億那由他` (`八百四` is 840, not Sanskrit `caturaśīti` 84, [#L28](app/data/sanskrit.json#L28)). Fix: render `八百四千萬億` directly (e.g., “eight hundred and forty million-million nayutas”) or note the unit shift.
- **Nit — §22 `voice` ([#L212](app/data/sections.json#L212)) and `glossary` ([glossary.json](app/data/glossary.json#L33)):** “and that is why it has the name.” Chinese §22 has `是名`, not `是故名`. Fix: “and so it is called that.”
- **Nit (non-Sanskrit drifts):** §9 drops `何以故？` four times ([#L82](app/data/sections.json#L82)); §17 turns `若菩薩` into “anyone” ([#L159](app/data/sections.json#L159)); §21 narrows `無法可說` to “we can put into words” ([#L195](app/data/sections.json#L195)).

**Vote on the verse: Keep “That is why I call it a gift.”** It is a new poem, not a translation. Kumārajīva himself writes explicit “that is why” (`是故名` / `故名`) in six sections. Changing line 3 to passive “That is called a gift” breaks the first-person rhythm right before “Here.”

## 4. Interactive parts

**Vote: Hand-written 2D canvas with 3D projection, not `three.js`.** [app/_headers](app/_headers#L2) forbids CDNs, and [portable.mjs](scripts/portable.mjs#L10-L53) inlines only static `export function|const` modules. Adding `three.js` (~700 KB) bloats the offline single-file HTML, adds WebGL battery and context-loss risks on Brave mobile, and adds zero visual gain for a dot cloud.

**Critique and better ideas:**
- **Particle scene:** 1,200 points with six labeled 3D shells will crowd a 360 px screen, and static glowing origins make “stars” and “ancestors” look solid while “me” empties. Use ~300 points in 4–5 clean streams (blood, earth/food, stars/early universe, words/smiles, plus a gentle outward drift for “all who come after me”). **Better twist:** let the reader tap any origin label so *that* origin dissolves into its own threads too, enacting Section 30.
- **“Try it”:** Keep it. Avoid forced `"a "` grammar breaks on `"water"`, `"my hand"`, or plurals: use `"I call it [X]. / On its own, it is not [X]..."` with 3–4 tap-to-fill preset chips (`a cup`, `this breath`, `my name`) and a 40-character cap.
- **SVG ship of planks:** Worth keeping (< 4 KB, zero animation loop). After every plank is replaced, offer one final button, “Look inside a plank”, splitting a plank into wood, rain, sun, and dust.

## 5. Risks for a phone reader

- **Scroll hijacking:** Set `touch-action: pan-y` on the canvas and rotate horizontally only, so vertical thumb scrolling works smoothly.
- **Viewport height:** Cap the canvas around 280–320 px so the canvas, four line buttons, and caption fit together without mid-tap scrolling.
- **Keyboard overlap:** Place the live four-line preview *above* the “Try it” input so the phone keyboard does not hide it.
- **Dense inline links:** Ten back-to-back links in one sentence cause thumb mis-taps at 360 px; add generous line-height or list them as spaced chips.
- **Offline and tests:** Guard `getContext('2d')` for jsdom ([reader.test.js](tests/reader.test.js)), follow [portable.mjs](scripts/portable.mjs#L10-L53) export rules, clear highlights on hashchange, and support dark mode via CSS variables.

## 6. Dissent

- **On Billie’s reading:** Tracing myself back to DNA, stars, and the Big Bang is a rich doorway, and it stays a half-step if origins look solid or “I” expands into a cosmic self. Name that limit directly beside the reading, just as “The sutra takes the planks too” answers the ship.
- **On `tenocyate`:** I still think dropping “why” in the sutra’s 27 `是名` lines flattens the reversal and strains plurals, and I respect Billie’s choice to follow Kumārajīva’s Chinese while giving `tenocyate` its own drawer and accurate count (35, plus 1 `tasmāducyante`).


---

# Round 4 (2026-12-18): the finished page, the scene and the ship

Billie asked for: Section 16's number as the Chinese has it; a reading of the finished page by Fable; the ship of planks to play with; the scene as a card of its own (lines on top, their words, the picture, a slider under it), a figure in outline after Leonardo, ungendered, with the cloud spilling past it; dozens of named things that fade in and out, with how each comes in; a slider further back, to the Earth, the Solar System, the galaxy, a cluster, the universe and the beginning; "That is why I call it me" running back to now; and at "Here.", body, speech and mind building the continuation. Billie also asked whether "On its own, it is not me" could follow the translation more closely, and invited push back. The brief (R4-BRIEF, not kept) gave the plan. Fable 5.2 (medium) and Gemini 4 Neon (xhigh, in Astra's seat while Astra's plan was capped) answered alone.

Outcome: line 2 is "It is not me." (Neon; Fable agreed with "What I call me is not me." and both wanted one shape on the page, so the verse and Try it changed too); the guard "On its own" carried moves into the step's words; Section 16 follows the Chinese as it stands (Fable's wording; Neon reads 八百四 as 840; both suggest a note, and both see a possible copying slip); the slider goes further out and so further back (both warned that a wider view is not an earlier time; the light from further away left it longer ago, so the stops hold both); the beginning is an even glow, hot and dense everywhere, not a point (both); no first point (Fable); the circle and the square at the first line only, faint (Fable; Neon would drop them); the arms a little lowered (Fable); mind from the chest, for 心 (both); "it is not a self that goes on, the acts go on" (both); every name also as text, with how it comes in in words (Fable); "osmosis" kept as Billie's simile, "a little like osmosis" (both noted it is water through a membrane); the ship kept, with twelve planks, worn and new planks told apart by more than colour, and a plank's makings credited to Thích Nhất Hạnh's sheet of paper (both).

## Round 4 · fable

I have read the brief and the files it names; here is the review.

# Round 4 review (Fable seat)

## 1. Section 16

- **English (minor):** Use "eight hundred and four thousand million million nayutas of buddhas". It keeps the Chinese word order, and it is hard to say aloud.
- **Confidence:** High for the word order. Low for any value: 億 often stands for koṭi, and a nayuta varies.
- **Hypothesis, about 70%:** Both texts carry the same 84. The Sanskrit is `caturaśīti…koṭiniyutaśatasahasrāṇi` (`sanskrit.json:28`), 84 hundred-thousands. 84 × 100,000 is 八百四十萬, one character from 八百四千萬. Xuanzang and Bodhiruci have 八十四 from my memory; check them on CBETA before the note cites them.
- **Note: yes.** A short, hedged `differs` note fits. The Sanskrit quote must include the sandhi: `caturaśītibuddhakoṭiniyutaśatasahasrāṇyabhūvan`.
- **Knock-ons:** `four-lines.json:273` says the question stays open. The current English is at `sections.json:166`. `npm run library` must run after the change.

## 2. Line 2

- **Agree (minor):** "What I call me is not me." is closer to 所言…即非, and it keeps "call" in all three lines.
- **One shape on the page: yes.** Change the verse and Try it too. All four sample words read well: "What I call my hand is not my hand."
- **The guard moves.** "On its own" stopped "is not" from sliding into "there is none" (`:273`). Put those words in the step's sentence: "Look for me on its own. Every point is passing through."
- **Provenance (major if missed):** `:6` and `:267` describe the old verse and the readers' three votes for it. Those paragraphs need new words, and Astra's authorship note needs care.

## 3. The scene

**Keep:** the body-shaped cloud that spills past its edge, the everyday names, no drag, and the return to now on line 3.

**Change:**

- **Major, science: the slider mixes two axes.** A wider view is not an earlier time. The Local Group and the observable universe are not dates. Earth and the Solar System formed about 0.03 billion years apart. Choose time, to match the reading at `:98`: now, earliest cells, Earth, older stars, the first minutes. Cut the Local Group; nothing of "me" comes from there.
- **Major, science: "a single point".** The beginning was hot and dense everywhere, not a point in space. Keep the page's own words (`:98`). Draw the last stop as an even glow, not a dot.
- **Major, teaching: a first point.** The current scene says "no point is a first one" (`where.js:2-3`). End the dial with "the trace goes on past what we can see".
- **Major, teaching: the measure of everything.** The Vitruvian circle and square, plus "centred on here at every scale", draw the bigger self that `:247` warns about. Show the circle and square only on line 1, very faint, and let them fade on line 2. Add one sentence at the widest stop: this whole is not a single whole (Section 30).
- **Major, teaching: "I build my continuation".** The sutra drops the notion of "someone who lives on". Let the actions go on, not a self: "What I do with body, words and mind goes out from here, and goes on." The practice's own line (`practice.json:70`) and the Section 16 note ("whether the contempt continues through me") say the same.
- **Minor: the link.** `PLACE` accepts `practice/remembrances`. The step's words go in through `textContent` (`where.js:87`), so the link needs the markup renderer or a place in the body.
- **Minor: mind at the head.** This edition often says "heart" for 心. Lights from the chest, or from the whole figure, fit it more closely.
- **Minor: osmosis.** Osmosis is water through a membrane. "Some of it rubs off on us" is true without it.
- **Minor: "No point stays".** Some atoms stay for life (tooth enamel, the eye's lens). Say "almost none", or keep the points as points.
- **Major, access: names on canvas.** Dozens of fading canvas names lose the text fallback, the screen-reader path and the reduced-motion state that the buttons give now (`where.js:65-72`, `:95`). Add a `<details>` list of every name, grouped by how it comes in. Show each name with its way in as words ("a song · heard"), not as a color only. Add "born with" for parents.
- **Minor: following a name back.** The plan drops it, along with the eight careful sentences. The time dial can carry those sentences at its stops.
- **Minor: the figure.** One pose, arms a little lowered, no hair or hip cues. A T-pose can read as a cross.
- **Minor: one state rule.** The dial belongs to line 2. A tap on any line sets the dial to now.

## 4. The ship

Keep it; it is the clearest widget in the plan.

- **Minor:** 24 single taps is long. Use about 12 planks, or add "Replace the rest" after three taps.
- **Minor:** The counter needs a polite live region.
- **Minor:** Mark old planks by a pattern, not only a color.
- **Minor:** "Look inside a plank" repeats the reading at `:211`. Keep it to one line and link there. Credit Thích Nhất Hạnh: his sheet of paper is the model for this list.
- **Minor:** End with the ship whole: "And the ship still sails."
- **Nit:** Name Hobbes as the source of the second ship.

## 5. Worse for a phone reader

- **Major: height.** Four line buttons, the words, a near-square picture and a slider come to about 640 px. That is a full phone screen, and it undoes the sticky and fixed-caption fixes from `91e7102`. Test at 360 × 640.
- **Major: the slider and the edge.** A sideways drag near the screen edge can trigger the browser's Back swipe. Use a native range with five stops, `aria-valuetext` and wide side margins, or two buttons.
- **Minor: reading speed.** Hold each name for 3 seconds or more, with at most 5 visible. Canvas text ignores the reader's font size.
- **Minor: live region.** Announce a new stop, not each slider movement.

## Summary

Items 1, 2 and 4 are sound with small changes. The scene has six major items: the mixed dial, the single point, the first point, the centred self, "my continuation" and the canvas-only names. I suggest building the scene in two slices: the figure, names and "Here" first, then the dial.

## Round 4 · neon

### 1. Section 16's number (`major`)

Use **"eight hundred and forty million billion nayutas of buddhas"** instead of the plan's `"eight hundred and four thousand million million nayutas of buddhas"`. Add a `differs` note to Section 16.

- **Verified facts:** [sections.json](app/data/sections.json#L166-L170) has `八百四千萬億那由他諸佛`, rendered as `"eighty-four thousand million nayutas of buddhas"`. [sanskrit.json](app/data/sanskrit.json#L28) has `caturaśītibuddhakoṭiniyutaśatasahasrāṇyabhūvan` (84 × koṭi × nayuta × hundred-thousand). Sections 9, 14, 17, and 21 already explain Chinese–Sanskrit differences with `differs` panels ([sections.json](app/data/sections.json#L87-L94)).
- **Why the plan misses:** In Chinese, `八百四` without a zero marker usually abbreviates 840 (`八百四十`), not 804, and keeps the Buddhist 8-4 motif. Also, `千萬` is 10^7 and `億` is 10^5, 10^7 (koṭi), or 10^8. `"thousand million million"` mismatches those units and repeats `"million"`. Short-scale `"million billion"` (10^15) matches `千萬` (10^7) × `億` (10^8).
- **Confidence (low, ~40–50%; philological hypothesis):** `八百四千` breaks Chinese numeral order (`百` before `千`). This sequence may reflect an early transposition of `八千四百萬` (84 million) or `八十四百千萬` (matching Sanskrit 84 and `śatasahasra`).
- **Action:** Quote both texts in Section 16's `differs` panel and state the ambiguity. Update [four-lines.json](app/data/four-lines.json#L273), run `npm run library` ([CLAUDE.md](CLAUDE.md#L27-L28)), and check the plain-text hash ([CLAUDE.md](CLAUDE.md#L138)).

### 2. Line-2 wording (`major`)

Push back on `"What I call me is not me."` Use **`"It is not me."`** instead, and keep one shape across the page.

- **Why the plan repeats itself:** In Section 17 ([sections.json](app/data/sections.json#L175)), `"what are called all things"` is step 1 and `"are not all things"` is step 2 in one sentence. Here, line 1 (`"I call it me."`) already states step 1. `"What I call me is not me."` repeats `"I call"` on three consecutive lines and leaves `"it"` unclear in line 3.
- **Why `"It is not me."` fits:** `"It is not me."` drops the added gloss `"On its own,"` and matches the bare turn of `即非`. The text under the verse ([four-lines.json](app/data/four-lines.json#L6)) and the scene text explain why.
- **Verse and `"Try it"`:** Update line 2 in the gift verse ([four-lines.json](app/data/four-lines.json#L3)), the scene ([four-lines.json](app/data/four-lines.json#L107)), and `"Try it"` ([four-lines.json](app/data/four-lines.json#L289)). `"What I call {x} is not {x}."` sounds strained with `"this cup"` and `"this breath"` ([four-lines.json](app/data/four-lines.json#L280-L286)). `"It is not {x}."` fits every ready word. Update the attribution note in [four-lines.json](app/data/four-lines.json#L6) if the gift verse changes.

### 3. The "Where do I end?" scene (`major`)

Keep the self-contained card, 2D canvas without drag-to-turn, spilling point cloud, and everyday names. Change five parts.

- **Fix the slider's space/time clash (`major`, science):** The middle stops (`Earth → Solar System → Milky Way → Local Group → observable universe`) zoom outward in space. `"The beginning"` reverses into a dense past. Earth and the Solar System also formed together (~4.5–4.6 Ga), and the Milky Way (~13.6 Ga) predates the Local Group's assembly. Cut `"toward a single point"`. Cosmology describes a hot, dense early state everywhere, not one dot in empty space. Keep [four-lines.json](app/data/four-lines.json#L98): `"a hot, dense beginning, where its equations stop working."` Keep the zoom monotonic in space. End at the observable horizon, where light arrives from that early state ~13.8 billion years ago.
- **Cut `"osmosis"` (`minor`, science):** Osmosis is water crossing a semipermeable membrane. Say `"some rubs off on us"` or `"some stays in our habits"`.
- **Simplify the figure (`minor`, design):** Drop the Vitruvian circle and square. They evoke idealized male proportion and clutter a narrow canvas. Draw one gentle, ungendered standing outline.
- **Refine Step 4 (`minor`, teaching):** `"I build my continuation"` and `"all I truly own"` ([practice.json](app/data/practice.json#L70)) risk re-introducing a fixed owner right after `"It is not me"` ([four-lines.json](app/data/four-lines.json#L247)). Say that actions of body, speech, and mind continue in others without belonging to a fixed self. Keep the `[[The Five Remembrances|practice/remembrances]]` link. Radiate mind traces from the chest/heart to match `心` ([sections.json](app/data/sections.json#L15)), not only the head.
- **Render links safely (`major`, verified code):** [where.js](app/where.js#L87) sets `say.textContent`, so `[[...|practice/remembrances]]` prints raw brackets. Parse markup with [markup.js](app/markup.js#L11) and DOM nodes. Under `prefers-reduced-motion` ([where.js](app/where.js#L286)), show static labels and jump Step 3 straight to `now`.

### 4. The ship of planks widget (`major`)

Keep the inline SVG ship and `"Look inside a plank"`. That button connects `"A ship of planks"` ([four-lines.json](app/data/four-lines.json#L90-L95)) to `"The sutra takes the planks too"` ([four-lines.json](app/data/four-lines.json#L210-L212)).

- **Cut 24 planks to 8–12 (`major`, UX):** Twenty-four taps on a phone tire readers before Hobbes's second ship or `"Look inside a plank"`. Add a `"Replace all"` button. Keep `"Look inside a plank"` usable at any step.
- **Keep two ships clear (`minor`):** Side-by-side 24-plank SVGs shrink past legibility on a 360px screen. Eight to twelve planks stay clear when stacked or paired. Mark old and new planks with stroke or pattern, not color alone ([book.css](app/book.css#L1870)).

### 5. Phone-reader hazards

- **`major` — Sticky canvas bug ([book.css](app/book.css#L1795-L1799)):** `.where-scene .where-canvas` sets `position: sticky; inset: 0 auto auto;` with a duplicate `z-index`. Below the controls, sticky positioning covers the slider on scroll. Set `position: static; inset: auto;` while overriding bare `canvas` ([book.css](app/book.css#L122), [book.css](app/book.css#L710)).
- **`major` — Card overflows one screen ([book.css](app/book.css#L1804-L1836)):** Title (~36px), four 44px buttons (≥176px), `where-say` (`min-height: 4lh`, ~120px), a 4:3 canvas (~268px), and a slider (~75px) reach ~675–720px. That height overflows Brave on a phone. Keep `where-say` to 2–3 lines and shorten canvas aspect (about `3/2`, capped at `38svh`).
- **`major` — Slider edge-swipe clash:** A full-width `<input type="range">` triggers mobile Back/Forward swipes near screen edges. Add ≥20px side inset and a 44px touch height.
- **`minor` — Crowded canvas labels ([where.js](app/where.js#L241)):** Adding intake-channel words to 12px floating names crowds a 360px canvas. Draw 3–4 short names at ≥13px with a `--paper` halo, and encode the channel by position.
- **`nit` — Duplicate heading and tests:** Avoid repeating the `"Where do I end?"` `h3` ([four-lines.json](app/data/four-lines.json#L97)) inside the card. Update [four-lines.test.js](tests/four-lines.test.js#L93-L100) and [reader.test.js](tests/reader.test.js#L1627-L1635) when `.where-name` buttons change.
