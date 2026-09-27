# Brief: write "Take a test" questions for YouTube videos on a DevOps study site

The site shows each YouTube video as a card with a **Take a test** button. A test draws 5 random questions from that video's pool. When the learner gets one wrong, the site shows the explanation and a link that jumps the video to the timestamp (`t`) where the topic is covered. So each question MUST be tied to the chapter that covers it.

Video data (titles, channels, lengths, chapter start times in seconds + chapter titles, optional "note" describing the video) is in `/home/claude/work/tests_v1/videos.json`. Nothing else about the videos is available: transcripts can't be fetched. So:

## Accuracy rules (most important)
- Only ask about things the chapter title (or the video's "note") clearly says it covers, and whose correct answer is standard, verifiable technical knowledge that is true no matter how the instructor phrased it. Example: chapter "Command 13: chmod" -> "What does chmod 755 give the owner?" is fine.
- NEVER ask about specifics of the demo you cannot know (which port/file name/app the instructor used, what they said, their opinions, sponsor content, what happened on screen).
- No trick questions, no ambiguity: exactly one option must be correct, and a knowledgeable person must agree. Avoid "all of the above"/"none of the above".
- Distractors: plausible, same style and similar length as the correct answer, clearly wrong to someone who knows the topic.
- Any question involving code output (Python etc.) must be verified by actually running it (you have Bash with python3). Shell/git behaviour you are unsure of: don't ask it.
- Beginner-to-intermediate level, practical and useful for a DevOps learner. Vary question styles (what/which/why/what happens if/which command/fill-in).
- Skip intro/outro/"how to follow along"/"install"/sponsor/"where to go from here" chapters unless they contain real content.
- For chapters with vague titles (e.g. "Pillar 3", "Bucket 2") or videos with no chapters: write questions only about what the video's note/title says it covers; set `t` to the first substantive chapter start (or 0 if no chapters) and `ch` to "Whole video" — the UI will then say "covered in this video" instead of pointing to a precise moment. Prefer precise chapters whenever possible.

## Output format
Write a JSON array to the output file given below. Each element:
```json
{"id": "<videoId>-01", "v": "<videoId>", "t": 1260, "ch": "Command 13: chmod", "cat": "Linux",
 "q": "What permissions does chmod 755 give the file's owner?",
 "a": "Read, write and execute",
 "opts": ["Read and write only", "Read and execute only", "Execute only"],
 "why": "7 = 4 (read) + 2 (write) + 1 (execute), so the owner gets rwx; the two 5s give group and others read + execute."}
```
- `t` MUST exactly equal one of that video's chapter start times from videos.json (or 0 for a video without chapters). `ch` = that chapter's title (or "Whole video").
- `cat` = exam category given for your videos below.
- `a` = the correct answer, short (max ~60 chars, plain text). `opts` = exactly 3 wrong answers. Plain text only everywhere (no HTML); backticks not needed.
- `why` = 1-2 sentences: why the answer is right (and, when useful, why the tempting wrong one is wrong). This is shown when the learner gets it wrong.
- Optionally up to ~20% of questions can be typed answers (for short exact answers like a command name, port number, flag): use `"type": "text"`, `"answerGroups": [["ssh"], ...]` (each inner list = accepted spellings of ONE required thing; normally a single group like `[["22"]]` or `[["git status"]]`), and no `opts`. `a` is still the canonical answer text.
- Ids: `<videoId>-01`, `-02`, ... per video.
- How many per video: about 1 question per substantive chapter, minimum 6, maximum 14 per video (a 10-minute video ~6-8; a long course ~12-14). Spread them across the video's chapters.

## Validate
Run `python3 /home/claude/work/tests_v1/validate.py <your file>` and fix everything until it prints OK. Then re-read your questions once more purely for correctness and ambiguity, fix anything doubtful (delete a question rather than keep a doubtful one), and re-validate.

Finish by replying with: the file path, count per video, and any question you removed or were unsure about.
