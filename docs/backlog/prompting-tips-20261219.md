From: session discussion (2026-12-18/19) on Lauren Tan (Grok Bot) and Thariq Shihipar (OpenAI) coaching xQc on prompting, live on his stream on 13 Dec 2026. Independent of other items.

# Add prompting tips from the xQc stream

**Why:** two of their tips aren't in asdlc yet, and both are cheap to add. The rest is already covered.

**Their tips, and where asdlc stands:**

| Tip | Who | asdlc today |
|---|---|---|
| Detailed spec, mock up the main flows, then build piece by piece | Thariq | Covered: steps 1–4 |
| Ask for 3–5 rough prototypes when the direction is unclear | Lauren | Partly: stack gets 2–3 options, UI gets 2–4 mockups. Nothing for non-UI work |
| Don't split everything across parallel agents; it can slow you down | Lauren | Covered: step 3 runs in parallel only when there's no dependency |
| Build the fun or core part first, polish later | Lauren | Covered: scope control builds the first feature and parks the rest |
| Keep a "bible" every session reads | Lauren | Covered: the plan file in `docs/plans/` |
| **Give references** (images, examples) so the AI doesn't have to connect too many dots | Lauren (her first tip) | **Gap:** nothing in the plan or Developer brief asks for them |
| **Say what you don't know**: "I don't know the terms, tell me the words to use" | Lauren | **Gap:** step 0 stress-tests a requirement, but doesn't help when the Human can't describe it |
| Show bugs with a screen recording or numbered screenshots | Video | Not core; fits `other-ui-platforms-20261218.md` |

**Idea:**
1. **References.** Add a short "References" line to the step 1 plan: screenshots, similar code in the repo, example sites or apps. Pass them into the Developer brief (`dev-workflow` step 3 and `agents/section-implementer.md`).
2. **Name it for me.** One line in step 0: if the Human's wording is vague, offer the right terms with 2–3 concrete examples, then ask which they mean.
3. *(Optional)* **Rough options for non-UI work.** When the direction is unclear, offer 2–3 rough approaches before planning. Probably overlaps "flag and recommend", so may not be needed.

**Open points:**
- Does "References" belong in every plan, or only UI and new-project plans?
- Is item 3 worth a line, or is "flag and recommend" enough?
- **Credit the source when this ships.** Name Lauren Tan (@poteto) and Thariq Shihipar in the README (e.g. a short "Ideas from" or credits section) and in the plan, with links. It gives credit and shows where the ideas come from.

**Sources:**
- [Nine ways to work with AI, from a game-making stream (devstarsj)](https://devstarsj.github.io/ai/2026/12/16/nine-ways-to-work-with-ai-from-game-making-en/)
- [OpenAI, Grok Bot engineers went live with xQc (FourWeekMBA)](https://fourweekmba.com/ai-openai-grok-bot-engineers-went-live-with-xqc-post-hit-1-8m/)
- Video: "xQc asks Grok & ChatGPT Employees if their Jobs are in DANGER because of AI" — https://youtu.be/vel3iLiGhyc
