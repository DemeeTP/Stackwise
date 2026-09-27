from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'Rebase, stash & cherry-pick',
'html': '''
<p class="learn-lead">Earlier chapters mentioned rebase, stash and reflog in a line each. This one goes deeper: how rebase rewrites history, cleaning up commits before a pull request, handling conflicts mid-rebase, juggling several stashes, copying a single commit between branches, and using the reflog to get out of almost any mess.</p>

<h4>Rebase vs merge</h4>
<p>You branched <code>feature</code> off <code>main</code> and made commits A, B, C; meanwhile main got F and G. <code>git rebase main</code> <b>replays</b> your commits one by one on top of G:</p>
<pre><code>before:
          A---B---C   feature
         /
    D---E---F---G     main

after git rebase main:
                  A'--B'--C'   feature
                 /
    D---E---F---G              main</code></pre>
<p>A', B', C' contain the same changes but are <b>new commits with new hashes</b>, because their parent changed. History becomes a straight line, and merging into main is a fast-forward. <b>Merge</b> never rewrites anything but adds merge commits; <b>rebase</b> gives clean, linear history but rewrites commits. Many teams rebase their own branch to keep it current, then merge (or squash-merge) the pull request.</p>
<pre><code>$ git switch feature/login
$ git fetch origin
$ git rebase origin/main
Successfully rebased and updated refs/heads/feature/login.
$ git push --force-with-lease     # the branch was pushed before, and its history changed</code></pre>
<p>A normal push is now rejected because the remote still has the old commits. <code>--force-with-lease</code> overwrites only if nobody else pushed since your last fetch; plain <code>--force</code> would silently delete their work. <code>git pull --rebase</code> (or <code>git config --global pull.rebase true</code>) makes pulls rebase instead of merge.</p>
<div class="learn-callout warn"><b>Golden rule:</b> never rebase commits others have based work on, like <code>main</code> or a shared branch. Their copies keep the old commits, and the next pull brings duplicates and confusing conflicts. Rebasing your own PR branch is fine as long as nobody else commits to it.</div>

<h4>Interactive rebase: clean up before review</h4>
<pre><code>$ git rebase -i HEAD~4        # the last 4 commits
# or: git rebase -i main      # everything on this branch since it left main</code></pre>
<p>Git opens a to-do list, <b>oldest first</b>. Change the command word on each line, then save and close:</p>
<pre><code>pick 1a2b3c4 Add login form
pick 5d6e7f8 fix typo
pick 9a0b1c2 WIP
pick 3d4e5f6 Add password validaton

# edited to:
pick 1a2b3c4 Add login form
fixup 5d6e7f8 fix typo
fixup 9a0b1c2 WIP
reword 3d4e5f6 Add password validaton</code></pre>
<ul>
<li><code>pick</code>: keep as is. <code>reword</code>: keep, but edit the message (fixing "validaton").</li>
<li><code>squash</code>: melt into the commit above and edit the combined message. <code>fixup</code>: same, but discard this commit's message.</li>
<li><code>edit</code>: stop here to change the content (<code>git commit --amend</code>, then <code>git rebase --continue</code>). <code>drop</code> or deleting the line: remove the commit.</li>
</ul>
<p>Four messy commits become two clean ones; reordering lines reorders commits. Shortcut: commit a fix with <code>git commit --fixup=1a2b3c4</code>, and <code>git rebase -i --autosquash main</code> later puts it in place, already marked fixup.</p>

<h4>Conflicts during a rebase</h4>
<pre><code>$ git rebase main
CONFLICT (content): Merge conflict in app.py
error: could not apply 6f700cc... Add login form
hint: Resolve all conflicts manually, mark them as resolved with
hint: "git add/rm &lt;conflicted_files&gt;", then run "git rebase --continue".</code></pre>
<ol>
<li>Fix the conflict markers in the file, exactly as for a merge conflict.</li>
<li><code>git add app.py</code>. Don't run <code>git commit</code>: rebase commits for you.</li>
<li><code>git rebase --continue</code>. The next commit may conflict too; repeat until "Successfully rebased".</li>
</ol>
<p><code>git rebase --abort</code> puts everything back as before you started, and is always safe. <code>--skip</code> drops the conflicting commit. <code>git status</code> shows where you are.</p>
<div class="learn-callout">During a rebase, "ours" and "theirs" are swapped compared with a merge: <b>ours</b> is the branch you're rebasing <i>onto</i> (main), <b>theirs</b> is your commit being replayed. Remember this with <code>git checkout --ours/--theirs</code> or VS Code's "Accept Current / Incoming".</div>

<h4>Stash in depth</h4>
<p>The stash is a stack: the newest entry is <code>stash@{0}</code>. Name your entries:</p>
<pre><code>$ git stash push -m "half-done navbar"      # tracked changes, staged and unstaged
$ git stash push -u -m "with new files"     # -u also takes untracked files
$ git stash push -m "just css" -- style.css # only some paths
$ git stash list
stash@{0}: On feature/nav: just css
stash@{1}: On feature/nav: with new files
stash@{2}: On feature/nav: half-done navbar

$ git stash show -p stash@{2}     # the diff inside an entry
$ git stash apply stash@{2}       # apply, keep it in the list
$ git stash pop                   # apply stash@{0} and remove it
$ git stash drop stash@{1}        # delete one entry
$ git stash branch fix-nav stash@{2}   # new branch from where you stashed, changes applied</code></pre>
<ul>
<li>If <code>pop</code> hits a conflict, the entry is <b>not</b> dropped: resolve, then <code>git stash drop</code> yourself.</li>
<li>Without <code>-u</code>, new files aren't stashed and follow you to the other branch.</li>
<li>Stashes are local and never pushed. For anything long-lived, commit to a WIP branch instead.</li>
</ul>

<h4>Cherry-pick: copy one commit</h4>
<p>Classic case: a bug fix landed on <code>main</code>, and <code>release/1.4</code> needs it without everything else from main.</p>
<pre><code>$ git switch release/1.4
$ git cherry-pick -x 9f1c2ab     # -x adds "(cherry picked from commit 9f1c2ab...)" to the message
$ git cherry-pick 4e5d6c7 9f1c2ab   # several, in that order
$ git cherry-pick A..B              # commits after A, up to and including B
$ git cherry-pick A^..B             # the same range including A</code></pre>
<p>The copy gets a <b>new hash</b>. Conflicts work like in a rebase: fix, <code>git add</code>, <code>git cherry-pick --continue</code> (or <code>--abort</code>). If you're cherry-picking many commits, you probably want a merge or rebase instead.</p>

<h4>The reflog: your undo history</h4>
<p>Every time HEAD moves (commit, checkout, reset, rebase), Git logs it. Commits no branch points to are still reachable there. After an accidental <code>git reset --hard HEAD~2</code>:</p>
<pre><code>$ git reflog
6ee1bf6 (HEAD -&gt; feature/login) HEAD@{0}: reset: moving to HEAD~2
8634d90 HEAD@{1}: commit: Add password validation
6f700cc HEAD@{2}: commit: Add login form
$ git reset --hard 8634d90      # jump back to before the reset
$ git branch rescue 8634d90     # or: keep things as they are and save the commit on a branch</code></pre>
<ul>
<li><b>Undo a rebase you just finished</b>: <code>git reset --hard ORIG_HEAD</code> (Git saves the old tip there before rebases, merges and resets).</li>
<li><b>Recover a deleted branch</b>: find its last commit in the reflog, then <code>git branch name &lt;hash&gt;</code>.</li>
<li>The reflog is <b>local</b> and entries expire (by default 90 days, or 30 for commits no longer on any branch). It can't bring back changes that were never committed or stashed.</li>
</ul>

<h4>Common problems</h4>
<ul>
<li><b>"Updates were rejected" after rebasing</b>: expected. <code>git push --force-with-lease</code> on your own branch, never on main.</li>
<li><b>Someone rebased a shared branch</b>: with no local work on it, <code>git fetch</code> then <code>git reset --hard origin/&lt;branch&gt;</code>.</li>
<li><b>Stuck "in the middle of a rebase"</b>: <code>git status</code> explains; <code>git rebase --abort</code> gets you out.</li>
<li><b>Squashed the wrong commits</b>: <code>git reset --hard ORIG_HEAD</code> and try again.</li>
</ul>
''' + sources(
    watch('mAFoROnOfHs', 4338, 'git rebase: cleaning up history'),
    watch('mAFoROnOfHs', 3796, 'git stash: saving unfinished work'),
    watch('mAFoROnOfHs', 2863, 'Resolving conflicts'),
)
},
{
'title': 'Ignoring files, tags & releases',
'html': '''
<p class="learn-lead">Every real repository needs two things: keeping the wrong files out (build output, dependencies, secrets) and marking the commits that became releases. This chapter covers the <code>.gitignore</code> rules and traps, then how tags turn into versioned releases on GitHub.</p>

<h4>.gitignore patterns</h4>
<p>Patterns are matched relative to the folder the <code>.gitignore</code> is in:</p>
<div class="learn-table-wrap"><table class="learn-table">
<thead><tr><th>Pattern</th><th>Matches</th></tr></thead>
<tbody>
<tr><td><code>*.log</code></td><td>Any <code>.log</code> file, in any folder</td></tr>
<tr><td><code>.env</code></td><td>A file or folder named <code>.env</code> anywhere</td></tr>
<tr><td><code>build/</code></td><td>Folders named <code>build</code> anywhere (trailing slash = folders only)</td></tr>
<tr><td><code>/build</code></td><td>Only <code>build</code> at the top level (leading slash anchors it)</td></tr>
<tr><td><code>docs/*.pdf</code></td><td>PDFs directly in top-level <code>docs/</code>, not <code>docs/old/</code> (<code>*</code> never crosses a <code>/</code>)</td></tr>
<tr><td><code>**/logs</code></td><td><code>logs</code> at any depth</td></tr>
<tr><td><code>docs/**/*.pdf</code></td><td>PDFs anywhere under <code>docs/</code></td></tr>
<tr><td><code>!keep.log</code></td><td>Negation: un-ignore what an earlier line ignored</td></tr>
<tr><td><code># text</code></td><td>A comment (<code>\\#</code> for a name that really starts with #)</td></tr>
</tbody>
</table></div>
<pre><code># dependencies and build output
node_modules/
.venv/
__pycache__/
dist/

# logs and OS junk
*.log
.DS_Store

# secrets: ignore every .env variant, but share the template
.env
.env.*
!.env.example</code></pre>
<div class="learn-callout warn">You can't un-ignore a file inside an ignored <b>folder</b>: with <code>logs/</code>, the line <code>!logs/keep.log</code> does nothing, because Git never looks inside. Use <code>logs/*</code> then <code>!logs/keep.log</code>.</div>

<h4>Three places for ignore rules</h4>
<ul>
<li><code>.gitignore</code>: committed and shared. Rules about <b>the project</b>.</li>
<li><code>.git/info/exclude</code>: same syntax, never committed. For <b>this clone only</b>.</li>
<li>A <b>global</b> file for <b>your machine</b>: editor and OS files (<code>.idea/</code>, <code>.vscode/</code>, <code>.DS_Store</code>) that aren't the project's business.</li>
</ul>
<pre><code>$ git config --global core.excludesFile ~/.gitignore_global
#   (if unset, Git already reads ~/.config/git/ignore)
$ git check-ignore -v debug.log        # which rule ignores this file?
.gitignore:8:*.log	debug.log
$ git status --ignored                 # show ignored files too
$ git add -f dist/keep-me.js           # force-add one ignored file</code></pre>

<h4>Untracking an already committed file</h4>
<p><code>.gitignore</code> only affects <b>untracked</b> files. If <code>.env</code> or <code>node_modules/</code> was committed before the rule existed, Git keeps tracking it. Remove it from the index but keep it on disk:</p>
<pre><code>$ echo ".env" &gt;&gt; .gitignore
$ git rm --cached .env                 # stop tracking, keep the local file
$ git rm -r --cached node_modules      # -r for a folder
$ git commit -m "Stop tracking .env and node_modules"

$ git rm -r --cached . &amp;&amp; git add .    # re-apply ALL ignore rules at once</code></pre>
<ul>
<li>When teammates pull this, Git <b>deletes</b> the file from their working folders. Warn them to back up their <code>.env</code>.</li>
<li>The file is still in every old commit. If it held a secret, <b>rotate the secret</b>; scrubbing history needs <code>git filter-repo</code> and a force-push, and the secret should still be treated as leaked.</li>
</ul>

<h4>Empty folders and .gitkeep</h4>
<p>Git tracks files, not folders, so an empty folder can't be committed. The convention is an empty <code>.gitkeep</code> file inside it; the name means nothing to Git. To keep a folder but ignore its future contents (<code>uploads/</code>, <code>logs/</code>), put a <code>.gitignore</code> in it containing <code>*</code> and <code>!.gitignore</code>.</p>

<h4>Lightweight vs annotated tags</h4>
<ul>
<li><b>Lightweight</b>: just a name for a commit. <code>git tag v1.0.0</code></li>
<li><b>Annotated</b>: a stored object with tagger, date and message, optionally signed (<code>-s</code>). <code>git tag -a v1.0.0 -m "First stable release"</code></li>
</ul>
<p>Use <b>annotated tags for releases</b>: they record who released what and when, and <code>git describe</code> and <code>--follow-tags</code> only consider annotated tags by default.</p>
<pre><code>$ git tag -a v1.2.0 -m "Release 1.2.0"          # tag the current commit
$ git tag -a v1.1.1 3955422 -m "Hotfix 1.1.1"   # tag an older commit
$ git tag -l "v1.*"                             # list matching tags
$ git show v1.2.0                               # tag details + the commit

$ git push origin v1.2.0            # push one tag (plain git push sends none)
$ git push --follow-tags            # commits + the annotated tags pointing at them
$ git push --tags                   # every local tag, lightweight included
$ git tag -d v1.2.0                 # delete locally...
$ git push origin --delete v1.2.0   # ...and on GitHub</code></pre>
<div class="learn-callout warn">Never move or re-use a pushed tag: other clones and CI caches keep the old one, so "v1.2.0" would mean different code for different people. Release <code>v1.2.1</code> instead.</div>

<h4>Semantic versioning</h4>
<p><b>SemVer</b> versions look like <code>MAJOR.MINOR.PATCH</code>:</p>
<ul>
<li><b>MAJOR</b> for <b>breaking</b> changes (removed endpoint, renamed option): <code>2.4.1</code> → <code>3.0.0</code>.</li>
<li><b>MINOR</b> for new, backwards-compatible features: <code>2.4.1</code> → <code>2.5.0</code>.</li>
<li><b>PATCH</b> for backwards-compatible fixes: <code>2.4.1</code> → <code>2.4.2</code>.</li>
</ul>
<p>Bumping a number resets those to its right. <b>Pre-releases</b> like <code>3.0.0-rc.1</code> sort before <code>3.0.0</code>, and <code>0.y.z</code> means "anything may change". The <code>v</code> in <code>v2.4.1</code> is a tag-name convention, not part of the version. It lets users judge upgrades from the number alone, and ranges like npm's <code>^2.4.1</code> (any 2.x from 2.4.1 up) rely on it.</p>

<h4>git describe</h4>
<pre><code>$ git describe
v1.2.0-5-g3f9a1c2          # 5 commits after v1.2.0; "g" + short hash of HEAD
$ git describe --dirty
v1.2.0-5-g3f9a1c2-dirty    # ...with uncommitted changes
$ git describe --abbrev=0
v1.2.0                     # just the latest tag</code></pre>
<p>Exactly on a tagged commit it prints just <code>v1.2.0</code>, which makes it a cheap build version stamp. With no tags it fails with "No names found, cannot describe anything"; with only lightweight tags it says "No annotated tags can describe…" (add <code>--tags</code>, or <code>--always</code> to fall back to a hash).</p>

<h4>GitHub Releases</h4>
<p>A <b>release</b> is a GitHub page built on a tag, with a title, notes and downloadable files. GitHub adds source archives automatically and can <b>generate release notes</b> from the pull requests merged since the last release. On the website: Releases → Draft a new release. Or with <code>gh</code>:</p>
<pre><code>$ gh release create v1.2.0 --generate-notes
$ gh release create v1.2.0 dist/app-linux-amd64.tar.gz --title "v1.2.0" --notes-file CHANGELOG.md
$ gh release create v2.0.0-rc.1 --prerelease --generate-notes</code></pre>
<p>If the tag doesn't exist yet, <code>gh</code> creates it from the default branch's latest commit (<code>--verify-tag</code> refuses instead). In CI, pushing a version tag is a common release trigger:</p>
<pre><code># .github/workflows/release.yml
name: Release
on:
  push:
    tags: ["v*.*.*"]

permissions:
  contents: write            # needed to create the release

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: gh release create "$GITHUB_REF_NAME" --generate-notes
        env:
          GH_TOKEN: ${{ github.token }}</code></pre>
<p>Releasing is then: merge to main, <code>git tag -a v1.3.0 -m "Release 1.3.0"</code>, <code>git push origin v1.3.0</code>, and the pipeline does the rest.</p>
''' + sources(
    watch('vA5TTz6BXhY', 1545, '.gitignore file'),
    watch('SWYqp7iY_Tc', 1090, 'Using .gitignore'),
    watch('mAFoROnOfHs', 2220, 'git rm --cached: stop tracking files'),
)
},
]
