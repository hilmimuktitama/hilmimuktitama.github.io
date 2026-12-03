---
title: "“I’m Not Technical” Is Also Weaponized Incompetence"
description: "On program, project, and product managers who can't judge the work, accept mediocre output, and let deadlines lock them in."
pubDate: 2026-12-03T00:00:00+07:00
tags:
  - TPM
  - judgment
  - accountability
  - deadlines
  - product
  - project management
---

Two tickets are marked "done" on Thursday. One is finished. The other has a gap that nobody has seen yet, including the people who built it. Launch is Monday. You have five minutes, which is not enough to read the code.

What do you ask?

Most of the questions that come to mind first, such as "Is it really done?" and "Anything blocking?", will get the same answer for both tickets, because the people behind both believe it. I will come back to this puzzle later, with an answer you can test.

First, the claim I want to defend. **The less you can judge the work, the more your status report rewards worse work. Deadline pressure is the moment this gets locked in.** It happens without anyone lying, and without anyone being careless. It is a property of the situation, and the TPM sits at the center of it.

This essay is about the roles that collect the answers: technical program managers, project managers, and product managers. It is not about engineers. The lines between these roles keep blurring, and the mechanism I want to examine works the same way in all three. I will say "TPM" throughout. Read it as whichever seat you sit in.

For project managers, almost all of this applies unchanged. For product managers, it applies with a twist: the dodge sounds like "that's a technical decision," and you also own a domain your engineers cannot easily judge, which is why the questions in this essay should run both ways.

It starts with a sentence I hear from TPMs all the time: "I'm not technical."

I consider myself technical, and I have never been afraid to learn the systems my programs run on. But being technical does not mean every layer is readable. Some of it is genuinely hard: a consistency model, a query planner, a performance problem that only shows up under real traffic. And a crunch does not give you the weeks those layers deserve. Being technical does not remove that edge. It only moves it further out. So the sentence, in one form or another, applies to all of us, including the technical ones: "I'm not technical *enough for this part*."

That sentence has two meanings.

The first is an **honest gap**: "I don't understand this part yet. Help me understand what could go wrong." It opens a conversation.

The second is a **dodge**: "That's an engineering call." It closes one. Its job is to make sure the TPM never owns a risk decision. The popular name for this pattern is weaponized incompetence, where someone claims they cannot do a task so another person has to. It is usually a complaint about one person dodging another. Here the TPM aims it at their own role. Strategic incompetence may be the better phrase: the TPM claims an inability in order to avoid an uncomfortable duty, which is saying "I am not sure this is safe" in front of people who need it to be safe.

Many TPM roles really are hired and shaped to be "not technical enough." The job description says coordination, communication, and dates. Nobody asked you to read a stack trace. That gap is real, and it is not a moral failure. But the dodge is a choice, and the rest of this essay is about how that choice works.

## Fear of bluffing pushes you into relaying

Two questions decide most of what happens to a TPM under deadline pressure.

- **Can I judge this work?** Not "am I an expert," but "can I tell a sound answer from an unsound one in this area?"
- **Do I own the risk call?** Not "am I responsible in the org chart," but "when the risk is real, do I decide what to do about it?"

Cross them and you get four postures.

| | **I own the risk call** | **I do not own the risk call** |
|---|---|---|
| **I can judge the work** | **Investigator.** Owns the call, and uses judgment, either their own or borrowed on purpose. | **Abdicator.** Could judge, or could learn to, but says "that's an engineering call." |
| **I cannot judge the work** | **Bluffer.** Overrides with confidence they did not earn. | **Relay.** Passes messages in both directions. |

The **Relay** carries the engineer's "done" to the stakeholder and the stakeholder's date back to the engineer. This is what Dan Davies, in *The Unaccountability Machine* (2024), calls an accountability sink.[^1] A sink is a structure that absorbs responsibility so that no one holding the decision can be held to account. When something breaks, the Relay is the person standing nearest, so they absorb the blame. They never held the judgment. They carry the cost of a decision they did not make.

