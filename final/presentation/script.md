# BridgeFinder final video script

Slides: https://claude.ai/artifact/FyW9683uYNGWAU21cnU3D1 (12 slides, Illinois template)
App for the demo: https://evanlin23.github.io/cs470/app/

The video runs about 9.5 minutes. **Evan** covers the problem, the network analysis, the demo and the historical test. **Eric** covers user testing and the student study.

How to read this script:
- **EVAN:** and **ERIC:** mark who speaks.
- `▶ NEXT SLIDE` means click to the next slide at exactly that point.
- `SWITCH TO APP` and `SWITCH TO SLIDES` mean change which window is being recorded.
- *[Italic brackets]* are actions in the app. Do the action, then say the line under it.

---

## Before you hit record

1. **Slides:** open the deck, press Present, and stay on slide 1.
2. **App:** in a second browser window, open https://evanlin23.github.io/cs470/app/ and leave it on step 1 with the search box empty. Zoom the browser to about 125% (Ctrl/Cmd and +) so the text is readable in the video. Close every other tab.
3. **Recording:** record the whole screen (or both windows), so switching between the deck and the app is a single Alt-Tab / Cmd-Tab. Evan controls the mouse for the whole video.
4. **Practice the demo once.** Then refresh the app page so it starts clean on step 1.
5. Both speakers check their mic levels in a short test recording.

---

## Slide 1: Title (0:00–0:20)

**EVAN:** Hi, I'm Evan Lin.

**ERIC:** And I'm Eric Liu.

**EVAN:** Our project is BridgeFinder. It helps UIUC students find researchers outside the circle of people they already know, and it shows who could introduce them.

`▶ NEXT SLIDE (2: The problem)`

## Slide 2: The problem (0:20–1:15)

**EVAN:** Say you're a computer science student who's curious about crop science or public health. You probably know a professor or two in your own department. But UIUC has 2,574 professors across 110 departments, so you can't just browse. And searching for papers doesn't tell you who you could actually talk to.

So our users are undergrads and early grad students who want research experience but don't have many contacts outside their classes. Students who do research come out with clearer career plans, and work that combines distant fields is more likely to have a big impact. But the students who'd gain the most from a mentor in another field are the least likely to find one.

`▶ NEXT SLIDE (3: What exists already)`

## Slide 3: What exists already (1:15–2:10)

**EVAN:** Some tools cover parts of this. Illinois Experts and Google Scholar are great once you have a name, but they don't show how researchers are connected. ReferralWeb, from the late nineties, showed chains of people who could introduce you, which is the idea we borrow the most. But it needed you to already be in the network, and most students aren't. Connected Papers maps papers instead of people. And LinkedIn suggests people who share your connections.

*[Point at the blue BridgeFinder box at the bottom.]*

BridgeFinder is different in two ways. It starts from a professor you already know, so you don't need a profile of your own. And it only suggests people outside that professor's circle.

`▶ NEXT SLIDE (4: Course concept: brokerage)`

## Slide 4: Course concept: brokerage (2:10–2:55)

**EVAN:** That second point is the course concept the app rests on, which is brokerage. In class we saw that people who sit between groups, across structural holes, see ideas that neither group shares. A university is full of these holes. Two labs in different departments can work on related problems for years and never write a paper together.

*[Point at the left diagram.]*

LinkedIn's approach is triadic closure. If you and I share a friend, we'll probably meet anyway. That's accurate, but it keeps you inside your own circle.

*[Point at the right diagram.]*

So we do the opposite, and suggest people in a different group who still work on related topics, through a chain of brokers.

`▶ NEXT SLIDE (5: Finding the groups)`

## Slide 5: Finding the groups (2:55–3:40)

**EVAN:** We downloaded all 102,947 UIUC works in OpenAlex from 2015 to 2024 and built a co-authorship graph.

*[Point at the table.]*

We split the graph into communities with Louvain. In class we covered Girvan–Newman, so we tested both. Louvain found the best partition we tried, with a modularity of 0.88, in about two seconds. Girvan–Newman recomputes betweenness after every edge it removes, so it couldn't run on the full graph at all. On a group of just 200 authors it already took 19 seconds, and the whole graph would take months.

`▶ NEXT SLIDE (6: Choosing suggestions)`

## Slide 6: Choosing suggestions (3:40–4:20)

**EVAN:** A suggestion then has to be in a different community from the professor and at least three co-author steps away, so it never shares a co-author with them.

We rank those people with two parts. The first is topic overlap. The second is a bonus for the number of three-step routes to that person, which levels off so the first route counts the most. So the score asks two questions. Do they work on similar things? And is there a chain of people who could introduce you?

`▶ NEXT SLIDE (7: Demo)`

## Slide 7: Demo (4:20–7:05)

**EVAN:** Let me show you how this works in the app. There are three steps.

`SWITCH TO APP` (it should be on step 1, "Start with a professor you already know")

**EVAN:** Here's the app. It walks you through three steps, and steps two and three stay locked until you pick a professor. That came from testing, where one student clicked ahead and ended up in a nutrition scientist's network.

### Step 1: Pick a professor you know

*[Click the search box. Type **Gupta** slowly. The list narrows to Indranil Gupta.]*

**EVAN:** Step one is a professor I already know. Say I took Distributed Systems with Indranil Gupta. I'll search for him...

