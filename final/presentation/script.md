# BridgeFinder final video script

Slides: https://claude.ai/artifact/FyW9683uYNGWAU21cnU3D1 (Illinois template, speaker notes on every slide). The slide sources are in `deck/`.

Ten minutes, two speakers. Evan covers the problem, the network analysis, the demo and the historical test. Eric covers the user testing and the student study. Times are targets. The spoken parts add up to about 1,300 words, about nine minutes at a relaxed pace, which leaves room to pause during the demo.

Record the demo live from the app at https://evanlin23.github.io/cs470/app/ (live now) (or run `python3 -m http.server` in `prototype/web` and open http://localhost:8000). Before recording, zoom the browser to about 125% so the text reads at video resolution. Close other tabs.

| # | Slide | Speaker | Time |
|---|---|---|---|
| 1 | Title | Evan | 0:00–0:20 |
| 2 | The problem | Evan | 0:20–1:15 |
| 3 | What exists already | Evan | 1:15–2:10 |
| 4 | Our course concept: brokerage | Evan | 2:10–2:55 |
| 5 | Finding the groups | Evan | 2:55–3:40 |
| 6 | Choosing suggestions | Evan | 3:40–4:20 |
| 7 | Demo (screen recording) | Evan | 4:20–7:05 |
| 8 | Four rounds of feedback | Eric | 7:05–8:15 |
| 9 | Does it predict collaborations? | Evan | 8:15–8:55 |
| 10 | What students thought | Eric | 8:55–9:35 |
| 11 | What we learned | Eric | 9:35–10:00 |

---

## 1. Title (Evan, 0:00–0:20)

Hi, I'm Evan Lin, and this is Eric Liu. Our project is BridgeFinder. It helps UIUC students find researchers outside the circle of people they already know, and it shows who could introduce them.

## 2. The problem (Evan, 0:20–1:15)

Say you're a computer science student who's curious about crop science or public health. You probably know a professor or two in your own department. But UIUC has 2,574 professors across 110 departments, so you can't just browse. And searching for papers doesn't tell you who you could actually talk to.

So our users are undergrads and early grad students who want research experience but don't have many contacts outside their classes. Students who do research come out with clearer career plans, and work that combines distant fields is more likely to have a big impact. But the students who'd gain the most from a mentor in another field are the least likely to find one.

## 3. What exists already (Evan, 1:15–2:10)

Some tools cover parts of this. Illinois Experts and Google Scholar are great once you have a name, but they don't show how researchers are connected. ReferralWeb, from the late nineties, showed chains of people who could introduce you, which is the idea we borrow the most. But it needed you to already be in the network, and most students aren't. Connected Papers maps papers instead of people. And LinkedIn suggests people who share your connections.

BridgeFinder is different in two ways. It starts from a professor you already know, so you don't need a profile of your own. And it only suggests people outside that professor's circle.

## 4. Our course concept: brokerage (Evan, 2:10–2:55)

That second point is the course concept the app rests on, which is brokerage. In class we saw that people who sit between groups, across structural holes, see ideas that neither group shares. A university is full of these holes. Two labs in different departments can work on related problems for years and never write a paper together.

LinkedIn's approach is triadic closure. If you and I share a friend, we'll probably meet anyway. That's accurate, but it keeps you inside your own circle. So we do the opposite, and suggest people in a different group who still work on related topics.

## 5. Finding the groups (Evan, 2:55–3:40)

We downloaded all 102,947 UIUC works in OpenAlex from 2015 to 2024 and built a co-authorship graph.

We split the graph into communities with Louvain. In class we covered Girvan–Newman, so we tested both. Louvain found the best partition we tried, with a modularity of 0.88, in about two seconds. Girvan–Newman recomputes betweenness after every edge it removes, so it couldn't run on the full graph at all. On a group of just 200 authors it already took 19 seconds, and the whole graph would take months.

## 6. Choosing suggestions (Evan, 3:40–4:20)

A suggestion then has to be in a different community from the professor and at least three co-author steps away, so it never shares a co-author with them.

We rank those people with two parts. The first is topic overlap. The second is a bonus for the number of three-step routes to that person, which levels off so the first route counts the most. So the score asks two questions. Do they work on similar things? And is there a chain of people who could introduce you?

## 7. Demo (Evan, 4:20–7:05)

*[Switch to the screen recording. Open the app.]*

Here's the app. It walks you through three steps, and steps two and three stay locked until you pick a professor. That came from testing, where one student clicked ahead and ended up in a nutrition scientist's network.