The **Bluffer** is the posture TPMs fear. It is the TPM who has read two blog posts and now tells the team how to fix the bug. Here is the part that took me a while to see: **the fear of becoming a Bluffer is what pushes many TPMs into becoming a Relay.** If you have watched a manager bluff, and you do not want to be that person, the safe-looking move is to say nothing about risk at all. Staying out of the technical conversation feels like humility. In practice it does not move you away from the Bluffer's box. It moves you sideways, into the Relay's.

The **Abdicator** is the one the title is about. The Abdicator can often close the gap, because the terms are learnable and the engineers are willing to explain. The Abdicator uses "I'm not technical" as a reason not to. This is the quadrant where the honest gap becomes a dodge, because the sentence stops being a starting point and becomes a place to stand.

The **Investigator** does not need to be an expert. The Investigator admits where the judgment is borrowed, and then borrows it deliberately: from a person, a test, a demo, or a good question. The Investigator is not a controller. Owning the risk picture does not mean auditing people.

Here is a small exercise. Think about your last crunch. Which box were you in at the start of the week, and which at the end? The drift, when it happens, tends to run toward the Relay in the bottom-right corner. Be honest, because nobody else is reading your answer.

## Your status report is a market for lemons

In 1970, George Akerlof published "The Market for 'Lemons'" in the *Quarterly Journal of Economics*.[^2] The paper uses used cars, but the mechanism applies to any case where one side cannot see quality. Here it is step by step, using a hypothetical.

Imagine a team where good work takes a bit more time than fast work. Good work means checking the unusual cases and writing a test that would catch a regression. Fast work covers the main path and moves on. Call them careful and quick.

**Step 1.** You cannot tell careful from quick by looking at the status. Both say "done" and both get a green mark.

**Step 2.** Since the reward is the same, the careful worker spends extra time for no visible return. The quick worker finishes earlier and looks more reliable.

**Step 3.** The careful worker adjusts. They cut a corner, or burn out, or move to a team where someone can see the difference. Careful work gets rarer, and average quality drops.

**Step 4.** Now each green mark is a little less reliable, but you still cannot tell which is which. The cycle repeats, and quality drifts toward whatever the buyer can detect.

Nobody in that loop lied. The structure produced the decline. **A TPM who cannot judge the work is the buyer who cannot tell.**

Here is the part I find most interesting. Economists did not stop at the diagnosis. They asked what makes lemons markets recover, and the answers are tools a TPM can use.

- **Signaling.** The side that knows quality can pay a cost that only good quality can afford. An engineer who volunteers "here is the test for the large-input case" is signaling. Ask for signals, and notice who offers them without being asked.
- **Screening.** The uninformed side designs a question or a menu that sorts the types. "What could still go wrong?" is a screening question. A careful person answers it quickly. A person who has not looked hesitates.
- **Inspection.** The buyer checks the goods directly. For a TPM, this is a **demo**. Seeing the component handle the awkward case yourself beats any status field.
- **Warranties.** The seller promises to bear the cost of failure. The TPM version is a **written acceptance note**: what was accepted, who accepted it, and when it will be revisited. A promise in writing changes how carefully people accept.
- **Third-party certifiers.** Think of an independent mechanic. A **trusted technical reviewer**, agreed before the crunch, plays this role.
- **Reputation.** Sellers who repeat the game have a reason to be honest. A **track record of estimates versus actuals**, kept simply, lets you see whose "done" has held up.

| Economics tool | What it does | TPM version |
|---|---|---|
| Inspection | Buyer checks the goods | Ask for a demo, not a status |
| Screening | Buyer asks a question that sorts the types | "What could still go wrong?" |
| Signaling | Seller shows costly proof | Notice who brings the test or the failure case unprompted |
| Warranty | Seller bears the cost of failure | Written acceptance note |
| Certifier | Independent party vouches | Trusted reviewer, named before the crunch |
| Reputation | Past behavior predicts future | Estimates versus actuals, kept per team |

If you cannot do any of that, you do what everyone does: you track what is easy to see. Tickets closed. Percent complete. Story points burned.

