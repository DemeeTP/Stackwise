#!/bin/bash
# (re)start the local Pages dev server for the site2 folder
PAT="wrangler-dist|workerd"
for p in $(pgrep -f "$PAT"); do kill "$p" 2>/dev/null; done
sleep 1
cd /home/claude/work/site2 || exit 1
nohup /home/claude/work/api/node_modules/.bin/wrangler pages dev --port 8788 --ip 127.0.0.1 > /tmp/claude-0/-home-claude/33293793-c9b4-5fc0-a456-f611924b8a8b/scratchpad/wr.log 2>&1 &
for i in $(seq 1 40); do sleep 1; curl -s -o /dev/null http://127.0.0.1:8788/api/me && break; done
echo started
