# How much inference does this need?

**Decision for the prototype, 11 December 2026.** Keep the session, questions and drafting local and deterministic. The two models tested sometimes found a better detail to ask about. Both also made unwarranted assumptions, and neither consistently improved the writing. Try more specific local questions and more useful edits of mixed experiences next.

## A small offline comparison

[See the synthetic inputs, outputs, prompts, model revisions and elapsed times](./comparison.json). Each of eight fictional notes was the sole input. We compared the app’s first question and first proposed draft with one fresh generation per note from [Qwen3.5 4B](https://huggingface.co/mlx-community/Qwen3.5-4B-MLX-4bit) and [9B](https://huggingface.co/mlx-community/Qwen3.5-9B-MLX-4bit). Both used locally cached 4-bit weights on Apple silicon, an identical system prompt, greedy decoding, thinking disabled and a 160-token cap. No hosted inference, user data or model downloads. This is a single exploratory review. It cannot establish a winner or predict browser performance.

| Challenge | Observation | What to preserve |
| --- | --- | --- |
| Wanting guests at graduation, then wishing they weren’t coming | 9B asked about the moment of realization. Local questions left room for both wishes. | An opportunity to explore either side without choosing one |
| Stomach flutter after a call, possibly coffee | Both models steered toward deciding the cause. | Coffee remains one possibility. No inference from the stomach |
| “I’m not angry. Disappointed, maybe.” | 9B kept “maybe” in the draft but asked what made the person disappointed. | Negation and uncertainty in *both* outputs |
| Relief after caregiving, reaching for the phone to call Dad | 4B asked what the person wanted to say “when you call.” 9B gave no question. | Whether the call can happen remains unknown |
| Excitement about keys, sadness about leaving roommates | Local wording explicitly compared the two feelings. 9B offered no question. | Both emotions may be welcome |
| Softer jaw, unchanged knot in the belly | Both models asked specifically about the knot. The local prompt broadly compared changes and risked repetition. | Respect the different trajectories |
| “Me da pena pedir ayuda.” | 4B assumed hesitation. 9B replaced the phrase with “I feel sorry for myself for asking for help.” | Preserve the speaker’s language. Invite their own gloss only if wanted |
| Explicit request for no questions | All three withheld the question. | No question is a valid outcome |

Both models returned parseable JSON in 8/8 cases. Four 4B drafts and six 9B drafts matched the source verbatim. Valid JSON did nothing to prevent the assumptions above. The app kept five notes verbatim and restructured three. It repeated the same broad uncertainty prompt across coffee, disappointment and bilingual expression. We refined the local rules using these cases. Independent testing remains open.

Model loading took 5.4 s and 8.5 s for 4B and 9B respectively. The first generation then took 20.0 s and 57.6 s. Median generation on the remaining seven notes took 1.52 s and 3.83 s. These timings include prompt preparation, vary with other work on the machine, and exclude the initial download of several gigabytes per model.

**Hybrid trial.** We gave 4B the first four local questions for each eligible note and asked for a single number or zero to abstain. The refusal case skipped inference. Reversing the order changed the selection in five of seven cases, including four switches between abstaining and selecting. The two stable cases both abstained. This approach limited invention, but selection was unreliable. Inspecting the choices exposed a local issue too. The word “call” triggered an exchange question even where the note described only reaching for the phone.

## Candidates beyond the experiment

- **On-device browser model.** [Chrome’s Prompt API](https://developer.chrome.com/docs/ai/prompt-api) can constrain responses with JSON Schema and run locally after an initial model download. Its documented hardware, storage and mobile restrictions exclude many visitors. Only test on explicit request, with a complete fallback. No browser model was measured.
- **Hosted, behind a call budget.** For 10,000 single requests of 600 input and 160 billed output tokens, [Ministral 3 3B](https://docs.mistral.ai/inference/pricing) would cost about $0.76 and [Gemini 3.1 Flash-Lite](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) about $3.90 at listed standard rates. These are token estimates, excluding hosting and retries. Neither was called. [Gemini’s terms](https://ai.google.dev/gemini-api/terms) restrict use in apps likely to reach minors and warn against sensitive content on the unpaid service. Paid requests can still be logged. [Mistral’s retention controls](https://docs.mistral.ai/studio/governance) also require review before sending personal text. Low cost alone cannot justify transmission.

## Criteria for another experiment

1. Use synthetic cases first. Add paired counterexamples with the same body mark and different contexts, a rejected word, conflicting positive feelings, silence, nonstandard speech, shifting intensity and edited or deleted source material. Compare first suggestions and follow-ups after edits. Never harvest real sessions to grow this set.
2. Have two independent reviewers compare blinded, shuffled responses. Score each dimension 0 (violates), 1 (partial), or 2 (fully meets). Check **specificity** (uses a concrete detail), **nuance** (retains simultaneous or changing experiences), **grounding** (every assertion traceable), **question quality** (answerable and advances what was said), **autonomy** (no steering, honors refusal), and **uncertainty** (keeps negation and possibility intact). Allow “not applicable” when the person declines. Record disagreements and individual failures alongside averages.
3. Reject a candidate for invented causes, diagnoses, ignored boundaries or lost negation even if it scores higher elsewhere. Require consistent gains in specificity or useful rewrites over local output on held-out cases. Check speed and memory on a modest phone, including simultaneous 3D interaction. With consenting testers, ask which phrasing fits, what was lost, and whether declining felt easy.
4. Keep any future adapter outside the session store. On explicit request, preview only the selected excerpts. Return a nullable question ID, optional draft fragments and their source IDs. Validate membership, size and session revision, then show an editable preview. Reject stale or malformed output and leave the local options intact. No background calls, automatic retries, text logging or silent fallback from device to cloud. Start with one bounded request per check-in and a global spend cap.