This is Goodhart's law, in the form most of us know: when a measure becomes a target, it ceases to be a good measure. People optimize the proxy, because the proxy is what gets rewarded. The tickets close. The product does not become sounder.

The result has a name: **watermelon reporting**. Green on the outside, red on the inside. Every individual status looks reasonable, and the whole picture is wrong. A TPM who cannot read the inside can produce watermelons for months without telling a single lie.

## Confidence is a cue, not evidence

In the early 1900s, a horse called Clever Hans became famous in Germany for apparently doing arithmetic. Asked to add two numbers, he would tap out the answer with his hoof. Crowds were convinced, and a commission in 1904 found no trickery. The psychologist Oskar Pfungst then tested the horse carefully, publishing his findings in 1907, and found something odd. Hans got the right answer only when the questioner knew it, and only when Hans could see the questioner. The horse was not doing arithmetic. He was reading small, unconscious movements in the questioner's posture and head as the count approached the right number. When the tension released, he stopped tapping.[^3]

The horse was not a fraud, and neither were the questioners.

Now notice who the horse is. A TPM who cannot judge the substance is in danger of becoming Hans: reading the person instead of the problem. They grade **confidence, fluency, and tone**, because those are readable. They are cues. They may or may not correlate with the thing underneath.

Picture one engineer who answers "Will it hold under load?" with "Yes, it's solid," quick and certain. Picture another who says, "I tested it up to a point. Past that I'm not sure, and I'd want to look at the queue," hesitant and a little awkward.

If you grade by delivery, the first one wins, and the second one sounds like trouble. If you grade by information, the second answer holds far more. It says where the evidence ends. The first says nothing about where it begins.

**Confident-and-wrong passes. Hesitant-and-careful fails.** Over several cycles, that is the same lemons spiral as before, now running on tone instead of on status fields.

Deadlines make this worse. Checking substance takes time and attention, and a deadline drains both. What is left is the quick read, and the quick read hears a confident answer as evidence.

There is a close cousin of this, usually called bikeshedding. A committee spends most of its time on a bike shed because everyone understands bike sheds, and almost no time on the reactor, which nobody feels qualified to question. Under pressure, a TPM past the edge of their depth does the same. They tighten the date. They add a check-in. They fix the report template. All of it is visible, and all of it looks like rigor. None of it touches the risk they could not read.

A useful self-test: **when a crunch starts, what do you push on first?** If it is always something you already understood, that is a cue.

## Deadlines make the dodge free

A TPM who sees this problem might expect to simply fix it. But the pressure that makes it matter also makes it hard to fix. Several forces stack up, and the first one is about incentives, not knowledge.

Under "ASAP," owning a risk call means you might be the person who says "not yet." Everyone in the room wants Monday. Saying "I am not sure this is safe" spends goodwill, invites the question "based on what?", and, if you cannot answer, exposes the very gap you were hoping nobody would notice.

Now compare the two versions of "I'm not technical" on that day. The honest gap costs something now: ten minutes, an awkward question, a visible admission in front of people who are already stressed. The dodge costs nothing now. Its cost arrives after launch, and it lands on someone else first: the customer, the on-call engineer, the team that inherits the cleanup. By the time it reaches you, it looks like bad luck.

That is the trap in one line: **the deadline makes the dodge free at the exact moment the risk is highest.** And once you take that deal, it gets harder to stop taking it.

Part of the reason is that skills you do not use decay. In 1983, Lisanne Bainbridge published "Ironies of Automation."[^4] Her argument concerned operators of automated plants. When a system runs itself and the human only monitors it, the human loses practice. Then the rare crisis comes, the automation fails, and the operator must step in. This is exactly the situation where the operator needs the skill, and exactly when they have the least of it. A TPM who always relays is that operator. The crunch is the crisis, and it is the moment you are least practiced.