*[Type "Gupta" in the search box. Click Indranil Gupta.]*

Step one is a professor I already know. Say I took Distributed Systems with Indranil Gupta. I'll search for him and pick him. Notice the topics are short, like "Data storage". A tester said our old cards had "a lot of buzzwords", so we shortened them.

*[The map screen opens. Pause for a second so viewers can see the whole map.]*

Step two. These are ten researchers outside Gupta's usual collaborators. Each row shows the person's main topic and how many topics they share with him. On the right is the map. Gupta is navy. The hollow circles are people who could introduce you, and the suggestions are orange. Solid lines are real co-authorships, and dashed lines are suggested connections.

This is brokerage on the screen. Every orange person is in a different community from Gupta, and the hollow people in the middle are the brokers.

*[Hover over Marc Snir in the list. His route lights up.]*

Gupta is the professor I know, and Marc Snir is someone I'd never have found on my own. When I hover over Snir, his route lights up, from Gupta through Kenton McHenry and William Gropp. Our first testers saw the whole campus graph and said it was unreadable, so now the map only shows the people on these routes.

*[Click Marc Snir.]*

Step three. The page starts with why he was suggested. He shares data storage and databases with Gupta, and here's one of his papers, so I can decide for myself if he's relevant. We put this first because the route bonus is most of the score, so students need to be able to check the topic match.

*[Scroll to "Who could introduce you".]*

Below that is the introduction route, as a chain. Each pair in the chain wrote at least one paper together, and the page tells you that doesn't mean they know each other well. The tip says the easiest first step is just to ask Gupta.

*[Click "Draft a note to Indranil Gupta", then close it. Click "Draft an email to Marc Snir".]*

I can draft a note asking Gupta for an introduction. Or, since two testers said a cold email felt easier, I can draft an email straight to Snir that mentions his paper. Nothing gets sent automatically.

*[Close the draft. Open "How this suggestion was ranked".]*

The exact numbers are tucked behind this link, like his five three-step routes.

*[Switch back to the slides.]*

## 8. Four rounds of feedback (Eric, 7:05–8:15)

I'm Eric, and I ran the user testing. We tested in four rounds.

In round one, four students used the app and told us where they got stuck. They didn't know to pick a researcher first, the map had too many nodes, and some labels were wrong. So we added instructions, cut the map down to the routes, and fixed the labels. In round two, six more students found it clear.

Round three was a one-minute study on phones. Eleven students rated suggestions, and one asked for a way to unselect a choice, so we added undo.

In round four, three students used the app on their own while the page logged their clicks. One gave it a perfect usability score. The other two found it cluttered, and said a cold email felt easier than an introduction. They also kept clicking people on the map, which didn't open anything back then.

That led to the redesign Evan just showed, with locked steps, clickable people on the map, shorter topics, and a direct email option. We ran out of time to test the redesign itself, so we don't know yet if it fixes those problems.

## 9. Does it predict collaborations? (Evan, 8:15–8:55)

To test the ranking, we hid the papers from 2020 to 2024 and checked which suggestions turned into real collaborations. Among methods that rank the same distant people, ours did best, at 62 times random. It tied personalized PageRank, but our suggestions shared six times more topics with the professor.

Triadic closure still predicts more than twice as many new collaborations. But when we ran our score on its nearby candidates, it almost matched. So the gap comes from looking far away. That's a trade we chose, since students can already find the nearby people.

## 10. What students thought (Eric, 8:55–9:35)

In the one-minute study, 17 students rated suggestions without knowing which method made them. 51 percent of BridgeFinder's suggestions were both relevant and new to them, compared with 41 percent for triadic closure. That's the right direction, but it isn't significant.

Our midterm grader asked if suggestions with little topic overlap still feel relevant. They did, at least as often as the others. But 9 of the 17 wouldn't contact anyone, and the long-study usability score averaged 66, below our target of 80.

## 11. What we learned (Eric, 9:35–10:00)

So students liked BridgeFinder more for discovering new researchers than for the introduction routes. Next, we'd let students start from their own instructor, add a filter that our validation showed improves accuracy, and test the redesign with more students. Thanks for watching.

---

## Notes for recording

- Talk to each other and the viewer, and glance at the script instead of reading it word for word. The rubric grades a "planned conversation", not a reading of the report.
- The demo is 30% of the grade. Move the mouse slowly, pause after each click, and say what you're clicking before you click it.
- If the demo runs long, cut the "How this suggestion was ranked" step first, then the note-to-Gupta draft.
- Check that both voices are at the same volume, and do one test recording to check the timing.
