#!/bin/bash
# wipe the local D1 test database (all rows, keeps tables)
cd /home/claude/work/site2 || exit 1
/home/claude/work/api/node_modules/.bin/wrangler d1 execute DB --local --command "DELETE FROM review_votes; DELETE FROM review_replies; DELETE FROM reviews; DELETE FROM friendships; DELETE FROM progress; DELETE FROM sessions; DELETE FROM identities; DELETE FROM users; DELETE FROM notifications; DELETE FROM feedback; DELETE FROM news_reads; DELETE FROM news; DELETE FROM user_meta; DELETE FROM page_hits; DELETE FROM watch_progress;" > /dev/null 2>&1 && echo reset