Another part is that the quick fix eats the real fix. Peter Senge's *The Fifth Discipline* (1990) describes a pattern called **shifting the burden**.[^5] A quick fix relieves a symptom. The quick fix also weakens the fundamental fix, so the problem returns, and you reach for the quick fix again. Applied to the TPM:

```text
deadline pressure
      |
      v
I can't judge the work
      |
      v
I accept "done" at face value   <-- quick fix
      |
      v
mediocre work ships, issues surface late
      |
      v
next crunch is worse, no time to learn
      |
      +-----> back to: I can't judge the work

(the fundamental fix, building my own understanding,
 never gets time, so the loop never weakens)
```

Every crunch picks the quick fix, so every crunch leaves you as dependent as the last one. The quiet weeks you promised yourself for learning do not arrive, because the next deadline comes first.

The last part is that each accepted "cleanup" makes the next one normal. Safety researchers call this **normalization of deviance**: small departures from the standard are accepted one at a time, each acceptance becomes a precedent, and a warning sign slowly becomes ordinary. No single decision feels like the big one. For a TPM, the version is quiet. A "done, just needs some cleanup" passes once and nothing bad happens. The next one passes more easily. The standard moved, and nobody decided to move it.

I do not want to argue for perfection, though. Sometimes mediocre is right. Herbert Simon gave this a name, **satisficing**, in a 1956 paper: accepting an option that is good enough, instead of searching for the best.[^6] Real constraints make this rational. Sometimes the cost of delay exceeds the cost of the flaw. Shipping something mediocre on purpose can be exactly the right call.

So how do you tell deliberate satisficing from drift? Use this test:

> Can you state **what** you accepted, **what it costs**, **who decided**, and **when you will revisit it**?

If you can answer all four, it was a decision. If you cannot, it was drift, and the only thing that decided was the calendar.

## AI makes the second question cheap, and the dodge easier

AI cuts both ways here, and the two edges matter equally.

The upside first. The loop above depends on one assumption: there is no time to learn. AI weakens that assumption. A question that once needed an engineer's free hour now needs a minute.

Paste an error message and ask what category of problem it suggests. Paste a diagram and ask what each box does. Ask it to translate "idempotent retry" into plain words. [Bug Reports Build Technical Instinct](/articles/bug-reports-build-technical-instinct/) describes this use: asking AI to explain how a web app frontend talks to a backend gives you vocabulary, and vocabulary lets you hold a better conversation with the people who know the system. Before a stand-up, you can also ask it for failure questions about a feature: "what would break this, and how would we notice?" You then walk in with questions, not just a status sheet. The time you need to learn now fits inside a crunch.

Now the trap. AI is Clever Hans with unlimited stamina. It writes fluently and confidently whether it is right or wrong. [AI Is Non-Deterministic](/articles/ai-is-non-deterministic/) makes the point that fluent writing feels like knowledge, and that a model states a claim in the same rhythm whether it is grounded or invented. A TPM who grades confidence now has a tireless source of confident text.

Three things follow.

**It becomes a new dodge.** "The AI said it's fine" is "that's an engineering call" with a different speaker. It moves the risk decision to something that cannot be held to account. It is also a new accountability sink: the TPM relays the model's verdict, and the TPM absorbs the blame.

**Bainbridge's irony applies directly.** If the AI does the understanding, you do not practice it. Your own skill decays, and the crisis finds you with less judgment than before.

**It is a lemons market too.** AI output is another product whose quality you cannot inspect from the outside. [Read The Whole Thing](/articles/read-the-whole-thing/) puts it as a summary being a claim, not a receipt: the confident tone is a property of the writing, not a measurement of the output.

The way through is to use AI to climb toward evidence, not to skip it. Use it to generate questions, not verdicts. Ask it for ten ways a component could fail, then take the best three to a human. Ask it to explain a design, then ask the engineer whether the explanation is right. The model supplies the questions. The answers still come from people and from the system. If the only evidence is the model's own summary of itself, you have not verified anything.