*[Click **Choose** on Indranil Gupta's row.]*

**EVAN:** ...and pick him. Notice the topics are short, like "Data storage". A tester said our old cards had "a lot of buzzwords", so we shortened them.

### Step 2: See who they connect to

*[The page changes to "Researchers outside Indranil Gupta's usual collaborators". Take your hand off the mouse for two seconds so viewers can see the list and the map.]*

**EVAN:** Step two. These are ten researchers outside Gupta's usual collaborators. Each row shows the person's main topic and how many topics they share with him.

*[Move the mouse over the map on the right, without clicking. Circle the navy dot, then a hollow dot, then an orange dot.]*

**EVAN:** On the right is the map. Gupta is navy. The hollow circles are people who could introduce you, and the suggestions are orange. Solid lines are real co-authorships, and dashed lines are suggested connections.

This is brokerage on the screen. Every orange person is in a different community from Gupta, and the hollow people in the middle are the brokers.

*[Hover over **Marc Snir**, the first row in the list. His route lights up on the map. Keep the mouse still.]*

**EVAN:** Gupta is the professor I know, and Marc Snir is someone I'd never have found on my own. When I hover over Snir, his route lights up, from Gupta through Kenton McHenry and William Gropp. Our first testers saw the whole campus graph and said it was unreadable, so now the map only shows the people on these routes.

### Step 3: Reach out

*[Click **Marc Snir**. His page opens.]*

**EVAN:** Step three. The page starts with why he was suggested. He shares data storage and databases with Gupta, and here are two of his papers, so I can decide for myself if he's relevant. We put this first because the route bonus is most of the score, so students need to be able to check the topic match.

*[Scroll down slowly to **"Who could introduce you"**.]*

**EVAN:** Below that is the introduction route, as a chain. Each pair in the chain wrote at least one paper together, and the page tells you that doesn't mean they know each other well. The tip says the easiest first step is just to ask Gupta.

*[Scroll to **"Reach out"**. Click **"Draft a note to Indranil Gupta"**. A draft opens.]*

**EVAN:** I can draft a note asking Gupta for an introduction.

*[Click **Close**. Click **"Draft an email to Marc Snir"**.]*

**EVAN:** Or, since two testers said a cold email felt easier, I can draft an email straight to Snir that mentions his paper. Nothing gets sent automatically. I just edit it and copy it.

*[Click **Close**. Scroll to the bottom and click **"How this suggestion was ranked"**.]*

**EVAN:** And the exact numbers are tucked behind this link, like his five three-step routes. Eric ran our user testing, so he'll explain where most of these design choices came from.

`SWITCH TO SLIDES` (still on slide 7)

`▶ NEXT SLIDE (8: Four rounds of feedback)`

## Slide 8: Four rounds of feedback (7:05–8:15)

**ERIC:** Thanks. We tested in four rounds.

In round one, four students used the app and told us where they got stuck. They didn't know to pick a researcher first, the map had too many nodes, and some labels were wrong. So we added instructions, cut the map down to the routes, and fixed the labels. In round two, six more students found it clear.

Round three was a one-minute study on phones. Eleven students rated suggestions, and one asked for a way to unselect a choice, so we added undo.

In round four, three students used the app on their own while the page logged their clicks. One gave it a perfect usability score. The other two found it cluttered, and said a cold email felt easier than an introduction. They also kept clicking people on the map, which didn't open anything back then.

That led to the redesign Evan just showed, with locked steps, clickable people on the map, shorter topics, and a direct email option. We ran out of time to test the redesign itself, so we don't know yet if it fixes those problems. Evan, did the ranking actually predict anything?

`▶ NEXT SLIDE (9: Does it predict new collaborations?)`

## Slide 9: Does it predict new collaborations? (8:15–8:55)

**EVAN:** To test the ranking, we hid the papers from 2020 to 2024 and checked which suggestions turned into real collaborations.

*[Point at the orange bar.]*

Among methods that rank the same distant people, ours did best, at 62 times random. It tied personalized PageRank, but our suggestions shared six times more topics with the professor.

*[Point at the "Triadic closure" box.]*

Triadic closure still predicts more than twice as many new collaborations. But when we ran our score on its nearby candidates, it almost matched. So the gap comes from looking far away. That's a trade we chose, since students can already find the nearby people. Eric, what did students think?

`▶ NEXT SLIDE (10: What students thought)`

## Slide 10: What students thought (8:55–9:35)

**ERIC:** In the one-minute study, 17 students rated suggestions without knowing which method made them. 51 percent of BridgeFinder's suggestions were both relevant and new to them, compared with 41 percent for triadic closure. That's the right direction, but it isn't significant.

Our midterm grader asked if suggestions with little topic overlap still feel relevant. They did, at least as often as the others. But 9 of the 17 wouldn't contact anyone, and the long-study usability score averaged 66, below our target of 80.

`▶ NEXT SLIDE (11: What we learned)`

## Slide 11: What we learned (9:35–9:55)

**ERIC:** So students liked BridgeFinder more for discovering new researchers than for the introduction routes. Next, we'd let students start from their own instructor, add a filter that our validation showed improves accuracy, and test the redesign with more students.

`▶ NEXT SLIDE (12: Thank you)`

## Slide 12: Thank you (9:55–10:00)

**ERIC:** Thanks for watching.

**EVAN:** Thanks!

*[Hold on this slide for two seconds, then stop recording.]*

---

## If you're running long

Cut these, in this order:
1. The "How this suggestion was ranked" click at the end of the demo (saves about 10 s).
2. The "Draft a note to Indranil Gupta" click. Only show the email to Snir (saves about 10 s).
3. On slide 2, the sentence "Students who do research come out with clearer career plans..." (saves about 10 s).

Don't cut anything from the demo's step 2. The rubric gives the demo 30% and looks for the course concept "doing real work in the app", and step 2 is where that happens.

## Delivery tips

- Glance at the script, don't read it word for word. The rubric grades a "planned conversation", not a reading of the report.
- During the demo, say what you're about to click before you click it, and pause after each click.
- If something in the app misbehaves, refresh the page and pick Gupta again. It takes 5 seconds.
