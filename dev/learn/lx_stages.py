# The 10 stages of the Linux path. Format: see linux_path.py.
# order entries: 'l:N' concept lesson N of this stage, 'c:ID' command lesson, 'k:ID' combination, 's:ID' scenario.
# guided: (title, command, output, note[, 'lab']); lab ones run in the practice lab and record their output.
LAB_ENV = """Work in the practice lab: a folder of fake logs, configs and scripts that is safe to break. On Linux, macOS (in a Linux VM or container) or Windows (WSL2 with Ubuntu, see Linux chapter 11 in the Docs), read the setup script and run it:

- `curl -fsSL https://study.demee.cc/linux-lab/setup.sh -o setup.sh`
- `less setup.sh` (read it first, always)
- `bash setup.sh && cd ~/linux-lab`

Everything in this stage works as a normal user with no sudo. Start over any time with `rm -rf ~/linux-lab && bash setup.sh`."""

STAGES = [
dict(
    n=1, id='fundamentals', title='Linux fundamentals', level='beginner',
    summary="""What Linux is, how the shell reads a command, where things live in the filesystem, and how to read output, errors and exit codes. Everything later builds on this.""",
    objectives=['Explain what the kernel, a distribution, the terminal, the shell and Bash are.', 'Read any command as program + options + arguments.', 'Use absolute and relative paths without guessing.',
                'Know what lives in `/`, `/home`, `/etc`, `/var`, `/tmp`, `/usr`, `/opt` and `/proc`.', 'Check whether a command worked with `$?`.', 'Find help with `man`, `--help`, `help` and `type`.'],
    lessons=[
        ('What Linux is', """Linux is a kernel: the core program that talks to hardware, runs processes, manages memory and files. A distribution (Ubuntu, Debian, Fedora, RHEL, Rocky, Alpine) bundles that kernel with tools, a package manager and defaults. Most servers on the internet, almost all containers, Android, and every major cloud run Linux.

For DevOps work the distribution matters mostly in three places: the package manager (`apt` on Debian/Ubuntu, `dnf` on Fedora/RHEL), service and file names (`ssh` vs `sshd`, `/var/log/syslog` vs `/var/log/messages`), and defaults (which tools are installed). The commands in this path work on all of them; differences are called out where they matter."""),
        ('Terminal, shell and Bash', """The terminal is the window. The shell is the program inside it that reads what you type, expands it, and starts other programs. Bash is the most common shell on servers (zsh is common on Macs; `sh` on Debian/Ubuntu is a smaller shell called dash).

When you press Enter, the shell: splits the line into words, expands variables (`$HOME`), globs (`*.log`) and command substitutions (`$(date)`), handles redirections (`>`, `|`), and then runs the program, waiting for it to finish. Some commands, like `cd`, `export` and `read`, are builtins: part of the shell itself, not separate programs. `type NAME` tells you which is which."""),
        ('How a command is built', """Most commands look like `program [options] [arguments]`. In `ls -l -h /var/log`:

- `ls` is the program to run.
- `-l` and `-h` are options (also called flags): they change how it behaves. Short options can be combined: `-lh`. Long options use two dashes: `--human-readable`.
- `/var/log` is an argument: what the command works on.

Some options take a value: `head -n 5 file` (the 5 belongs to `-n`). `--` means "no more options", so `rm -- -file` can delete a file whose name starts with a dash. Spaces separate words, which is why names with spaces must be quoted: `cat "My Notes.txt"`."""),
        ('Absolute and relative paths', """An absolute path starts at the root, `/`, and means the same thing from anywhere: `/home/alice/linux-lab/logs/app.log`. A relative path starts from the folder you are in (see it with `pwd`): from `/home/alice/linux-lab`, `logs/app.log` means the same file.

Shortcuts: `.` is the current folder, `..` the parent, `~` your home folder, `-` (with `cd`) the previous folder. Scripts, cron jobs and services usually should use absolute paths, because they don't start in the folder you expect."""),
        ('The filesystem layout', """Linux has one tree starting at `/`. Disks are attached (mounted) somewhere in it rather than having drive letters. The important places:

- `/home`: users' home folders. `/root` is root's home.
- `/etc`: system-wide configuration (`/etc/ssh/sshd_config`, `/etc/nginx/`, `/etc/hosts`). Text files you read and back up before editing.
- `/var`: data that changes: logs (`/var/log`), databases and app state (`/var/lib`), caches, mail, spool. Where disks fill up.
- `/tmp`: temporary files for everyone; may be cleared at reboot.
- `/usr`: installed programs and libraries (`/usr/bin`, `/usr/lib`); `/usr/local` for things installed by hand.
- `/opt`: self-contained third-party software (`/opt/app`).
- `/proc` and `/sys`: not real files: windows into the kernel. `/proc/cpuinfo`, `/proc/meminfo`, `/proc/PID/` for each process.
- `/dev`: devices (`/dev/nvme0n1`, `/dev/null`). `/boot`: the kernel and boot loader."""),
        ('Output, errors and exit codes', """Every program writes normal output to standard output (stdout) and error messages to standard error (stderr); both appear in your terminal by default, but they can be separated (stage 5). When it finishes it returns an exit code: 0 means success, anything else means some kind of failure. The shell keeps the last one in `$?`.

Read error messages literally: "No such file or directory" (wrong path), "Permission denied" (rights), "command not found" (not installed or not in PATH), "Is a directory" (you gave a folder where a file was expected). Exit codes are what `&&`, `||`, `if` and CI systems use to decide whether a step passed."""),
        ('Getting help', """Four ways, from quickest to deepest: `COMMAND --help` (most programs print a usage summary), `help BUILTIN` for Bash builtins, `man COMMAND` for the full manual of the version installed on this machine (`man 5 FILE` for config file formats), and `type NAME` to see whether something is a builtin, alias or program. Online, prefer official docs and man7.org over random snippets, and never paste a command you don't understand, especially with `sudo`."""),
    ],
    order=['l:0', 'l:1', 'l:2', 'c:pwd', 'c:cd', 'l:3', 'c:ls', 'l:4', 'c:echo', 'l:5', 'l:6', 'c:man', 'c:help', 'c:type', 'c:which', 'c:history', 'c:alias'],
    guided=[('What is in a folder?', 'ls -1 logs', None, 'Run from the lab root: `logs` is a relative path. Four files and one folder (`old`); `ls -l` would show which is which.', 'lab'),
            ('Exit codes', 'ls config > /dev/null; echo "ls config: $?"\nls nope 2> /dev/null; echo "ls nope: $?"', None, '0 is success. GNU ls returns 2 for a missing path.', 'lab'),
            ('What kind of command is it?', 'type cd echo', None, 'Both are builtins in Bash; `echo` also exists as a program.', 'lab')],
    exercises=["""In the lab, use `cd` with a relative path to go into `project/src`, then return to the lab root using only `..`. Then do the same with absolute paths. Write down both versions.""",
               """Find the full path of the lab folder with `pwd`, and open `logs/app.log` with `head` using an absolute path.""",
               """List the lab root including hidden files. Which file is hidden, and why can't you see it with plain `ls`?""",
               """Run `ls /nope`, then `echo $?`. Run `ls /`, then `echo $?`. Explain the two numbers.""",
               """Use `man ls` to find the option that sorts by size. Then use `type` on `ls`, `cd` and `grep` and explain each answer.""",
               """Explore the filesystem: `ls /etc | head`, `ls /var/log`, `cat /proc/meminfo | head -n 3`, `ls /usr/bin | wc -l`. In one sentence each, say what you found."""],
    mini=('A map of your machine', """Create `~/linux-lab/notes/system-map.txt` (use `mkdir -p` and `echo ... >>`) that records: your distro and version (from `/etc/os-release`), your shell (`echo $SHELL`), your home folder, the size of your RAM (first line of `/proc/meminfo`), three config files you found in `/etc`, and three log files in `/var/log`. Use only commands from this stage plus `cat`, `head` and `>>`."""),
    trouble=('"No such file or directory", but the file is right there', """A teammate runs `cat logs/app.log` and gets "No such file or directory", yet you can see the file in the lab. What two things would you check first, and with which commands?""",
             """Check where they are (`pwd`): relative paths depend on the current folder, so from their home folder `logs/app.log` doesn't exist. Then check the exact name (`ls -l logs/`): case matters on Linux (`App.log` is a different file), and hidden spaces or typos happen. Using an absolute path (`cat ~/linux-lab/logs/app.log`) removes the guesswork."""),
    final=('Explain a command line to someone else', """Pick this line: `ls -lh ~/linux-lab/logs > ~/linux-lab/listing.txt; echo $?`. Run it, then write in `notes/explain.txt`, in your own words: which part is the program, each option and what it does, each argument, what `>` and `;` do, what `$?` holds and why it is 0. Then change it so it fails (a wrong folder) and explain the new exit code."""),
    checklist=['I can explain the difference between the kernel, a distribution and the shell.', 'I can read `program -options arguments` and know which is which.', 'I never get lost: I use `pwd`, absolute and relative paths, `..` and `~` confidently.',
               'I know what `/etc`, `/var/log`, `/home`, `/tmp`, `/usr`, `/opt` and `/proc` are for.', 'I check `$?` and understand that 0 means success.', 'I can find help with `man`, `--help`, `help` and `type` before searching the web.'],
    env=LAB_ENV,
    docs=['linux/start-here-set-up-your-practice-machine', 'linux/finding-your-way-around', 'linux/environment-shell-setup'],
    missions=['first-look', 'hidden', 'deep-dive'],
    links=[('Linux cheat sheet', '/cheat-sheets/linux')],
),
dict(
    n=2, id='files', title='Files and directories', level='beginner',
    summary="""Create, read, copy, move, rename and delete files and folders; search for them; use wildcards, links and metadata. Includes the habits that keep `rm` from hurting you.""",
    objectives=['Create and manage files and folders with `touch`, `mkdir`, `cp`, `mv`, `rm`.', 'Read files the right way for their size: `cat`, `less`, `head`, `tail`.', 'Use globs (`*`, `?`, `[...]`, `{a,b}`) and know the shell expands them.',
                'Find files by name, size and age with `find`.', 'Understand symbolic vs hard links.', 'Read sizes, timestamps and types (`ls -l`, `stat`, `file`, `du`).', 'Delete safely: preview, quote, check the path.'],
    lessons=[
        ('Hidden files, extensions and names', """Files whose names start with a dot are hidden from plain `ls` (`.bashrc`, `.ssh`, `.env`, `.git`); `ls -a` shows them. Extensions like `.log` or `.conf` are just part of the name: Linux decides what a file is by its contents (`file` shows it) and by permissions, not by extension.

Names are case-sensitive (`App.log` and `app.log` are different files) and may contain spaces, which is why you quote them: `"My Notes.txt"`. On servers, avoid spaces in names you create."""),
        ('Wildcards and globs', """Before running a command, the shell expands patterns into matching file names:

- `*` any characters: `*.log` is every name ending in .log in the current folder.
- `?` exactly one character: `app.log.?` matches `app.log.1` but not `app.log.10`.
- `[abc]` one of these: `web-0[12]` matches web-01 and web-02.
- `{a,b}` (brace expansion) makes words even if no files exist: `mkdir {logs,data}`.

The command never sees the pattern, only the resulting names. That's why you quote patterns meant for the command itself (`find . -name "*.log"`), and why you preview `rm *.tmp` with `ls *.tmp` first. If nothing matches, Bash passes the pattern unchanged."""),
        ('Symbolic links and hard links', """A symbolic link is a tiny file that points to a path, like a shortcut. If the target moves or is deleted, the link breaks (it "dangles"). Symlinks can point to folders and across disks, and they are everywhere: `/etc/nginx/sites-enabled/*`, `current -> releases/v42`, `python3 -> python3.12`.

A hard link is a second name for the same data (the same inode). Deleting one name leaves the data reachable through the other; only when the last name is removed is the space freed. Hard links can't cross filesystems or point to folders. In daily work you'll create symlinks; hard links matter for understanding why deleting a file doesn't always free space."""),
        ('Metadata: sizes, times and inodes', """Every file has an inode with its metadata: type, permissions, owner, group, size, link count and three times: modify (content changed), change (content or metadata changed) and access (last read, often not updated). `ls -l` shows the common ones; `stat` shows all of them.

Size has two meanings: the apparent size (`ls -l`) and the space actually used on disk (`du`). They differ for sparse files (the lab's `huge-debug.log`) and because space is allocated in blocks (a 1-byte file still uses 4 KB). Folder sizes in `ls -l` are not the size of their contents; use `du -sh`."""),
        ('Deleting safely', """`rm` doesn't use a trash bin. Before any delete: know where you are (`pwd`), list exactly what will be removed (`ls PATTERN`, `find ... -print`), quote paths with spaces or variables, and prefer the most specific path. Use `rm -i`/`-I` interactively, `rmdir` for empty folders, `-v` to see what happened. In scripts, guard variables (`"${DIR:?}"`) so an empty variable can't turn `rm -rf "$DIR/"` into `rm -rf /`. Practise destructive commands only in the lab."""),
    ],
    order=['l:0', 'c:touch', 'c:mkdir', 'c:cp', 'c:mv', 'l:4', 'c:rm', 'c:cat', 'c:less', 'c:head', 'c:tail', 'l:1', 'c:find', 'c:locate', 'l:2', 'c:ln', 'l:3', 'c:stat', 'c:file', 'c:tar', 'c:gzip', 'k:find-large-files'],
    guided=[('A glob before a command', 'ls -1 logs/old/app.log.*', None, 'The shell expanded the pattern to both old logs before `ls` ran.', 'lab'),
            ('Copy, rename, check', 'cp config/app.conf tmp.conf && mv tmp.conf app-copy.conf && ls -1 *.conf', None, '`*.conf` in the lab root now matches only the copy.', 'lab'),
            ('Find by name and size', 'find . -name "*.log" -size +1k | sort', None, 'Only .log files bigger than 1 KiB.', 'lab')],
    exercises=["""In the lab, create `tmp/stage2/{a,b,c}` folders with one command and put an empty `notes.txt` in each with one `touch` command (hint: brace expansion works in `touch` too).""",
               """Copy the whole `config` folder to `config-backup` keeping permissions and times, change `config/app.conf`, then show the difference with `diff -r config-backup config`.""",
               """Show the first 3 and the last 3 lines of `logs/access.log`, then open it in `less`, search for `wp-login` and count how many times you press `n` before the end.""",
               """Use `find` to list: all `.sh` files in the lab, all files bigger than 100M, and all files changed in the last 5 minutes.""",
               """Create a symlink `latest.log` pointing to `logs/app.log`. Read it through the link, move `logs/app.log` somewhere else, and see what happens to the link. Put the file back.""",
               """Compare `ls -lh logs/huge-debug.log` with `du -h logs/huge-debug.log`. Explain the difference in two sentences."""],
    mini=('Back up, archive and restore a project', """Write down and run the commands to: archive `~/linux-lab/project` into `backups/project-<today>.tar.gz` (use `$(date +%F)`), list the archive, delete a file from the project, restore just that file from the archive into the project, and prove it's identical with `sha256sum` or `diff`."""),
    trouble=('The 120M log that doesn\'t take space', """`find . -size +100M` reports `logs/huge-debug.log`, but `du -sh ~/linux-lab` says the whole lab is less than 1 MB. Is `find` wrong, `du` wrong, or something else?""",
             """Neither is wrong. `huge-debug.log` is a sparse file: its apparent size (what `ls -l` and `find -size` see) is 120M, but no data blocks were written, so it uses almost no disk (`du`). Real logs aren't sparse, so on a server both numbers would agree. `du --apparent-size -h` shows the apparent size."""),
    final=('Tidy up a messy folder safely', """In the lab: create `tmp/mess` with 20 files: `report-1.txt` to `report-10.txt` and `data-1.csv` to `data-10.csv` (use brace expansion `{1..10}`). Move all CSVs into `tmp/mess/csv/`, rename `report-10.txt` to `report-final.txt`, delete reports 1 to 3 after previewing them with `ls`, and archive the rest into `mess.tar.gz`. Record every command in `notes/stage2-final.txt`."""),
    checklist=['I can create, copy, move, rename and delete files and folders without looking anything up.', 'I choose `cat`, `less`, `head` or `tail` based on what I need.', 'I understand globs are expanded by the shell, and I quote patterns for `find`.',
               'I can find files by name, size and age.', 'I know the difference between a symlink and a hard link, and why links matter for deploys.', 'I always preview before deleting and never run `rm -rf` on a path I haven\'t checked.'],
    env=LAB_ENV,
    docs=['linux/finding-your-way-around', 'linux/packages-disks-and-archives', 'linux/debugging-workflow-editing-files'],
    missions=['make-room', 'lost-key', 'clean-cache'],
    links=[('Linux cheat sheet', '/cheat-sheets/linux')],
),
dict(
    n=3, id='users-permissions', title='Users, groups, permissions and security', level='beginner',
    summary="""Who may do what: users, groups, ownership, permission strings and numbers, sudo, SSH keys and least privilege. Most "Permission denied" problems become five-minute fixes after this stage.""",
    objectives=['Read `rwxr-xr--` and `754` and convert between them.', 'Change permissions (`chmod`) and ownership (`chown`, `chgrp`) correctly, without 777.', 'Check identities and groups with `id`, `whoami`, `getent`.',
                'Use `sudo` for single commands and understand sudoers.', 'Create service users and people accounts with the right tools.', 'Create and protect SSH keys.', 'Apply least privilege to files, users and services.'],
    lessons=[
        ('Users, groups and ownership', """Every process runs as a user (a number, the uid, with a name), and belongs to a main group plus extra groups. Every file has one owner and one group. Root (uid 0) bypasses permission checks. Services run as their own users (`www-data`, `nginx`, `postgres`, `app`) so a bug in one can\'t touch the rest.

Accounts are listed in `/etc/passwd` (name, uid, gid, home, shell), password hashes in `/etc/shadow` (root only), groups in `/etc/group`. Use `getent passwd NAME` to look them up, because accounts may also come from LDAP/SSSD."""),
        ('Reading permission strings', """`ls -l` shows something like `-rwxr-x---`. The first character is the type (`-` file, `d` folder, `l` symlink). Then three groups of three: owner, group, others. In each, `r` read, `w` write, `x` execute, `-` not allowed.

For files, `r` = read contents, `w` = change contents, `x` = run as a program. For folders, `r` = list names, `w` = create/delete/rename entries inside, `x` = enter the folder and use its contents. That's why a world-readable file in a folder you can't enter is still unreadable, and why deleting a file depends on the folder's `w`, not the file's.

Special bits: `s` in the owner position (setuid: a program runs as its owner, like `passwd`), `s` in the group position (setgid: on folders, new files inherit the folder\'s group), `t` at the end (sticky: in `/tmp`, only owners may delete their files)."""),
        ('Numeric permissions', """Each of r, w, x has a value: r = 4, w = 2, x = 1. Add them per group: `rwx` = 7, `rw-` = 6, `r-x` = 5, `r--` = 4, `---` = 0. So:

- `644` = `rw-r--r--`: normal files (owner edits, everyone reads).
- `755` = `rwxr-xr-x`: scripts, programs and folders.
- `600` = `rw-------`: secrets, SSH private keys.
- `640` = `rw-r-----`: configs with secrets that a service group must read.
- `700` = `rwx------`: private folders like `~/.ssh`.
- `777`: everyone may do everything. Almost never right.

The interactive chmod calculator in the Docs chapter "Permissions and users" lets you click the bits and see both forms."""),
        ('sudo, sudoers and least privilege', """Least privilege means every person and program gets only the access it needs, for as long as it needs it. On servers that means normal accounts, `sudo` for individual admin commands, service users without shells, and secrets readable only by the service that uses them.

`sudo` reads its rules from `/etc/sudoers` and files in `/etc/sudoers.d/`. A rule looks like `deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart app`: user `deploy`, on all hosts, as root, without a password, may run exactly that command. Group rules start with `%`: `%sudo ALL=(ALL:ALL) ALL` (Debian/Ubuntu) or `%wheel` (RHEL). Always edit with `visudo` (or `visudo -f /etc/sudoers.d/NAME`), which refuses to save a broken file, and keep a root session open while you test."""),
        ('SSH keys and secure remote access', """An SSH key pair is a private key (stays on your machine, protected with a passphrase and permissions 600) and a public key (safe to share). A server lets you in when your public key is listed in `~/.ssh/authorized_keys` of the account you log into, and when you can prove you hold the matching private key. No password crosses the network.

Good practice: Ed25519 keys, one key per person/device (and separate keys for automation), `PasswordAuthentication no` and `PermitRootLogin no` in `sshd_config`, SSH reachable only from known networks or through a bastion/VPN, and removing keys when people leave. Stage 6 covers using SSH; this stage covers the keys and the server-side permissions sshd insists on (`~/.ssh` 700, `authorized_keys` 600)."""),
    ],
    order=['l:0', 'c:whoami', 'c:id', 'c:getent', 'l:1', 'l:2', 'c:chmod', 'c:chown', 'c:chgrp', 'c:umask', 'l:3', 'c:sudo', 'c:su', 'c:useradd', 'c:adduser', 'c:usermod', 'c:passwd', 'l:4', 'c:ssh-keygen', 's:permission-denied'],
    guided=[('Permissions in both forms', "stat -c '%a %A %n' perm/*", None, 'Each line: numeric, symbolic, name.', 'lab'),
            ('Give a script the execute bit', 'ls -l scripts/backup.sh | cut -c1-10; chmod u+x scripts/backup.sh; ls -l scripts/backup.sh | cut -c1-10', None, '`cut -c1-10` shows only the permission string. `u+x` added execute for the owner only.', 'lab'),
            ('A private file from the start', "(umask 077; echo 'token=abc' > tmp-secret.txt); stat -c '%a %n' tmp-secret.txt", None, 'With umask 077 the file is created as 600: no window where others could read it.', 'lab')],
    exercises=["""Convert to numbers: `rwxr-x---`, `rw-rw-r--`, `r--------`. Convert to strings: `750`, `664`, `400`. Check your answers by applying them to a lab file with `chmod` and `stat -c '%a %A'`.""",
               """In the lab, make `perm/secret.txt` readable only by you, `perm/run-me.sh` executable by everyone, and the `perm` folder itself not listable by others. Check each with `ls -l` / `ls -ld`.""",
               """Use `id` and `getent group` to find out which groups you are in and which group gives sudo on your distro. Run `sudo -l` if you can.""",
               """As a normal user, try `cat /etc/shadow` and `ls /root`. Read the error. Then explain why `ls -l /etc/shadow` works but `cat` doesn\'t.""",
               """Generate an Ed25519 key pair in the lab folder (`-f ./lab_key`), set the right permissions, print its fingerprint, and delete it again.""",
               """On a practice VM (not your main machine), create a system user `labapp` with no login shell, create `/srv/labapp` owned by it with 750, and prove with `sudo -u labapp touch /srv/labapp/x` that it can write there but your normal user can\'t."""],
    mini=('A shared team folder', """On a practice VM: create a group `team`, two test users in it, and a folder `/srv/team` owned by root:team with the setgid bit (`chmod 2775`). Show that files created by one user get the `team` group and can be edited by the other (their umask may need to be 002). Write the commands and the checks you used into `notes/stage3-mini.txt`."""),
    trouble=('nginx returns 403 for a new site', """You put a static site in `/home/alice/site` and pointed nginx at it. Every page returns 403 Forbidden. `ls -l /home/alice/site/index.html` shows `-rw-r--r--`. What do you check, and what are two possible fixes?""",
             """The file is readable, but nginx (running as `www-data` or `nginx`) must also be able to ENTER every folder on the path. Home folders are often `drwx------` or `drwxr-x---`, so `namei -l /home/alice/site/index.html` shows the blocked folder. Fixes: move the site to `/var/www/site` (the clean option), or add execute for others on the home folder (`chmod o+x /home/alice`), which exposes less than read but still opens it up. On RHEL/Fedora also check SELinux: `ls -Z` and `restorecon`, or `httpd_read_user_content`."""),
    final=('Lock down an app folder', """On a practice VM, set up `/opt/labapp` the way a real service would have it: owned by root with a `config/` that only the service user can read (640, group `labapp`), a `data/` the service user can write (750, owned by `labapp`), a `bin/start.sh` that everyone may run but only root may change (755 root:root), and a `logs/` folder where the service can append. Document each command and why you chose each permission, then verify each rule with `sudo -u labapp` and as your own user."""),
    checklist=['I can read any permission string and write its number (and back).', 'I fix permission problems with the smallest change, never with 777.', 'I know why every folder on a path needs `x`.',
               'I use `sudo` for single commands, know where its rules live, and edit them only with `visudo`.', 'I can create service users without a login shell.', 'I can create an SSH key pair and know which permissions SSH requires.'],
    env=LAB_ENV + """

Some exercises in this stage create users and groups: do those on a practice VM or container, never on a machine you care about.""",
    docs=['linux/permissions-and-users', 'linux/remote-servers-ssh', 'devops/security-in-the-pipeline-devsecops'],
    missions=['executable', 'count-admins'],
    links=[('Linux cheat sheet', '/cheat-sheets/linux')],
),
dict(
    n=4, id='processes-services', title='Processes and system administration', level='intermediate',
    summary="""Processes, PIDs, background jobs and signals; CPU and memory at a glance; services under systemd and their logs; system information; installing and updating software with apt and dnf.""",
    objectives=['Find and inspect processes with `ps`, `top`, `pgrep`.', 'Send the right signal: TERM vs KILL vs HUP, and read exit codes 137 and 143.', 'Run jobs in the background and know why they die at logout.',
                'Manage services with `systemctl` and read their logs with `journalctl`.', 'Explain restart vs reload vs stop.', 'Read uptime, load, memory and environment variables.', 'Install and update software on Debian- and Red Hat-family systems.'],
    lessons=[
        ('Processes, PIDs and signals', """A process is a running program. Each has a PID, a parent (PPID), a user, a state and resources. PID 1 is the init system (systemd on most distros), which starts everything else. `ps -ef --forest` shows the family tree.

Signals are short messages to a process. TERM (15, the default of `kill`) asks it to exit cleanly; INT (2) is Ctrl+C; HUP (1) traditionally means "reload your config" for daemons; KILL (9) ends it immediately without cleanup and can\'t be caught; STOP/CONT pause and resume. When a process dies from a signal, its exit status is 128 + the signal number: 143 for TERM, 137 for KILL (often the out-of-memory killer)."""),
        ('Services, daemons and systemd', """A daemon is a long-running background process (nginx, sshd, cron). systemd starts daemons as units described by unit files (`/usr/lib/systemd/system/` from packages, `/etc/systemd/system/` for your own and overrides), restarts them if configured (`Restart=on-failure`), captures their output in the journal, and starts them at boot if enabled.

A unit has two independent settings: whether it\'s running now (start/stop) and whether it starts at boot (enable/disable). Many "works until reboot" problems are services that were started but never enabled. The lab\'s `config/app.service` is an example unit to read: `User=`, `WorkingDirectory=`, `EnvironmentFile=`, `ExecStart=`, `Restart=` and `After=`."""),
        ('Restart vs reload vs stop', """Three different things:

- `stop` ends the service. Users get errors until you start it again.
- `restart` stops and starts it: a new process, new config, in-memory state lost, open connections dropped. If the new config is broken, it stays down.
- `reload` asks the running service to re-read its configuration without stopping (nginx, sshd, many others support it; `systemctl reload` fails if a unit doesn't). Connections continue.

Rule of thumb: validate the config (`nginx -t`, `sshd -t`), then reload if possible, restart if required (new binary, changed environment), and stop only when you mean "off"."""),
        ('Boot, uptime and system information', """At boot the firmware loads the boot loader (GRUB), which loads the kernel, which starts PID 1 (systemd), which starts units in dependency order until it reaches its target (`multi-user.target` on servers). `systemd-analyze blame` shows what took longest; `journalctl -b` shows this boot\'s log, `-b -1` the previous one.

For a quick picture of a machine: `hostnamectl` (name, OS, kernel, VM or not), `uptime` (time since boot and load), `free -h` (memory), `nproc` (CPUs), `df -h` (disks), `cat /etc/os-release` (distro)."""),
        ('Environment variables', """Each process has a set of environment variables (`NAME=value`) inherited from its parent: `PATH` (where to look for commands), `HOME`, `USER`, `LANG`, plus app settings like `DATABASE_URL`. `env` lists them; `export` (stage 8) adds one for child processes.

Different starting points have different environments: your interactive shell reads `~/.bashrc`; systemd services get only what the unit sets (`Environment=`, `EnvironmentFile=`); cron gets a tiny default PATH; containers get what the image and `docker run -e` define. When something "works for me", compare environments first."""),
        ('Packages and distribution differences', """A package manager installs software and its dependencies from signed repositories and keeps it updated. Debian/Ubuntu: `apt` (low level `dpkg`, packages `.deb`). Fedora/RHEL/Rocky/Alma/Amazon Linux: `dnf` (low level `rpm`, packages `.rpm`; older systems `yum`). Alpine: `apk`. Arch: `pacman`. SUSE: `zypper`.

The same tool often has different package names: `dig` is in `bind9-dnsutils` (Debian/Ubuntu) and `bind-utils` (RHEL); `ip` in `iproute2` vs `iproute`; Apache is `apache2` vs `httpd`. Use `apt search`/`dpkg -S` or `dnf provides` to find them. Update regularly for security, in a maintenance window, one server first."""),
    ],
    order=['l:0', 'c:ps', 'c:top', 'c:htop', 'c:kill', 'c:pkill', 'c:jobs', 'c:nohup', 'l:1', 'c:systemctl', 'c:journalctl', 'l:2', 'k:service-and-logs', 'k:follow-logs', 'l:3', 'c:uname', 'c:uptime', 'c:free', 'l:4', 'c:env', 'l:5', 'c:apt', 'c:dnf', 's:broke-after-config-change'],
    guided=[('Exit codes of signals', 'sleep 30 & kill -INT $!; wait $!; echo "INT: $?"\nsleep 30 & kill -TERM $!; wait $!; echo "TERM: $?"', None, '130 = 128 + 2 (INT), 143 = 128 + 15 (TERM).', 'lab'),
            ('Read a unit file', 'grep -E "^(User|ExecStart|Restart|After)=" config/app.service', None, 'Who it runs as, what it runs, when systemd restarts it, what it waits for.', 'lab'),
            ('The environment a child gets', "env -i HOME=/tmp PATH=/usr/bin:/bin bash -c 'env | grep -v ^PWD= | sort'", None, 'Bash adds a few variables of its own (SHLVL, `_`, and PWD, hidden here because it shows your own path). This is roughly how little a cron job or service may see.', 'lab')],
    exercises=["""Start `sleep 900 &` three times. Use `ps -o pid,ppid,stat,etime,cmd` to show only those (hint: `-p` with several PIDs, or `pgrep -a sleep`). Stop one with TERM, one with INT, and one with `kill %3`.""",
               """Open `top`, sort by memory, show full command lines, show each CPU, then quit. Write down your load average and how many CPUs you have.""",
               """On a practice VM with systemd, install nginx, then: check status, stop it, check that `curl -I localhost` fails, start it, disable it, reboot (or just check `is-enabled`), enable it again.""",
               """Read the last 20 lines of the journal for `ssh`/`sshd` and all errors since boot (`-p err -b`). Explain one of the messages.""",
               """Compare `env | wc -l` in your shell with what a service gets: `systemd-run --user --wait -p StandardOutput=journal env` (or read `/proc/<pid>/environ` of a service with sudo).""",
               """On Ubuntu, install `jq` with apt and find which package owns `/usr/bin/jq` with `dpkg -S`. In a Rocky Linux container, install `jq` with dnf and use `rpm -qf`."""],
    mini=('Your own systemd service', """On a practice VM, turn the lab\'s `python3 -m http.server 8000` into a service: create `/etc/systemd/system/labweb.service` (User=your user, WorkingDirectory=~/linux-lab, ExecStart=/usr/bin/python3 -m http.server 8000, Restart=on-failure), `daemon-reload`, `enable --now` it, check `status` and `curl -I localhost:8000`, kill its process with `kill` and watch systemd restart it in `journalctl -u labweb -f`, then disable and remove it."""),
    trouble=('The service that restarts every 5 seconds', """`systemctl status app` shows `activating (auto-restart)` and the restart counter keeps growing. Users get intermittent errors. What is happening and how do you find the cause?""",
             """The process starts, crashes, and systemd restarts it (`Restart=on-failure`), in a loop. The reason is in the journal, not in `status`: `journalctl -u app -n 100 --no-pager` (or `--since "5 min ago"`). Look for the first error after each "Started" line: a missing env variable, a port already in use, a missing file, or an OOM kill (`journalctl -k`). Fix the cause; restarting by hand won't help. `systemctl stop app` stops the loop while you investigate if the flapping causes harm."""),
    final=('Investigate a machine you\'ve never seen', """Write a short report (`notes/stage4-final.txt`) about your practice machine as if you had just been handed it: distro and kernel, uptime and load vs CPUs, memory and swap, the 5 processes using most memory, all failed systemd units, the services enabled at boot that listen on the network (`systemctl list-unit-files --state=enabled` plus `ss -ltnp` from stage 6 if you want to look ahead), and pending package updates. Include the commands you used."""),
    checklist=['I can find any process and see its user, parent, state and command.', 'I send TERM before KILL and can read exit codes 130, 137 and 143.', 'I know why background jobs die at logout and what to use instead.',
               'I manage services with systemctl and always read journalctl when something fails.', 'I can explain restart vs reload vs stop and pick the right one.', 'I can install, find and update packages with both apt and dnf.'],
    env=LAB_ENV + """

From this stage on, some exercises need systemd and sudo: use a practice VM (Multipass, VirtualBox, a small cloud VM) or WSL2 with systemd enabled. Containers usually don't run systemd.""",
    docs=['linux/processes-and-services', 'linux/packages-disks-and-archives', 'linux/environment-shell-setup', 'linux/scheduling-jobs-reading-logs'],
    missions=['latest-release'],
    links=[('Linux cheat sheet', '/cheat-sheets/linux')],
),
dict(
    n=5, id='text-processing', title='Text processing and command-line power tools', level='intermediate',
    summary="""grep, find, sed, awk, sort, uniq, cut, tr, wc, xargs and friends; standard streams, pipes and redirection; exit codes and chaining; quoting, variables and expansion. This is where Linux becomes a superpower for logs and data.""",
    objectives=['Search with `grep` (and know its key flags by heart).', 'Build pipelines from small tools and explain the data flow.', 'Redirect stdout and stderr, including `2>&1` in the right order.',
                'Chain commands with `&&`, `||`, `;` based on exit codes.', 'Quote correctly: single vs double quotes, variables, command substitution, globs.', 'Turn a log into answers: counts, top N, per hour, per client.'],
    lessons=[
        ('Standard input, output, error and file descriptors', """Every process starts with three open file descriptors: 0 = standard input (stdin, usually the keyboard), 1 = standard output (stdout, usually the terminal), 2 = standard error (stderr, also the terminal). Programs read from 0 and write results to 1 and problems to 2.

Because results and errors are separate streams, you can save results while still seeing errors (`cmd > out.txt`), or keep errors in their own log (`2> errors.log`), or merge them (`> all.log 2>&1`). Files a program opens get the next numbers (3, 4, ...), which you saw in `lsof`'s FD column."""),
        ('Pipes and redirection', """`|` connects the stdout of one command to the stdin of the next; both run at the same time and data flows through memory. Filters like `grep`, `sort`, `uniq`, `awk`, `head` are designed for this: they read stdin when no file is given.

Redirection operators: `>` write stdout to a file (truncating it), `>>` append, `<` read stdin from a file, `2>` stderr to a file, `2>&1` stderr to wherever stdout currently points, `&>` both (Bash). `/dev/null` discards. Redirections are set up by the shell before the command runs and are read left to right, which is why `> file 2>&1` and `2>&1 > file` behave differently."""),
        ('Exit codes and conditional execution', """Every command returns an exit code: 0 success, 1 to 255 failure (meaning depends on the program: `grep` uses 1 for "no match" and 2 for errors; signals give 128+N). `$?` holds the last one.

`A && B` runs B only if A succeeded; `A || B` only if A failed; `A ; B` always runs B. `if cmd; then ... fi` branches on cmd's exit code, and `[ ... ]`/`test` are commands that exist just to produce one. In a pipeline the exit code is the last command\'s, unless `set -o pipefail`. CI systems fail a step when its last command (or, with `set -e`, any command) returns non-zero."""),
        ('Quoting, variables and expansion', """The shell rewrites your command before running it. In order, roughly: brace expansion (`{a,b}`), tilde (`~`), variables (`$VAR`, `${VAR:-default}`), command substitution (`$(cmd)`), arithmetic (`$((1+2))`), word splitting, and globbing (`*.log`).

Quotes control this:

- Single quotes `'...'`: nothing is expanded. Exactly what you typed.
- Double quotes `"..."`: variables and `$(...)` are expanded, but no word splitting or globbing. Use them around variables almost always: `"$file"`.
- No quotes: everything is expanded and split on spaces; a variable holding `My Notes.txt` becomes two arguments.
- Backslash `\\` escapes one character.

`name=value` (no spaces around `=`) sets a shell variable; `$(command)` inserts a command's output: `today=$(date +%F)`."""),
        ('Thinking in pipelines', """Build pipelines one step at a time, looking at the output after each step: first `head -n 3 file` to see the format, then add `grep`, look, then `awk '{print $9}'`, look, then `sort | uniq -c | sort -rn | head`. When a step surprises you, stop and inspect.

Common building blocks: filter (`grep`, `awk 'cond'`), extract (`awk '{print $N}'`, `cut`, `grep -o`), transform (`sed`, `tr`), group and count (`sort | uniq -c`), rank (`sort -rn | head`), count (`wc -l`), act on each (`xargs`, `while read`). Know when to stop: for structured data use `jq` (JSON) or a real CSV tool; for anything beyond a few lines, a script."""),
    ],
    order=['l:0', 'l:1', 'k:redirection', 'l:2', 'k:chaining', 'l:3', 'c:grep', 'c:head', 'c:tail', 'k:search-app-logs', 'c:wc', 'c:sort', 'c:uniq', 'c:cut', 'c:awk', 'k:failed-requests', 'k:error-sources', 'k:errors-per-hour', 'k:unique-clients', 'c:sed', 'c:tr', 'l:4', 'c:find', 'c:locate', 'c:xargs', 'k:find-then-grep', 'c:tee', 'c:diff', 'c:jq', 's:http-500'],
    guided=[('Build a pipeline step by step', "head -n 1 logs/access.log\nawk '{print $9}' logs/access.log | head -n 3\nawk '{print $9}' logs/access.log | sort | uniq -c | sort -rn", None, 'Look at the format, extract one column, then count.', 'lab'),
            ('Quotes decide what the command sees', "f='My Notes.txt'\nls docs/$f 2>&1 | head -n 2\nls \"docs/$f\"", None, 'Unquoted, the space splits the name into two arguments; quoted, it stays one.', 'lab'),
            ('Command substitution', 'n=$(grep -c ERROR logs/app.log); echo "errors: $n, warnings: $(grep -c WARN logs/app.log)"', None, '`$(...)` is replaced by the command\'s output before echo runs.', 'lab')],
    exercises=["""Count the requests per HTTP method (GET/POST) in `logs/access.log`. (Field 6 starts with a quote: strip it with `tr -d '"'` or use `awk -F'"'`.)""",
               """List the 3 paths with the most 404 responses, and the 3 IPs that got the most 401s.""",
               """From `logs/app.log`, print only the time and the message of every WARN line (`awk` with fields, or `cut`).""",
               """Save all ERROR lines to `errors.txt` and all other lines to `rest.txt` with two `grep` commands (`-v`), and check that the line counts add up to the original with `wc -l`.""",
               """Write a command that prints "app.log has N errors" using command substitution, and another that prints a message to stderr only if there are more than 5 (use `>&2`).""",
               """Replace every `db.internal` with `db.prod.internal` in a copy of `config/app.conf` using `sed`, show the change with `diff`, then show only the settings (no comments, no blank lines)."""],
    mini=('A log report script in one pipeline per question', """Create `notes/access-report.txt` using only pipelines (redirect each answer into the file with `>>`): total requests, unique clients, requests per status code, the top 3 client IPs, the 5xx count per path, and the hour with the most 5xx errors. Add a heading line before each answer with `echo`."""),
    trouble=('The pipeline that prints nothing', """A teammate runs `tail -f /var/log/nginx/access.log | grep " 500 " | awk '{print $7}'` while reproducing a bug, and sees nothing even though errors are happening. Why, and how do you fix it?""",
             """`grep` in the middle of a pipeline buffers its output when it isn't writing to a terminal, so `awk` receives nothing until a large block has accumulated. Use `grep --line-buffered " 500 "` (or `stdbuf -oL grep`). Also check the status really appears as ` 500 ` with spaces in that log format, or use `awk '$9 == 500 {print $7; fflush()}'` to do both steps in one tool."""),
    final=('Answer five questions from the logs', """Using only the lab logs and one pipeline per question, answer and record (commands plus answers) in `notes/stage5-final.txt`: (1) Which client was attacking the login page and how many times? (2) Which endpoint returns the most server errors? (3) How many distinct components logged errors in app.log? (4) Which minute of app.log had the most ERROR lines? (5) Which three users in data/passwd have a real login shell (`/bin/bash`)? Explain one pipeline's data flow step by step."""),
    checklist=['I know the main `grep` flags (-i, -n, -r, -v, -c, -l, -E, -w) without looking them up.', 'I can read and write `sort | uniq -c | sort -rn | head` pipelines and explain each step.', 'I can redirect stdout and stderr separately or together, in the right order.',
               'I use `&&`, `||` and `;` deliberately, based on exit codes.', 'I quote variables and know when single vs double quotes matter.', 'I build pipelines step by step and know when to switch to `jq` or a script.'],
    env=LAB_ENV,
    docs=['linux/text-tools-pipes-redirection', 'linux/debugging-workflow-editing-files'],
    missions=['log-hunt', 'unique-visitors'],
    links=[('Linux cheat sheet', '/cheat-sheets/linux'), ('Python: automating the system', '/docs/python/9')],
),
dict(
    n=6, id='networking-remote', title='Networking and remote operations', level='intermediate',
    summary="""IP addresses, ports, sockets, routing and DNS from the command line; testing HTTP and connectivity; SSH, scp and rsync for working on remote servers. Which tools are installed by default and which you must install.""",
    objectives=['Find a machine\'s IPs, routes and listening ports (`ip`, `ss`).', 'Test reachability and ports, and tell "refused" from "timed out".', 'Debug DNS with `dig` and `getent`, and know why they can differ.',
                'Use `curl` to test HTTP like a professional.', 'Work on remote servers with `ssh`, `~/.ssh/config`, `scp` and `rsync`.', 'Know which network tools are preinstalled and what to install where.'],
    lessons=[
        ('IP addresses, ports and sockets', """An IP address identifies a machine on a network (`10.0.1.23`, IPv6 `fe80::...`). Private ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are used inside networks and clouds; `/24` means the first 24 bits are the network (255.255.255.0). `127.0.0.1` (localhost) is the machine itself.

A port (0 to 65535) identifies a service on that machine: 22 SSH, 80 HTTP, 443 HTTPS, 5432 PostgreSQL, 6379 Redis. Ports below 1024 need root to bind. A socket is one end of a connection: IP + port + protocol (TCP or UDP). A server listens on a socket; clients connect to it. Binding to `127.0.0.1` makes a service reachable only from the same machine; `0.0.0.0` from every interface."""),
        ('Routing and the default gateway', """For each packet the kernel looks up the routing table (`ip route`): addresses on a directly connected network go straight out of that interface; everything else goes to the default gateway (`default via 10.0.1.1`), which forwards it on. No default route means no internet. `ip route get IP` tells you exactly which way a packet to IP would go. VPNs, Docker and Kubernetes add their own interfaces and routes, which is a common reason traffic takes an unexpected path."""),
        ('DNS in practice', """DNS turns names into addresses. Your machine asks a resolver (listed in `/etc/resolv.conf`; on Ubuntu that's the local systemd-resolved cache at `127.0.0.53`), which asks the authoritative name servers and caches the answer for its TTL. Records: `A` (IPv4), `AAAA` (IPv6), `CNAME` (alias), `MX` (mail), `TXT` (verification, SPF), `NS` (which servers are authoritative).

Programs don't use DNS directly: they use the system resolver, which first checks `/etc/hosts` (and other sources in `/etc/nsswitch.conf`). That's why `getent hosts NAME` shows what apps will get, while `dig` shows what DNS says. Status words matter: NOERROR (fine, maybe empty), NXDOMAIN (name doesn't exist), SERVFAIL (resolver failed)."""),
        ('A connectivity checklist', """When A can't talk to B, test layer by layer, from A: (1) name: `getent hosts B`; (2) route: `ip route get B-IP`; (3) port: `nc -zv B PORT` (refused = reached but nothing listening; timed out = dropped); (4) service: `curl -v` or the real client; on B: (5) `ss -ltnp` to see if and where it listens, and the firewall (`ufw status`, `firewall-cmd --list-all`, the cloud security group). ICMP `ping` is a hint, not proof: many networks block it."""),
        ('Which tools are installed by default?', """Usually present on server installs: `ip` and `ss` (iproute2), `ping` (iputils), `ssh` client, `curl` (most distros), `getent`. Often missing, especially in minimal images and containers: `dig`/`nslookup`/`host` (Debian/Ubuntu `bind9-dnsutils`, RHEL `bind-utils`), `traceroute`, `mtr`, `nc` (`netcat-openbsd` / `nmap-ncat`), `tcpdump`, `rsync`, `wget` (on RHEL minimal), and legacy `netstat`/`ifconfig` (`net-tools`). In a container without tools, use Bash's `/dev/tcp`, `getent`, or run the host's tools inside its network namespace with `nsenter` (stage 10)."""),
        ('Working on remote servers', """Remote work goes through SSH: `ssh user@host` for a shell, `ssh host 'cmd'` for one command, `scp` for single files, `rsync` for folders and repeated syncs, `ssh -L` to reach private web UIs, `ssh -J` to hop through a bastion. Put hosts into `~/.ssh/config` so names, users, ports and keys are remembered.

Habits: know which server you are on (prompt, `hostname`), never edit production configs without a backup and a validation step, keep a second session open when changing SSH or firewall settings, and prefer automation (Ansible, CI) for anything repeated."""),
    ],
    order=['l:0', 'c:ip', 'l:1', 'c:ss', 'k:port-owner', 'c:ping', 'c:nc', 'l:2', 'c:dig', 'c:nslookup', 'c:host', 'l:4', 'c:curl', 'c:wget', 'c:traceroute', 'c:tracepath', 'c:mtr', 'l:3', 'k:connectivity-layers', 's:service-connectivity', 's:web-not-responding', 'l:5', 'c:ssh', 'c:scp', 'c:rsync', 'k:remote-admin', 'k:brute-force-ips', 's:ssh-fails', 'c:netstat', 'c:ifconfig'],
    guided=[('Which port is a service name?', 'getent services ssh https postgresql | awk \'{print $1, $2}\'', None, '`/etc/services` maps names to ports; `getent` reads it.', 'lab'),
            ('Name resolution without DNS', 'getent hosts localhost | head -n 1', '::1             localhost', 'Answered from `/etc/hosts`, without any DNS server. (The address shown, ::1 or 127.0.0.1, depends on the system.)'),
            ('A local web server to practise on', 'python3 -m http.server 8000 &\ncurl -sI http://127.0.0.1:8000/README.txt | head -n 1\nkill %1', 'HTTP/1.0 200 OK', 'Run in the lab folder. Any folder can be served this way for testing; stop it with `kill`. (Illustrative: the server prints request lines too.)')],
    exercises=["""Find your IP address and network size, your default gateway, your DNS resolver (`resolvectl status` or `/etc/resolv.conf`), and the route to `1.1.1.1`.""",
               """Start `python3 -m http.server 8000` in the lab, then find it with `ss -ltnp`, request a file with `curl -I`, print only the status code of a missing file with `-w`, and stop it.""",
               """With `nc -zv` (or `/dev/tcp`), test port 8000 while the server runs and after you stop it. Note the exact error words.""",
               """Look up the A, AAAA, MX and NS records of a domain you know with `dig`. Find the TTL. Ask `@1.1.1.1` and `@8.8.8.8`. Add a fake entry for that domain to `/etc/hosts` on a practice VM and compare `getent hosts` with `dig` (then remove it).""",
               """In the lab, count failed SSH logins per IP in `logs/syslog`, and the accepted logins (`Accepted publickey`).""",
               """With a second machine or VM: set up key login, a `~/.ssh/config` entry, copy a file with `scp`, sync the lab\'s `project/` with `rsync -avn` then for real, and run `uptime` remotely in one command."""],
    mini=('Deploy a static site by rsync', """On a practice VM with nginx: create a tiny site locally (`index.html`), sync it to `/var/www/lab/` on the VM with rsync over SSH (dry run first, then `--delete`), add an nginx server block pointing at it, `nginx -t && systemctl reload nginx`, and verify with `curl` from your machine. Change a file, sync again, and confirm only that file was sent."""),
    trouble=('Works from the server, not from my laptop', """`curl http://127.0.0.1:8080/health` on the server returns 200, but `curl http://SERVER-IP:8080/health` from your laptop hangs and eventually times out. List the possible causes in the order you'd check them, with a command for each.""",
             """A timeout (not "refused") means packets are dropped before reaching a listener. Check: (1) where the app listens: `sudo ss -ltnp 'sport = :8080'`; if it's `127.0.0.1:8080`, change the bind address to `0.0.0.0` (then you'd get "refused" from outside instead of a timeout, so this alone usually isn't the timeout cause); (2) the host firewall: `sudo ufw status` / `sudo firewall-cmd --list-all`; (3) the cloud security group / NSG for port 8080 from your IP; (4) that you use the right (public) IP: `ip -br a` shows private IPs; the public IP may be NAT\'d. `sudo tcpdump -i any -nn port 8080` on the server shows whether your packets arrive at all."""),
    final=('Map how traffic reaches a service', """On a practice VM, run nginx in front of `python3 -m http.server 8000` (nginx `proxy_pass http://127.0.0.1:8000;`). Then document in `notes/stage6-final.txt`: every listening port and which process owns it, which ones are reachable from outside and why (bind address and firewall), the route your laptop's request takes (DNS or IP, port, nginx, upstream), and the commands that prove each step (`ss`, `curl -v` from outside and inside, nginx logs). Break it on purpose (stop the Python server) and show what each command reports."""),
    checklist=['I can find IPs, routes and listening ports and explain 127.0.0.1 vs 0.0.0.0.', 'I can tell "connection refused" from "timed out" and know what each means.', 'I debug DNS with `dig` and know why `getent` can give a different answer.',
               'I use `curl -v`, `-I`, `-f` and `-w` to test HTTP.', 'I work comfortably over SSH with keys, `~/.ssh/config`, `scp` and `rsync` (including dry runs).', 'I know which network tools I may need to install and their package names.'],
    env=LAB_ENV + """

Networking exercises need a real network stack: your own Linux machine, WSL2, or a VM. A second VM (or a cheap cloud VM you delete afterwards) is ideal for the SSH, scp and rsync parts.""",
    docs=['networking/models-addressing', 'networking/protocols-ports-dns', 'networking/http-rest', 'networking/troubleshooting-the-network', 'linux/remote-servers-ssh', 'networking/tls-https-certificates'],
    missions=[],
    links=[('Networking cheat sheet', '/cheat-sheets/networking'), ('Networking challenges', '/challenges/networking')],
),
dict(
    n=7, id='storage-logs', title='Storage, logs and troubleshooting', level='intermediate',
    summary="""Disks, filesystems and mounts; space vs inodes; where logs live and how to read them; a method for finding the cause of high CPU, memory, full disks and failed services.""",
    objectives=['Find which filesystem is full and what filled it (`df`, `du`, `find`).', 'Recognise inode exhaustion and deleted-but-open files.', 'Understand disks, partitions, filesystems and mounts (`lsblk`, `mount`, `/etc/fstab`).',
                'Know where logs are on Debian- and Red Hat-family systems and in the journal.', 'Use a repeatable method for performance and failure investigations.', 'Keep logs under control with rotation.'],
    lessons=[
        ('Disks, filesystems and mounts', """A disk (`/dev/nvme0n1`, `/dev/sda`) is divided into partitions (`nvme0n1p1`), or combined with LVM into volumes. A filesystem (ext4, XFS, Btrfs) organises a partition into files and folders, and is mounted onto a folder of the tree (`/`, `/data`, `/var/lib/docker`). `lsblk -f` shows the layout; `findmnt` and `df -h` show what is mounted where; `/etc/fstab` lists what is mounted at boot (use UUIDs and `nofail` for extra disks, and test changes with `mount -a`).

In the cloud, volumes (EBS, Azure disks, PD) attach as new block devices; growing one needs three steps: the volume, the partition (`growpart`) and the filesystem (`resize2fs` or `xfs_growfs`)."""),
        ('Disk space vs inode exhaustion', """A filesystem has two limited resources: space (blocks) and inodes (one per file or folder). Normal workloads run out of space; workloads with millions of tiny files (session files, caches, mail queues, small images) run out of inodes first. Both give "No space left on device".

`df -h` shows space; `df -i` shows inodes. If inodes are full, find the folder with the most files (`sudo find /var -xdev -type f | cut -d/ -f2-4 | sort | uniq -c | sort -rn | head`) and fix the source (a cleanup job, a retention setting). Deleted files still held open by a process keep their space until closed: `df` and `du` disagree, and `lsof +L1` finds them."""),
        ('Where logs live', """Two systems, often side by side:

- The systemd journal: everything services print, plus kernel and boot messages. Read with `journalctl` (`-u`, `-b`, `-p`, `--since`, `-f`). Persistent across reboots only if `/var/log/journal` exists.
- Text files in `/var/log`, written by rsyslog and by apps themselves: Debian/Ubuntu `syslog`, `auth.log` (logins, sudo), `kern.log`; RHEL/Fedora `messages`, `secure` (logins, sudo), `cron`. App and web logs: `/var/log/nginx/access.log` and `error.log`, `/var/log/apache2/` (or `httpd/`), `/var/log/postgresql/`, or under `/var/log/APP/`.

Rotated logs get suffixes (`.1`, `.2.gz`); read them with `zcat`/`zgrep`. Containers log to stdout, collected by the runtime (`docker logs`, `kubectl logs`)."""),
        ('A method for investigating problems', """Avoid jumping to fixes. A repeatable loop:

- Define the symptom precisely (what fails, for whom, since when, how often).
- Check the four resources quickly: CPU (`uptime`, `top`), memory (`free`, OOM in `journalctl -k`), disk IO (`vmstat` wa, `iostat`), disk space (`df -h`, `df -i`).
- Check the service: `systemctl status`, `journalctl -u`, its own logs.
- Check what changed: deploys, config edits (`stat`, Git history), package updates (`/var/log/apt/history.log`, `dnf history`), cron jobs, traffic.
- Form a hypothesis, test it with one more command, and only then change one thing.
- Verify, then write down cause and fix.

Collect evidence (snapshots of `top`, logs) before restarting, because a restart often destroys it."""),
        ('Log rotation and retention', """Logs grow forever unless rotated. `logrotate` (run daily by a timer or cron) renames, compresses and deletes old files according to rules in `/etc/logrotate.d/`. Each app that writes its own files needs a rule, and the app must reopen its log afterwards (a reload in `postrotate`) or the rule must use `copytruncate`. The journal has its own limits (`SystemMaxUse=` in `/etc/systemd/journald.conf`, or `journalctl --vacuum-size=`). Decide retention by need (debugging, audits, compliance), and ship important logs to central storage so a full or lost disk doesn't take them along."""),
    ],
    order=['l:0', 'c:df', 'c:du', 'k:disk-usage', 'k:find-large-files', 'l:1', 'c:lsblk', 'c:mount', 'l:2', 'c:dmesg', 'l:4', 'c:logrotate', 'k:cleanup-old-files', 'l:3', 'c:top', 'c:ps', 'c:free', 'k:resource-check', 's:disk-full', 's:high-cpu-memory'],
    guided=[('Apparent size vs disk usage', 'du --apparent-size -h logs/huge-debug.log; ls -l logs/huge-debug.log | awk \'{print $5, $9}\'', None, 'Both report 120 MiB of apparent size; plain `du -h` would report almost nothing for this sparse file.', 'lab'),
            ('Read a rotated, compressed log', 'zcat logs/old/app.log.2.gz | wc -l; zgrep -c INFO logs/old/app.log.2.gz', None, '`zcat`/`zgrep` read .gz files without unpacking them on disk.', 'lab'),
            ('What happened before a crash', 'grep -n -A3 "Out of memory" logs/syslog', None, 'The kernel killed PID 2210, and the next lines show systemd noticing and restarting the service.', 'lab')],
    exercises=["""On your practice machine, list filesystems with type and usage (`df -hT -x tmpfs`), then inodes (`df -i`). Which is fullest, in each sense?""",
               """Find the 5 biggest folders under `/var` (with sudo) and the 5 biggest files under `/var/log`. Is anything surprising?""",
               """Find your system's logs: does it have `/var/log/syslog` or `/var/log/messages`? `auth.log` or `secure`? Is the journal persistent (`ls /var/log/journal`)? How much space does it use (`journalctl --disk-usage`)?""",
               """In the lab, create 2000 tiny files in `tmp/inodes/` with `touch tmp/inodes/f{1..2000}`, check `df -i .` before and after, then delete the folder.""",
               """Write a logrotate rule for the lab's `logs/app.log` (rotate 3, compress, missingok, notifempty) and test it with `logrotate -d -s ./rotate.state rule.conf`. Then force a rotation with `-f` and look at the files.""",
               """Run `vmstat 1 5` and `free -h` while idle and while running `yes > /dev/null &` and `dd if=/dev/zero of=~/linux-lab/tmp-big bs=1M count=300` (delete the file afterwards). Which columns changed for each?"""],
    mini=('A one-screen health report', """Write `~/linux-lab/health.sh` that prints, with headings: uptime and load vs CPU count, memory with available, the top 5 processes by CPU and by memory, each filesystem over 80% (space or inodes), failed systemd units, and the last 5 error-priority journal lines. It must run as a normal user (skip what needs root, don\'t fail). Use `printf` for alignment."""),
    trouble=('df says 100%, du says 40%', """On a server, `df -h /` shows 100% used, but `sudo du -xsh /` adds up to only 12 GB of the 30 GB disk. Nothing is mounted under `/` that `du` skipped. Where did the space go, and how do you get it back without rebooting?""",
             """Most likely deleted files still held open by running processes (a log someone `rm`'d while the app kept writing). `sudo lsof -nP +L1` lists them with PID and size. Restart (or reload) the process holding them, or, if it can't be restarted, empty the file through its descriptor: `sudo truncate -s 0 /proc/PID/fd/FD`. Other possibilities to rule out: files hidden under a mount point (unmount and look), and ext4's reserved blocks (about 5%, visible via `tune2fs -l`)."""),
    final=('Run a full disk incident drill', """On a practice VM: create a separate small filesystem (a 200M file with `mkfs.ext4`, mounted with `-o loop` on `/mnt/drill`), make an app (a loop with `while true; do date >> /mnt/drill/app.log; done &`) fill it, then investigate as if you'd been paged: confirm with `df`, find the file with `du`/`find`, delete it while the writer runs and show with `lsof +L1` why space didn't return, fix it properly, and write a 5-line incident note (symptom, cause, fix, verification, prevention). Clean up the loop, the mount and the file."""),
    checklist=['I go from `df` to `du` to `find` to locate what fills a disk.', 'I recognise inode exhaustion and deleted-open files and know how to fix both.', 'I understand disks, partitions, filesystems, mounts and `/etc/fstab` (and test with `mount -a`).',
               'I know where the logs are on Debian/Ubuntu, RHEL/Fedora and in the journal.', 'I follow a method: symptom, resources, service, changes, hypothesis, one change, verify.', 'I can write and test a logrotate rule.'],
    env=LAB_ENV + """

Mounting and filesystem exercises need root: do them on a practice VM with loop files, never on real disks.""",
    docs=['linux/packages-disks-and-archives', 'linux/scheduling-jobs-reading-logs', 'linux/debugging-workflow-editing-files', 'devops/monitoring-logging-alerting'],
    missions=['make-room', 'clean-cache'],
    links=[('Linux cheat sheet', '/cheat-sheets/linux')],
),
dict(
    n=8, id='bash-scripting', title='Bash scripting and automation', level='intermediate',
    summary="""Write scripts that are readable, safe and boring: shebang, arguments, variables, conditionals, loops, functions, exit codes, error handling with `set -euo pipefail` and `trap`; schedule them with cron or systemd timers.""",
    objectives=['Write and run scripts with a shebang and the execute bit.', 'Use arguments, variables, conditionals, loops and functions.', 'Return meaningful exit codes and check them.',
                'Make scripts fail safely: `set -euo pipefail`, quoting, `trap` for cleanup.', 'Schedule jobs with cron and understand systemd timers.', 'Lint with ShellCheck and debug with `bash -x`.'],
    lessons=[
        ('Anatomy of a script', """A script is a text file of commands. The first line, the shebang `#!/usr/bin/env bash`, says which interpreter runs it when you start it as `./script.sh` (after `chmod +x`). Then, by convention:

- `set -euo pipefail` (stop on errors, unset variables and failed pipes).
- A short comment saying what it does and how to call it.
- Variables with defaults (`LOG_DIR=${LOG_DIR:-/var/log/app}`), then functions, then the main steps.
- Exit with 0 on success and a non-zero code on failure, so callers (cron, CI, other scripts) can tell.

`scripts/count-errors.sh` in the lab is a complete small example: it checks its argument count, checks the file exists, prints errors to stderr, and uses exit codes 2 (usage) and 1 (failure)."""),
        ('Arguments, variables, conditionals and loops', """Arguments: `$1`, `$2` ... are the positional arguments, `$#` their count, `"$@"` all of them (quoted, each stays one word), `$0` the script name. Variables: `name=value` (no spaces), use as `"$name"`; `${var:-default}` gives a default; `$(cmd)` captures output; `$((a + b))` does integer maths.

Conditionals: `if [ -f "$f" ]; then ...; elif ...; else ...; fi`, or `[[ ... ]]` in Bash; `case "$1" in start) ...;; stop) ...;; *) usage;; esac` for subcommands. Loops: `for f in logs/*.log; do ...; done` (globs, never `$(ls)`), `for i in {1..5}`, `while read -r line; do ...; done < file`. Functions: `name() { local x=$1; ...; return 0; }`, called like commands; `local` keeps variables inside."""),
        ('Safe scripting practices', """The habits that prevent the classic disasters:

- Quote every variable expansion: `"$dir"`, `"$@"`.
- `set -euo pipefail`, and handle expected failures explicitly (`grep ... || true`).
- Guard destructive paths: `rm -rf -- "${target:?}/"` aborts if `target` is empty.
- `cd somewhere || exit 1`, or use absolute paths.
- Temporary files with `mktemp`, cleaned up by `trap '...' EXIT`.
- Print errors to stderr (`echo "msg" >&2`) and exit non-zero.
- A `--dry-run` option or an `echo` preview for anything that deletes or changes many things.
- Idempotence: running the script twice should be safe (`mkdir -p`, check before creating).
- Run ShellCheck, and test on a disposable machine before production."""),
        ('Exit statuses, error handling and debugging', """Every command, function and script returns a status. Check the ones that matter (`if ! cp ...; then echo "copy failed" >&2; exit 1; fi`). `set -e` stops at unhandled failures, but not inside `if` conditions or `||` lists, so important checks should still be explicit. `trap 'echo "failed at line $LINENO" >&2' ERR` reports where it broke; `trap cleanup EXIT` always runs cleanup.

To debug: `bash -n script` checks syntax, `bash -x script` (or `set -x` around a section) traces every command after expansion, and `PS4='+ ${BASH_SOURCE}:${LINENO}: '` adds file and line to the trace."""),
        ('Scheduling: cron and systemd timers', """Cron reads crontabs (`crontab -e` per user, `/etc/cron.d/` system-wide) with five time fields (minute, hour, day of month, month, day of week) and a command. It runs with a minimal environment, from the user's home folder, and mails output (or loses it) unless you redirect it. Use full paths, set PATH, log output, and `flock` to prevent overlapping runs.

systemd timers pair a `.timer` unit (`OnCalendar=*-*-* 02:00:00`, `Persistent=true` to catch up after downtime, `RandomizedDelaySec=`) with a `.service` unit that runs the job. Output goes to the journal, `systemctl list-timers` shows last and next runs, and the job gets all of systemd's features (user, limits, dependencies). Prefer timers for important server jobs; cron is fine for simple ones."""),
    ],
    order=['l:0', 'c:bash', 'l:1', 'c:test', 'c:read', 'c:printf', 'c:export', 'c:source', 'l:2', 'c:set', 'l:3', 'c:trap', 'c:shellcheck', 'k:loop-over-servers', 'l:4', 'c:crontab', 's:cron-not-running', 's:fails-after-reboot'],
    guided=[('Arguments inside a script', "printf '#!/usr/bin/env bash\\necho \"name: $0, count: $#, first: $1, all: $*\"\\n' > tmp-args.sh && bash tmp-args.sh web db cache", None, '`$0` is how the script was called, `$#` the number of arguments, `$1` the first, `$*` all of them as one string.', 'lab'),
            ('A loop over files with a function', 'count() { grep -c "$2" "$1" || true; }\nfor f in logs/app.log logs/syslog; do printf "%-14s %s\\n" "$f" "$(count "$f" ERROR)"; done', None, '`|| true` because grep returns 1 when it finds nothing (here: syslog has no ERROR).', 'lab'),
            ('A guard against empty variables', "target=''\nbash -c 'set -u; rm -rf -- \"${1:?target is empty}/\"' _ \"$target\"; echo \"exit $?\"", None, '`${1:?msg}` stops before `rm` ever runs with an empty path.', 'lab')],
    exercises=["""Write `scripts/greet.sh NAME` that prints "Hello, NAME" and exits with code 2 and a usage message on stderr when no name is given. Test both cases and check `$?`.""",
               """Write a script that loops over every `.log` file under `logs/` (including `old/`, use `find` with `-print0` and `while IFS= read -r -d ''`) and prints the file name and its line count, aligned with `printf`.""",
               """Write a function `is_up URL` that returns 0 if `curl -fsS --max-time 3` succeeds and 1 otherwise, and use it in an `if` for two URLs.""",
               """Take `scripts/backup.sh` from the lab, make it executable, run it, then improve it: accept the source folder as an argument with a default, refuse to run if the source doesn't exist, keep only the 3 newest backups, and print what it did.""",
               """Run ShellCheck on all scripts you wrote in this stage and fix every finding (or justify a disable comment).""",
               """Schedule `scripts/count-errors.sh logs/app.log >> ~/linux-lab/cron.log 2>&1` every 2 minutes with cron, confirm two runs, then remove it. If you have systemd, do the same with a user timer (`systemctl --user`)."""],
    mini=('A real backup tool', """Write `~/linux-lab/bin/lab-backup` that: takes a source folder and a destination (with defaults), refuses empty or `/` paths, creates `NAME-YYYY-MM-DD-HHMM.tar.gz` with `tar`, writes a `.sha256` file next to it, deletes all but the newest N backups (N from an option or env var), logs each step to stderr, uses `set -euo pipefail` and a `trap` to remove partial archives on failure, supports `--dry-run`, and passes ShellCheck. Run it from cron or a timer for a day."""),
    trouble=('Works when I run it, fails in cron', """`/home/deploy/bin/report.sh` works perfectly when you run it, but from cron it produces an empty report. The crontab line is `0 7 * * * /home/deploy/bin/report.sh`. What are the likely causes and how do you find the real one quickly?""",
             """Cron runs with a minimal PATH (often `/usr/bin:/bin`), no `.bashrc`, and in the home folder: commands in `/usr/local/bin` or `~/.local/bin` aren\'t found, relative paths point elsewhere, variables you export in your shell don't exist. And its output is discarded, so you never saw the error. First add logging to the crontab line (`>> /home/deploy/logs/report.log 2>&1`) and wait for (or temporarily schedule) a run, or reproduce with `env -i HOME=$HOME PATH=/usr/bin:/bin /bin/sh -c '/home/deploy/bin/report.sh'`. Then fix: set PATH in the script, `cd` to its folder, load its config explicitly, and use absolute paths."""),
    final=('Automate a daily log report', """Combine stages 5, 7 and 8: write a script that produces a daily report from the lab\'s logs (requests, unique clients, top error endpoints, error count per component, disk usage of the lab folder), writes it to `reports/report-YYYY-MM-DD.txt`, keeps only 7 reports, exits non-zero if the error count crosses a threshold (from an env var), passes ShellCheck, and runs on a schedule (cron or a systemd timer) with its output logged. Document how to install, run and remove it in `reports/README.txt`."""),
    checklist=['I start scripts with a shebang and `set -euo pipefail` and know what each part does.', 'I use arguments, variables, if/case, loops and functions fluently.', 'I quote variables, guard destructive commands and clean up with `trap`.',
               'My scripts return meaningful exit codes and print errors to stderr.', 'I debug with `bash -x` and lint with ShellCheck.', 'I can schedule a job with cron or a systemd timer and make sure its output is logged.'],
    env=LAB_ENV,
    docs=['linux/shell-scripting', 'linux/scheduling-jobs-reading-logs', 'linux/environment-shell-setup', 'python/automating-the-system'],
    missions=['fix-config'],
    links=[('Linux cheat sheet', '/cheat-sheets/linux'), ('Python for automation', '/docs/python/6')],
),
dict(
    n=9, id='linux-for-devops', title='Linux for DevOps engineers', level='advanced',
    summary="""Everything so far, applied: cloud servers, provisioning, SSH-based administration, app configuration and environment variables, logs and monitoring, preparing hosts for Docker and Kubernetes, and how Linux skills show up in CI/CD, infrastructure as code and cloud operations.""",
    objectives=['Bring up and harden a fresh cloud Linux server.', 'Install, configure and troubleshoot an application with its service, config, env, ports and storage.', 'Manage configuration and secrets through environment and files with the right permissions.',
                'Collect logs and basic metrics, and investigate incidents with them.', 'Prepare a Linux host for Docker and Kubernetes.', 'Recognise Linux concepts inside containers, pipelines and IaC.'],
    lessons=[
        ('Linux servers in the cloud', """A cloud VM is an ordinary Linux machine with a few twists: it\'s created from an image (Ubuntu, Amazon Linux, Rocky...), configured at first boot by cloud-init (users, SSH keys, packages, scripts from "user data"), reached through a security group/NSG firewall, and often has no password at all (key-only SSH as `ubuntu`, `ec2-user`, `azureuser`). Disks are network volumes, IPs may change unless reserved, and the metadata service (`169.254.169.254`) provides instance identity and temporary credentials.

Treat servers as cattle, not pets: rebuild from code instead of hand-fixing, so a broken server can be replaced in minutes. Linux skills are still how you debug the one that misbehaves."""),
        ('Provisioning and configuring servers', """The first hour of a new server, usually automated: update packages; create admin users with SSH keys and sudo; disable password and root SSH logins; enable a host firewall (ufw/firewalld) on top of the cloud firewall; set the time zone (UTC) and time sync; install and enable the app's dependencies; create a service user; deploy the app as a systemd unit; set up log rotation, monitoring agents and backups.

Doing these steps by hand teaches you what they are. Doing them with cloud-init, Ansible or Terraform (with images built by Packer) makes them repeatable and reviewable. The DevOps Docs chapters on Terraform and Ansible build on exactly these commands."""),
        ('Application configuration and environment variables', """Apps get configuration from files (`/etc/app/app.conf`), environment variables (`APP_ENV`, `DATABASE_URL`) and secrets. Twelve-factor style apps read everything from the environment, which systemd provides with `Environment=`/`EnvironmentFile=`, Docker with `-e`/`--env-file`, Kubernetes with ConfigMaps and Secrets, and CI with job variables.

Practical rules: secrets in files readable only by the service user (600/640) or in a secrets manager, never in Git or world-readable unit files; one source of truth per setting; and when behaviour differs between environments, compare the effective environment of the running process (`/proc/PID/environ`) and the config it actually loaded (`strace -e trace=openat`, `nginx -T`, `systemctl cat`)."""),
        ('Logs, monitoring and incidents', """On a single server you read logs with `journalctl`, `tail`, `grep` and `awk`. At scale, agents ship logs to a central system (Loki, ELK/OpenSearch, CloudWatch, Datadog) and metrics to Prometheus or a SaaS (node_exporter exposes exactly the numbers you saw in `top`, `free`, `df` and `iostat`). Alerts fire on symptoms (error rates, latency, disk %), and you then use the Linux tools to find the cause on the affected host.

During an incident: stabilise first (roll back, scale, fail over), collect evidence (logs, snapshots) before restarting things, communicate what you know, and afterwards write down cause, fix and prevention. The Linux path scenarios follow that shape."""),
        ('Preparing Linux for Docker and Kubernetes', """Containers are Linux processes using kernel features: namespaces (own view of PIDs, network, mounts, hostname, users), cgroups (CPU and memory limits), capabilities (slices of root\'s powers) and overlay filesystems. So container hosts need: a supported kernel, the container runtime (Docker Engine or containerd), enough disk for images (`/var/lib/docker` or `/var/lib/containerd`, ideally on its own volume), and for Kubernetes nodes some kernel settings: `net.ipv4.ip_forward=1`, the `br_netfilter` and `overlay` modules, bridge netfilter sysctls, and swap off (or configured explicitly).

Linux knowledge carries straight in: permissions inside images (run as a non-root `USER`, files owned by that uid, volumes whose ownership matches), processes (PID 1 in a container must handle signals; `exec "$@"` in entrypoints), networking (`ss`, `curl` and DNS inside pods), and logs (stdout/stderr, not files)."""),
        ('Linux in CI/CD, IaC and cloud operations', """CI jobs run shell commands on Linux runners: every `run:` step is Bash with the exit code deciding pass or fail, so `set -euo pipefail`, quoting and `curl -f` matter. Pipelines build images (`docker build`), run tests, and deploy with `ssh`/`rsync`, `kubectl` or cloud CLIs piped through `jq`.

Infrastructure as Code writes down the same Linux decisions: Terraform creates the VM, firewall and disks; cloud-init or Ansible creates users, installs packages, writes config files with the right owner and mode, and manages systemd units. Cloud operations (scaling groups, load balancer health checks, managed Kubernetes) still end at Linux processes listening on ports, reading files and writing logs."""),
    ],
    order=['l:0', 'l:1', 'c:hostnamectl', 'c:timedatectl', 'c:ufw', 'c:firewall-cmd', 'l:2', 'k:safe-config-change', 'c:sha256sum', 'c:base64', 'c:openssl', 'c:timeout', 'c:watch', 'l:3', 'k:failed-web-app', 'k:collect-logs', 'k:api-json', 'l:4', 'c:sysctl', 'c:ulimit', 'l:5', 's:deploy-fails'],
    guided=[('Verify what you downloaded', 'sha256sum config/app.conf > app.sha256 && sha256sum -c app.sha256', None, 'The same check a Dockerfile or install script should do for every binary it downloads.', 'lab'),
            ('Base64 is not encryption', "echo -n 'DB_PASSWORD=change-me' | base64; echo 'REJfUEFTU1dPUkQ9Y2hhbmdlLW1l' | base64 -d; echo", None, 'Kubernetes Secrets look like the first line; anyone can turn it back into the second.', 'lab'),
            ('Timeouts in pipelines', 'timeout 2 bash -c "sleep 5"; echo "step exit: $?"', None, '124 means "stopped by timeout". A CI step wrapped like this fails fast instead of hanging for hours.', 'lab')],
    exercises=["""Create a small cloud VM (or a local VM) with your SSH key only. Write down every step to harden it: updates, a sudo user, key-only SSH without root login, a host firewall allowing only SSH and HTTP(S), UTC time, and automatic security updates. Then do it.""",
               """Install nginx and a small app (`python3 -m http.server` as a systemd service with its own user) behind it. Put the app's port in an `EnvironmentFile` owned by root and readable by the service group only.""",
               """Make a config change to nginx using the safe sequence: backup, edit, diff, `nginx -t`, reload, curl. Then deliberately break the config and show that the `&&` stops the reload.""",
               """Install Docker on the VM, run `nginx` in a container with a volume owned by the right uid, and list the container\'s process from the host with `ps` and its sockets with `nsenter -n ss -ltn`.""",
               """Check a public certificate's expiry with `openssl`, and write a one-line check that exits non-zero if it expires within 30 days.""",
               """Write a GitHub Actions or GitLab CI job (in a scratch repo) that runs ShellCheck on your stage 8 scripts and fails on findings, using only shell commands you know."""],
    mini=('From blank VM to running service with one script', """Write a provisioning script (`provision.sh`, idempotent, `set -euo pipefail`) that takes a fresh Ubuntu or Rocky VM to: updated, a service user, the app installed under `/opt/app` with correct owners and modes, its env file in `/etc/app/` (640), a systemd unit enabled and running, nginx proxying to it, the firewall allowing only 22 and 80, and logrotate for its log folder. Run it twice to prove it is idempotent, then reboot and prove everything comes back."""),
    trouble=('The container that can\'t write its data', """A Postgres container with a bind mount `-v /srv/pgdata:/var/lib/postgresql/data` fails with "could not change permissions of directory: Operation not permitted" / "data directory has wrong ownership". `ls -ld /srv/pgdata` shows `root root 755`. What's going on, and what are the right fixes?""",
             """The process inside the container runs as the `postgres` user (uid 999 in the official image), and the bind-mounted folder on the host is owned by root, so that uid can't write or chmod it. Container users are just numbers on the host. Fixes: `sudo chown -R 999:999 /srv/pgdata` (matching the image's uid), or use a named Docker volume (Docker sets ownership on first use), or run the container with a matching `--user` if the image supports it. Don\'t `chmod 777` the folder; Postgres also refuses data folders that are too open. On RHEL with SELinux, add `:Z` to the volume for the right label."""),
    final=('Ship and operate an app like a team would', """Combine the whole path with the DevOps capstone in the Docs: on a VM (provisioned by your script or Ansible), run an app as a systemd service or container behind nginx with HTTPS (Let's Encrypt or a self-signed cert for the lab), configuration from an env file, logs rotated or in the journal, a health-check endpoint checked by a cron job or timer that logs failures, and a deploy script that uses rsync or `docker pull`, validates, reloads and smoke-tests with curl. Then break three things (stop the app, fill the disk with a loop file, break the nginx config) and recover each one using the scenarios as your guide. Write an incident note for one of them."""),
    checklist=['I can harden a fresh cloud VM: users, keys, SSH settings, firewall, updates, time.', 'I can deploy an app as a service with its own user, config, env file and logs, and troubleshoot it layer by layer.', 'I manage secrets with file permissions or a secrets store, never in Git or world-readable files.',
               'I can collect logs from a server for an incident and know what central logging and metrics add.', 'I know what a host needs for Docker/Kubernetes and how Linux permissions, processes and networking show up inside containers.', 'I write CI steps and provisioning scripts with the same safety habits as my own scripts.'],
    env="""This stage needs real servers: a local VM (Multipass, VirtualBox, UTM) or a small cloud VM you destroy afterwards (check the free tier in the Cloud Docs). Never practise on production. Keep the practice lab for the text exercises.""",
    docs=['devops/how-it-all-fits-together', 'devops/ci-cd-deployment', 'devops/a-complete-ci-cd-pipeline', 'devops/infrastructure-as-code-with-terraform', 'devops/configuration-management-with-ansible',
          'devops/monitoring-logging-alerting', 'devops/capstone-ship-an-app-end-to-end', 'docker/containers-images', 'docker/writing-better-dockerfiles', 'kubernetes/how-kubernetes-works', 'cloud/compute-virtual-machines-containers-serverless', 'cloud/cloud-networking-security'],
    missions=[],
    links=[('Docker challenges', '/challenges/docker'), ('Kubernetes challenges', '/challenges/kubernetes'), ('DevOps challenges', '/challenges/devops'), ('Cloud cheat sheet', '/cheat-sheets/cloud')],
),
dict(
    n=10, id='advanced-ops', title='Advanced operations and production troubleshooting', level='advanced',
    summary="""Deep investigation when the easy answers run out: process states, file descriptors and limits, system calls, packets, performance history, capabilities, namespaces and cgroups, root-cause analysis, and knowing when NOT to run a command.""",
    objectives=['Investigate processes deeply: states, open files, limits, system calls.', 'Diagnose network problems at the packet level.', 'Use performance tools (`vmstat`, `iostat`, `sar`) to find the bottleneck, now and in the past.',
                'Explain capabilities, namespaces and cgroups and debug containers with host tools.', 'Run a structured root-cause analysis and write it up.', 'Judge risk: when a command is too dangerous or disruptive to run on production.'],
    lessons=[
        ('Process behaviour in depth', """Beyond "running" there are states that explain hangs: `D` (uninterruptible sleep, usually waiting on disk or NFS; can't be killed until the IO returns, and a pile of them raises the load), `Z` (zombie: finished, waiting for its parent to collect the exit status; harmless alone, a leak if they pile up), `T` (stopped). `/proc/PID/` exposes everything: `status` (state, memory, threads), `limits`, `fd/` (open files), `environ`, `cwd`, `exe`, `wchan` (what it waits for).

File descriptors are a limited resource per process (`ulimit -n`, systemd `LimitNOFILE=`): every file, socket and pipe uses one. "Too many open files" means the limit was hit, either because it\'s too low for the load or because of a leak (count `/proc/PID/fd` over time). Signals behave per process too: a program can catch TERM and ignore HUP; nothing can catch KILL or STOP."""),
        ('Capabilities, namespaces and cgroups', """Linux splits root's powers into capabilities: `CAP_NET_BIND_SERVICE` (bind ports below 1024), `CAP_NET_ADMIN` (configure networking), `CAP_SYS_PTRACE` (trace other processes), `CAP_SYS_ADMIN` (a huge grab bag; avoid). A process can hold only the ones it needs: `setcap cap_net_bind_service=+ep /usr/bin/app`, or `AmbientCapabilities=` in systemd. Container runtimes drop most capabilities by default; `--privileged` gives them all back (and much more), which is why it should be rare.

Namespaces give a process its own view: PID (its own PID 1), network (own interfaces, routes, ports), mount (own filesystem tree), UTS (hostname), IPC, user (uid mapping, rootless containers), cgroup. cgroups limit and account resources: memory (`memory.max`, the OOM killer acts per cgroup), CPU (`cpu.max`), IO, number of processes. A container is "a process with namespaces, cgroups, a reduced set of capabilities and an image as its root filesystem". `lsns`, `nsenter`, `/proc/PID/cgroup` and `systemd-cgls` let you see it all from the host."""),
        ('Advanced networking diagnostics', """When `curl` and `nc` aren't enough: `ss -ti` shows per-connection TCP internals (retransmits, RTT, congestion window); `ss -s` and `nstat` show system-wide counters (retransmits, drops, listen queue overflows); `tcpdump` with tight filters shows the conversation (SYN without SYN-ACK = dropped; RST = refused or reset; repeated retransmissions = loss); `mtr` reports where loss starts; `ip -s link` shows interface errors and drops; `conntrack -L` (if installed) shows NAT/connection tracking state, a common hidden limit on busy NAT hosts and Kubernetes nodes. Always capture briefly and filtered, and remember captures may contain sensitive data."""),
        ('Root-cause analysis', """The goal isn't "it works again" but "we know why it broke and it won't happen the same way again". A practical structure:

- Timeline: when did symptoms start, what changed just before (deploys, configs, traffic, dependencies), when and how was it mitigated. Use timestamps from logs, not memory.
- Evidence: the commands you ran and what they showed.
- Cause chain: ask "why?" several times, past the first technical cause ("disk full" → "debug logging left on" → "no review for log level changes" → "no disk alert below 95%").
- Contributing factors and what went well.
- Actions: specific, owned, dated (an alert, a test, a limit, a runbook).

Keep it blameless: people made reasonable decisions with the information and tools they had; fix the system, not the person."""),
        ('Safe operations and knowing when not to run a command', """On production, every command has a cost. Before running one, ask: is it read-only? Could it lock files or tables, consume a lot of CPU/IO (a `find /`, `du` on a huge tree, `strace` on a busy process, a full `tcpdump`), restart or stop something, or change data? Is there a safer way (a replica, a snapshot, a staging copy)? What is the rollback? Do I have a second session or console if it cuts my access? Should someone else review it?

Things that deserve a pause: `rm -rf` with variables, `chmod/chown -R` on system paths, `kill -9` on databases, `iptables -F`, `ip link set down`, `mkfs`/`dd`/`fdisk`, editing `/etc/fstab`, `sshd_config` or `sudoers`, `systemctl restart` of core services in business hours, piping scripts from the internet into a root shell. Copying commands from the internet is especially dangerous: they were written for someone else's system. Read each part, run the read-only version first, and when in doubt, don\'t."""),
    ],
    order=['l:0', 'c:lsof', 'c:ulimit', 'k:deleted-open-files', 'c:strace', 'c:nice', 'c:vmstat', 'c:iostat', 'c:sar', 'l:2', 'c:tcpdump', 'l:1', 'c:nsenter', 's:oom-killed', 'l:3', 'l:4'],
    guided=[('Everything a process has open, without lsof', 'sleep 30 & ls -l /proc/$!/fd | awk \'NR > 1 {print $9, $10, $11}\'; kill $!', '0 -> /dev/pts/0\n1 -> /dev/pts/0\n2 -> /dev/pts/0', 'Descriptors 0, 1 and 2 (stdin, stdout, stderr) of the sleep process; in a terminal all three point to the terminal (/dev/pts/N). (Illustrative.)'),
            ('A process\'s state and limits from /proc', "grep -E '^(Name|State|Threads):' /proc/$$/status; grep 'open files' /proc/$$/limits", 'Name:\tbash\nState:\tS (sleeping)\nThreads:\t1\nMax open files            1024                 1048576              files', '`$$` is your current shell. `State: S (sleeping)` is normal for a shell waiting for input. (Illustrative: values differ.)'),
            ('Lower priority for background work', "nice -n 15 bash -c 'echo \"niceness: $(nice)\"'", None, 'The child runs at niceness 15: it only uses CPU that nothing else wants.', 'lab')],
    exercises=["""Start `tail -f ~/linux-lab/logs/app.log &` and inspect it only through `/proc/PID/`: its state, command line (`cmdline`), current folder (`cwd`), open files (`fd`), environment and limits. Then `kill %1`.""",
               """Create a zombie on purpose: `bash -c 'sleep 1 & exec sleep 60' &` (the inner sleep finishes and its parent never collects it) and find the `Z` state in `ps -o pid,ppid,stat,cmd`. Explain why killing the zombie doesn\'t work but killing the parent does.""",
               """With `strace` (install it on a practice VM), find which configuration files `ssh -V`, `curl -I https://example.com` and `python3 -c 'import ssl'` open (`-e trace=openat`).""",
               """Capture a full TCP connection with `tcpdump` (practice VM): `curl http://example.com` while capturing `port 80`. Identify the handshake, the request, the response and the close in the output.""",
               """Run a container with `--memory=64m` and a command that uses more memory (`python3 -c "x = 'a' * 200_000_000"`), observe the 137 exit and the OOM line in `journalctl -k`, and find the container's cgroup memory limit file on the host.""",
               """For three commands from this path (`rm -rf "$DIR"/*`, `chmod -R 755 /var/www`, `kill -9 $(pgrep java)`), write down what could go wrong on production and a safer sequence that achieves the goal."""],
    mini=('Write a runbook', """Pick one scenario from this path that fits your work (or the one you find hardest) and turn it into a one-page runbook for your team: when to use it (alert names, symptoms), safe read-only checks first in order with what each result means, decision points, the fixes with their risks and rollback, how to verify, and who to escalate to. Test every command in a practice environment and mark the ones that need sudo."""),
    trouble=('High load, idle CPU', """A server shows load average 25 on 4 CPUs, but `top` says CPU is 90% idle and nothing is at high %CPU. SSH is sluggish and some commands hang. What is going on, and how do you prove it?""",
             """Load counts processes that are running AND processes in uninterruptible sleep (state `D`), usually waiting for disk or a network filesystem. So many processes are blocked on IO. Prove it: `ps -eo pid,stat,wchan:32,cmd | awk '$2 ~ /D/'` lists them and what they wait for; `vmstat 1` shows a high `b` column and `wa`; `iostat -xz 1` shows a saturated device (high `await`, `%util`), or `dmesg`/`journalctl -k` shows NFS "server not responding" or disk errors. Fix the storage (the hung NFS server, the failing disk, the saturated volume) rather than the processes, which will continue on their own once IO returns."""),
    final=('Run and write up a realistic incident', """With a teammate (or by scripting faults yourself on a practice VM): one person secretly introduces a fault (a full disk with a held-open deleted file, a firewall rule dropping the database port, a misconfigured `LimitNOFILE` causing "Too many open files", an OOM-killing memory limit, an expired self-signed certificate), the other investigates using only the methods from this path, without being told what was changed. Time-box it to 30 minutes, then write a blameless post-mortem with timeline, evidence (commands and outputs), cause chain, fix, verification and three prevention actions. Swap roles and repeat."""),
    checklist=['I can investigate a process through `/proc`, `lsof` and `strace` and explain D and Z states.', 'I know how file-descriptor limits work and how to find a leak.', 'I can read a `tcpdump` capture of a TCP connection and tell dropped from refused.',
               'I use `vmstat`, `iostat` and `sar` to find a bottleneck now and in the past.', 'I can explain capabilities, namespaces and cgroups and debug a container with `nsenter`.', 'I run read-only checks first, know the risky commands, and can write a blameless root-cause analysis.'],
    env="""Use a practice VM with root access for this stage (strace, tcpdump, Docker, cgroups). Some exercises are disruptive by design: never run them on shared or production machines.""",
    docs=['docker/debugging-containers', 'networking/docker-kubernetes-networking', 'kubernetes/config-secrets-storage-debugging', 'devops/monitoring-logging-alerting', 'devops/security-in-the-pipeline-devsecops'],
    missions=[],
    links=[('Linux certificate test', '/certificates'), ('Interview prep (Linux questions)', '/interview')],
),
]