The strongest move is to use checks that do not depend on anyone's fluency. [A Deterministic Linter for My AI Second Brain](/articles/a-deterministic-linter-for-my-ai-second-brain/) argues that the model proposes and a deterministic check verifies, because a bigger model will not remove structural errors that a rule can catch. In lemons-market terms, that is inspection and warranty at once. The check looks at the goods directly, and it returns the same answer every time, whoever is talking. If your team has tests, linters, or contract checks, they are the cheapest honest signal you own. Ask which of them cover the claim in front of you.

## Borrow judgment in the open

None of this means a TPM must verify everything personally. Nobody can. Much of what any of us knows rests on trusting people who know it better, and that trust is rational. A doctor trusts a lab. A TPM may trust an engineer's reading of a system.

So relying on engineers is not the failure. **The failure is relying on them without knowing you are doing it.** Once you know, you can ask how good the grounds for trust are.

The most useful tool I know for that is a ladder of questions. Not all questions are equally hard to bluff.

| Level | Type | Example | Why it works |
|---|---|---|---|
| 1 | Status | "Is it done?" | Cheap to answer, so it tells you little. Both tickets get a yes. |
| 2 | Mechanism | "Walk me through what happens when a user does X." | Requires a model of the system. Hard to fake for long. |
| 3 | Failure | "What could still go wrong? What breaks first?" | Requires having looked for problems. A person who has looked answers fast and specifically. |
| 4 | Evidence | "Show me. What test covers that?" | Moves from words to an artifact. |

A Level 1 answer takes one word. A Level 3 answer takes real knowledge of where the weak points are, and a person who has not looked has to invent it on the spot.

And you do not need expertise to climb. You do not need to evaluate the content of the answer. You only need to notice the **shape**: Is it specific? Does it name a thing you could check? Does it come with a boundary, such as "up to this much, past that I don't know"? Specific answers with boundaries are expensive to fabricate. Vague answers with certainty are cheap. That difference is available to anyone who is listening for it.

Some phrases are worth a second question. They show up often right before something breaks, and they are almost always innocent. People say them because they are busy, tired, or optimistic, and I say versions of them myself. Treat each one as a prompt for curiosity, never as an accusation.

| You hear | It might mean | Ask next |
|---|---|---|
| "Just needs some cleanup." | The cleanup is cosmetic. Or it includes the hard cases. | "What is in the cleanup list? Which item would hurt most if skipped?" |
| "It should work." | It has not been run in this situation. | "What have you actually run? What have you not run?" |
| "It's mostly done." | The remaining part is unknown, or larger than it looks. | "What is the remaining part, and how did you size it?" |
| "It works on my machine." / "It works in staging." | The environments differ in some way nobody listed. | "What is different between that and production?" |
| "That's an edge case." | The case is rare, or nobody checked how rare. | "How many users hit it? How would we notice if it happened?" |
| "We'll fix it in a follow-up." | A real plan exists, or the item will quietly die. | "Who owns the follow-up, and when? Is it on the board now?" |
| "It's complicated." | It is, or the person does not want to explain, or has not worked it out. | "What is the simplest case where it goes wrong?" |
| "Theoretically it could..." | It has not happened, and might. | "What would make it happen in practice?" |
| "It was decided to..." | Nobody wants to be named. | "Who decided? Can I talk with them?" |
| "The system handles that." | A specific mechanism exists, or nobody remembers which one. | "Which part of the system, and how does it handle it?" |
| "I asked an AI and it said it's fine." | Someone got a fluent answer. Nobody ran anything. | "What did you ask it, and what did you run to check the answer?" |

Now, back to the opening puzzle. Two tickets, both marked "done" on Thursday. One is finished, one has a gap nobody has seen. Five minutes.

A Level 1 question tells you nothing: both get a yes. A Level 2 question helps a little. But a Level 3 question, asked about both tickets in the same way, separates them quickly: **"What could still go wrong?"**

Here is why. For the finished ticket, someone has usually already asked that question, because that is how work becomes finished. The answer comes in a sentence: a specific case, the test that covers it, the rollback plan. For the other ticket, the honest answer is different, and usually just as quick once someone asks: "The main path is tested. Large accounts, not yet." Nobody hid anything. The gap was invisible because nobody had asked the question that reveals it. Even a pause, or "it should be fine," is information worth hearing.

Then ask Level 4: "Show me that case." The finished ticket has a test or a screen behind it. The other gets a clear next step before Monday instead of a surprise after it. Either way, you learned something in under five minutes, and nobody was accused of anything. That last part matters. It works as a team practice because every ticket gets the same question, and careful work becomes visible.

A few more habits fit inside a crunch. None of them needs a free week.

- **Demo over status.** "Show me the awkward case" beats a status field, and a demo is hard to give when the work is not finished. This is inspection from the lemons market.
- **A short pre-mortem.** This is Gary Klein's idea.[^7] The team imagines the project has failed, then writes down why. Imagining failure as a fact gives people permission to say what they were already worried about. You can run a compact version in fifteen minutes, which fits inside a crunch where a full design review would not.
- **One trusted reviewer, named before the crunch.** Choose the person whose technical read you trust, and agree you can ask them for ten minutes. Asking a stranger for help at the worst moment is much harder than asking a known person at a calm one.
- **The written acceptance note.** When you accept mediocre work deliberately, write it down: what was accepted, what it costs, who decided, when you will revisit it. One line in the program notes is enough. This is your warranty, and it is also the satisficing test, made into a habit.

Everything so far gathers judgment. At some point you have to spend it: say something in the room, often with less certainty than you would like. This is the moment the dodge exists to avoid. A simple structure helps, and it works for "ship it" as well as "not yet":

> 1. **What I can't judge myself:** "I can't evaluate the retry logic deeply enough in the time we have."
> 2. **Whose judgment I borrowed, and how:** "Our named reviewer walked me through the failure cases, and I saw the load test run."
> 3. **My call:** "I'm comfortable shipping Monday with the large-account path behind a flag."
> 4. **What would change my mind:** "If Friday's load test shows more errors than today's, I'll ask for one more day."

Each line has a job. The first is the honest gap, said out loud instead of used as cover. The second shows the grounds for trust, so others can challenge them. The third is the part the dodge never reaches. The fourth makes the call revisable without making it weak. Nothing in it pretends to expertise, so it is not a Bluffer's script. And it is the opposite of a Relay's, because there is a decision in it with a name attached.

## Curiosity is not interrogation

A ladder of questions and a list of phrases can be misused. A TPM who learns them can overcorrect. Some become Bluffers. Others become micromanagers: they audit every ticket and treat every "done" as suspect. That destroys trust, and it slows the team more than any mediocre work would. It is also bikeshedding again. Control lands where it is easy to apply, not where the risk is.

So here are the limits.

**Verify in proportion to risk, not to every task.** Climb the ladder where the blast radius is high: irreversible changes, customer-facing data, launch-critical paths. Let routine work run on trust. Andy Grove's idea of task-relevant maturity, from *High Output Management* (1983), is the model.[^8] How closely you engage depends on a person's experience with this specific task, not on their general competence or seniority. A senior engineer on unfamiliar ground and a junior engineer on familiar ground call for different check-ins.

**Align on intent, then step back.** Agree on the intent, the constraints, and what "done" means, then leave the "how" to the team. Most of the ladder works best before the work, when you define done together. Used afterward, it becomes an audit.

**Question the system, not the person.** "What breaks first?" is about the system. "Are you sure?" is about the person. The first comes from curiosity and shared ownership of risk. The second sounds like doubt. Engineers often want someone to ask the first kind, because a Level 3 question gives them permission to raise a worry they had been sitting on. This is what Amy Edmondson's work on psychological safety is about: people raise concerns when the team makes it safe to do so.[^9] It is also why the pre-mortem works.

**Trust is not the absence of questions.** Compare two versions of the same question:

| Interrogating | Curious |
|---|---|
| "Are you sure it's done?" | "What would you check first if this broke on Monday?" |
| "Why didn't you test that?" | "Which cases did the tests cover, and which are still open?" |
| "Prove it works." | "Can you show me the part you're least sure about?" |

The content is the same. The first column puts the person on trial. The second invites them to share what they know.

**Let the questions run both ways.** Invite the team to ask you the ladder questions about your own work: scope, dates, and dependencies. "What could make this date slip?" is a fair question for a TPM, and asking it of yourself first sets the tone.

Two tests keep you honest. After a conversation, does the engineer feel audited or helped? And are you asking because the risk is high, or because you are anxious? Anxiety is a poor reason to climb the ladder. It is a good reason to look at your own posture first.

## Try it on your next crunch

Four small exercises.

**Grade your last status report.** Open your last report before a release. For each green item, write down the highest ladder level you actually verified: 1 (someone said so), 2 (someone explained it), 3 (someone told me what would break it), 4 (I saw evidence). Count how many greens sit at Level 1. That count is how much of your report is borrowed trust you did not examine. You do not need to feel bad about the number. You need to know it.

**Ask one Level 3 question.** In your next stand-up, ask one person one Level 3 question about a green item. "What could still go wrong?" is enough. Do not argue with the answer. Just note its shape: quick or slow, specific or vague, bounded or certain. Do this a few times and you will start to hear the difference.

**Keep a skill-debt list.** Write down three things that confused you during your last crunch. Pick one. Before the next crunch, learn enough about it to ask the second question. The broader habit of learning what is unfamiliar is the subject of [Make the Effort to Understand Why](/articles/make-the-effort-to-understand-why/). The goal is not to become the engineer. It is to ask a question that gets a real answer.

**Audit one AI answer.** Take the last AI-written summary or risk list you relied on. Find one claim in it and trace it to a source you can open: a ticket, a test result, a person. If you cannot, mark that claim Level 1.

If you want a bar for how technical is enough, here is one I would defend for most TPMs in software work. You should be able to read an architecture diagram and say what each box does and what talks to what. You should be able to follow a request end to end, from a user action, through the services it touches, to the data that changes. You should be able to say what a test does and does not prove: a passing test shows that one condition behaves as written, and says nothing about the cases nobody wrote. And you should be able to tell a dependency from an assumption. A dependency is something you know another team must deliver. An assumption is something you hope is true. Treating one as the other is a quiet source of late surprises.

## The edge is where you start

Every technical person has an edge, the point where the system gets deeper than they can read in the time they have. Reaching it is not a failure. It means you went far enough to find it. When I reach mine, "I'm not technical enough for this part" is true, and I say it. What matters is what follows. If a question follows, the sentence was a starting point. If silence follows, it was a shield.

A shield protects exactly one person: the one holding it.

Depending on experts is rational. The expectation is that you know where you are leaning, and check where a fall would be expensive.

My job is not to know everything. My job is to own the risk picture, and I cannot own what I have decided not to understand.

So, back to Thursday. Two tickets, both done. You have five minutes. Remember one question: **what could still go wrong?**

## Source notes

[^1]: Dan Davies, *The Unaccountability Machine* (2024).

[^2]: George A. Akerlof, "The Market for 'Lemons': Quality Uncertainty and the Market Mechanism," *Quarterly Journal of Economics* 84, no. 3 (1970).

[^3]: Oskar Pfungst, *Clever Hans (The Horse of Mr. von Osten)*, German edition 1907, English translation 1911.

[^4]: Lisanne Bainbridge, "Ironies of Automation," *Automatica* 19, no. 6 (1983).

[^5]: Peter M. Senge, *The Fifth Discipline* (1990). See the "shifting the burden" archetype.

[^6]: Herbert A. Simon, "Rational Choice and the Structure of the Environment," *Psychological Review* 63, no. 2 (1956).

[^7]: Gary Klein, "Performing a Project Premortem," *Harvard Business Review* (September 2007).

[^8]: Andrew S. Grove, *High Output Management* (1983). See "task-relevant maturity."

[^9]: Amy Edmondson, "Psychological Safety and Learning Behavior in Work Teams," *Administrative Science Quarterly* 44, no. 2 (1999).
