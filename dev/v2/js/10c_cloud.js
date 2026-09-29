
  // ---------- Challenges: Cloud (a pretend AWS account behind a real-looking aws CLI) ----------
  DP_CH_HELP.cloud = '  aws sts get-caller-identity | aws configure get/set region [REGION]\n  aws s3 ls [s3://BUCKET [--recursive]] | aws s3 cp SRC DEST | aws s3 rm s3://B/KEY [--recursive] | aws s3 rb s3://B [--force]\n  aws s3api get-bucket-acl --bucket B | aws s3api put-bucket-acl --bucket B --acl private\n  aws ec2 describe-instances [--region R] [--output table] | aws ec2 stop-instances --instance-ids ID\n  aws iam list-users | aws iam list-mfa-devices --user-name NAME';
  var CH_AWS_REGIONS = ['us-east-1', 'us-east-2', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-southeast-1'];
  function chAws(){ return dpChState.world && dpChState.world.aws; }
  function chAwsJson(o){ return {out: JSON.stringify(o, null, 4)}; }
  function chAwsErr(op, code, msg){ return {err: '\nAn error occurred (' + code + ') when calling the ' + op + ' operation: ' + msg}; }
  function chAwsMulti(args, name){   // --instance-ids a b c
    var i = args.indexOf(name), out = [];
    if(i < 0){ var one = chOpt(args, name); return one ? one.split(',') : []; }
    for(var k = i + 1; k < args.length && args[k].indexOf('--') !== 0; k++) out.push(args[k]);
    return out;
  }
  function chS3Split(u){ var m = String(u || '').match(/^s3:\/\/([^\/]+)\/?(.*)$/); return m ? {b: m[1], k: m[2]} : null; }
  function chAwsInst(a, i){
    return {InstanceId: i.id, InstanceType: i.type, State: {Code: i.state === 'running' ? 16 : 80, Name: i.state}, LaunchTime: i.launch + 'T09:14:02+00:00',
      Placement: {AvailabilityZone: i.region + 'a'}, PrivateIpAddress: i.ip, Tags: [{Key: 'Name', Value: i.name}].concat(i.tags || [])};
  }
  function chAwsS3(a, args){
    var sub = args[0], rest = args.slice(1), o = chFlags(rest, ''), pos = o.a;
    if(sub === 'ls'){
      if(!pos[0]) return {out: Object.keys(a.buckets).sort().map(function(b){ return a.buckets[b].created + ' 10:00:00 ' + b; }).join('\n')};
      var p = chS3Split(pos[0]); if(!p) return {err: 'aws: the path must look like s3://BUCKET/'};
      var bk = a.buckets[p.b]; if(!bk) return chAwsErr('ListObjectsV2', 'NoSuchBucket', 'The specified bucket does not exist');
      var keys = Object.keys(bk.objects).sort().filter(function(k){ return k.indexOf(p.k) === 0; });
      if(o.o.recursive) return {out: keys.map(function(k){ return '2026-09-18 10:00:00 ' + String(bk.objects[k]).padStart(10) + ' ' + k; }).join('\n')};
      var seen = {}, lines = [];
      keys.forEach(function(k){ var r = k.slice(p.k.length), s = r.indexOf('/'); if(s > -1){ var pre = r.slice(0, s + 1); if(!seen[pre]){ seen[pre] = 1; lines.push('                           PRE ' + pre); } } else lines.push('2026-09-18 10:00:00 ' + String(bk.objects[k]).padStart(10) + ' ' + r); });
      return {out: lines.join('\n')};
    }
    if(sub === 'mb'){ var mb = chS3Split(pos[0]); if(!mb) return {err: 'usage: aws s3 mb s3://BUCKET'}; if(a.buckets[mb.b]) return {err: 'make_bucket failed: s3://' + mb.b + ' An error occurred (BucketAlreadyOwnedByYou)'}; a.buckets[mb.b] = {region: a.region, created: '2026-09-19', objects: {}, public: false}; return {out: 'make_bucket: ' + mb.b}; }
    if(sub === 'rb'){
      var rb = chS3Split(pos[0]); if(!rb) return {err: 'usage: aws s3 rb s3://BUCKET [--force]'};
      var rbk = a.buckets[rb.b]; if(!rbk) return {err: 'remove_bucket failed: s3://' + rb.b + ' An error occurred (NoSuchBucket) when calling the DeleteBucket operation: The specified bucket does not exist'};
      var n = Object.keys(rbk.objects).length, out = [];
      if(n && !o.o.force) return {err: 'remove_bucket failed: s3://' + rb.b + ' An error occurred (BucketNotEmpty) when calling the DeleteBucket operation: The bucket you tried to delete is not empty'};
      Object.keys(rbk.objects).forEach(function(k){ out.push('delete: s3://' + rb.b + '/' + k); });
      delete a.buckets[rb.b]; out.push('remove_bucket: ' + rb.b);
      return {out: out.join('\n')};
    }
    if(sub === 'rm'){
      var rp = chS3Split(pos[0]); if(!rp) return {err: 'usage: aws s3 rm s3://BUCKET/KEY [--recursive]'};
      var rbk2 = a.buckets[rp.b]; if(!rbk2) return chAwsErr('DeleteObject', 'NoSuchBucket', 'The specified bucket does not exist');
      var gone = o.o.recursive ? Object.keys(rbk2.objects).filter(function(k){ return k.indexOf(rp.k) === 0; }) : (rbk2.objects[rp.k] !== undefined ? [rp.k] : []);
      gone.forEach(function(k){ delete rbk2.objects[k]; });
      return {out: gone.map(function(k){ return 'delete: s3://' + rp.b + '/' + k; }).join('\n')};
    }
    if(sub === 'cp' || sub === 'mv'){
      var src = pos[0], dst = pos[1]; if(!src || !dst) return {err: 'usage: aws s3 ' + sub + ' SOURCE DEST'};
      var ss = chS3Split(src), ds = chS3Split(dst), data, size, base;
      if(ss){ var sb = a.buckets[ss.b]; if(!sb) return {err: 'fatal error: An error occurred (NoSuchBucket) when calling the HeadObject operation: Not Found'}; if(sb.objects[ss.k] === undefined) return {err: 'fatal error: An error occurred (404) when calling the HeadObject operation: Key "' + ss.k + '" does not exist'}; size = sb.objects[ss.k]; data = (sb.data && sb.data[ss.k]) || ''; base = ss.k.slice(ss.k.lastIndexOf('/') + 1); }
      else { var ln = chGet(dpChState.fs, chNorm(src, dpChState.cwd)); if(!ln || ln.t !== 'f') return {err: 'The user-provided path ' + src + ' does not exist.'}; data = ln.c; size = ln.c.length; base = src.slice(src.lastIndexOf('/') + 1); }
      if(ds){
        var db = a.buckets[ds.b]; if(!db) return {err: 'upload failed: ' + src + ' to ' + dst + ' An error occurred (NoSuchBucket) when calling the PutObject operation: The specified bucket does not exist'};
        var key = !ds.k || /\/$/.test(ds.k) ? ds.k + base : ds.k;
        db.objects[key] = size; db.data = db.data || {}; db.data[key] = data;
        if(sub === 'mv'){ if(ss) delete a.buckets[ss.b].objects[ss.k]; else { var pr = chParent(dpChState.fs, chNorm(src, dpChState.cwd)); delete pr.dir.k[pr.name]; } }
        return {out: (ss ? 'copy: ' : 'upload: ') + src + ' to s3://' + ds.b + '/' + key};
      }
      if(!ss) return {err: 'aws: one side of the copy must be an s3:// path'};
      var dabs = chNorm(dst, dpChState.cwd), dn = chGet(dpChState.fs, dabs);
      if(dn && dn.t === 'd') dabs = dabs + '/' + base;
      var dp = chParent(dpChState.fs, dabs); if(!dp.dir || dp.dir.t !== 'd') return {err: 'download failed: no such local folder'};
      dp.dir.k[dp.name] = chF(data);
      return {out: 'download: ' + src + ' to ' + dst};
    }
    return {err: 'aws s3: unknown command "' + (sub || '') + '". Try: ls, cp, mv, rm, mb, rb'};
  }
  DP_CH_CMDS.aws = function(args){
    var a = chAws();
    if(args[0] === '--version') return {out: 'aws-cli/2.17.40 Python/3.12.6 Linux/6.8 exe/x86_64'};
    if(!a) return {err: 'Unable to locate credentials. You can configure credentials by running "aws configure".'};
    var svc = args[0], op = args[1], rest = args.slice(2), region = chOpt(rest, '--region') || a.region;
    if(!svc) return {err: 'usage: aws SERVICE COMMAND [options]. Type help for the ones this lab knows.'};
    if(svc === 's3') return chAwsS3(a, args.slice(1));
    if(svc === 'sts' && op === 'get-caller-identity') return chAwsJson({UserId: a.uid, Account: a.account, Arn: 'arn:aws:iam::' + a.account + ':user/' + a.user});
    if(svc === 'configure'){
      if(op === 'get') return rest[0] === 'region' ? {out: a.region} : {out: ''};
      if(op === 'set'){ if(rest[0] !== 'region' && rest[0] !== 'default.region') return {err: 'This lab only lets you set the region: aws configure set region REGION'}; if(!/^[a-z]{2}-[a-z]+-\d$/.test(rest[1] || '')) return {err: 'That does not look like a region name (example: eu-west-1)'}; a.region = rest[1]; return {out: ''}; }
      if(op === 'list') return {out: chTable([['Name', 'Value', 'Type', 'Location'], ['profile', '<not set>', 'None', 'None'], ['access_key', '****************' + a.uid.slice(-4), 'shared-credentials-file', ''], ['secret_key', '****************' + 'x9Qa', 'shared-credentials-file', ''], ['region', a.region, 'config-file', '~/.aws/config']])};
      return {err: 'usage: aws configure get region | aws configure set region REGION | aws configure list'};
    }
    if(svc === 's3api'){
      if(op === 'list-buckets') return chAwsJson({Buckets: Object.keys(a.buckets).sort().map(function(b){ return {Name: b, CreationDate: a.buckets[b].created + 'T10:00:00+00:00'}; }), Owner: {DisplayName: a.user, ID: a.canon}});
      var bn = chOpt(rest, '--bucket'), bk = a.buckets[bn];
      if(!bn) return {err: 'aws: error: the following arguments are required: --bucket'};
      if(!bk) return chAwsErr(op.replace(/(^|-)(\w)/g, function(x, y, z){ return z.toUpperCase(); }), 'NoSuchBucket', 'The specified bucket does not exist');
      if(op === 'get-bucket-acl'){
        var grants = [{Grantee: {DisplayName: a.user, ID: a.canon, Type: 'CanonicalUser'}, Permission: 'FULL_CONTROL'}];
        if(bk.public) grants.push({Grantee: {Type: 'Group', URI: 'http://acs.amazonaws.com/groups/global/AllUsers'}, Permission: 'READ'});
        return chAwsJson({Owner: {DisplayName: a.user, ID: a.canon}, Grants: grants});
      }
      if(op === 'put-bucket-acl'){ var acl = chOpt(rest, '--acl'); if(acl === 'private') bk.public = false; else if(acl === 'public-read') bk.public = true; else return {err: 'aws: --acl must be private or public-read in this lab'}; return {out: ''}; }
      if(op === 'get-bucket-location') return chAwsJson({LocationConstraint: bk.region});
      return {err: 'aws s3api: this lab knows list-buckets, get-bucket-acl, put-bucket-acl, get-bucket-location'};
    }
    if(svc === 'ec2'){
      var inReg = a.instances.filter(function(i){ return i.region === region && i.state !== 'terminated'; });
      if(op === 'describe-regions') return {out: chTable([['REGIONS', 'Endpoint', 'RegionName']].concat(CH_AWS_REGIONS.map(function(r2){ return ['REGIONS', 'ec2.' + r2 + '.amazonaws.com', r2]; })))};
      if(op === 'describe-instances'){
        var ids = chAwsMulti(rest, '--instance-ids'), list = inReg.filter(function(i){ return !ids.length || ids.indexOf(i.id) > -1; });
        var f = chOpt(rest, '--filters');
        if(f){ var fm = f.match(/Name=([\w:-]+),Values=([\w.,*-]+)/); if(fm){ var vals = fm[2].split(','); list = list.filter(function(i){ return fm[1] === 'instance-state-name' ? vals.indexOf(i.state) > -1 : fm[1] === 'tag:Name' ? vals.indexOf(i.name) > -1 : fm[1] === 'instance-type' ? vals.indexOf(i.type) > -1 : true; }); } }
        var fmt = chOpt(rest, '--output');
        if(fmt === 'table' || fmt === 'text') return {out: list.length ? chTable([['InstanceId', 'Name', 'Type', 'State', 'Zone']].concat(list.map(function(i){ return [i.id, i.name, i.type, i.state, i.region + 'a']; }))) : '(no instances in ' + region + ')'};
        return chAwsJson({Reservations: list.map(function(i){ return {ReservationId: 'r-0' + i.id.slice(3, 17), OwnerId: a.account, Instances: [chAwsInst(a, i)]}; })});
      }
      if(op === 'stop-instances' || op === 'start-instances' || op === 'terminate-instances'){
        var want = chAwsMulti(rest, '--instance-ids'), opName = {'stop-instances': 'StopInstances', 'start-instances': 'StartInstances', 'terminate-instances': 'TerminateInstances'}[op];
        if(!want.length) return {err: 'aws: error: the following arguments are required: --instance-ids'};
        var miss = want.filter(function(id){ return !inReg.some(function(i){ return i.id === id; }); });
        if(miss.length) return chAwsErr(opName, 'InvalidInstanceID.NotFound', 'The instance ID \'' + miss[0] + '\' does not exist' + (a.instances.some(function(i){ return i.id === miss[0]; }) ? '' : ''));
        var to = op === 'stop-instances' ? 'stopped' : op === 'start-instances' ? 'running' : 'terminated', key = op === 'stop-instances' ? 'StoppingInstances' : op === 'start-instances' ? 'StartingInstances' : 'TerminatingInstances';
        var res = want.map(function(id){ var i = inReg.filter(function(x){ return x.id === id; })[0], prev = i.state; i.state = to; return {InstanceId: id, CurrentState: {Name: to === 'running' ? 'pending' : to === 'stopped' ? 'stopping' : 'shutting-down'}, PreviousState: {Name: prev}}; });
        var obj = {}; obj[key] = res; return chAwsJson(obj);
      }
      return {err: 'aws ec2: this lab knows describe-instances, stop-instances, start-instances, terminate-instances, describe-regions'};
    }
    if(svc === 'iam'){
      if(op === 'list-users') return chAwsJson({Users: a.users.map(function(u){ return {Path: '/', UserName: u.name, UserId: u.id, Arn: 'arn:aws:iam::' + a.account + ':user/' + u.name, CreateDate: u.created + 'T08:30:00+00:00'}; })});
      if(op === 'get-user') return chAwsJson({User: {Path: '/', UserName: a.user, UserId: a.uid, Arn: 'arn:aws:iam::' + a.account + ':user/' + a.user}});
      if(op === 'list-mfa-devices'){
        var un = chOpt(rest, '--user-name') || a.user, u = a.users.filter(function(x){ return x.name === un; })[0];
        if(!u) return chAwsErr('ListMFADevices', 'NoSuchEntity', 'The user with name ' + un + ' cannot be found.');
        return chAwsJson({MFADevices: u.mfa ? [{UserName: u.name, SerialNumber: 'arn:aws:iam::' + a.account + ':mfa/' + u.name, EnableDate: u.created + 'T09:00:00+00:00'}] : []});
      }
      return {err: 'aws iam: this lab knows list-users, get-user, list-mfa-devices'};
    }
    return {err: 'aws: the ' + svc + ' commands aren\'t in this lab. Try s3, s3api, ec2, iam, sts or configure.'};
  };
  function chAwsBase(r){
    var user = r.name();
    var a = {account: String(r.int(100000000000, 999999999999)), uid: 'AIDA' + r.hex(16).toUpperCase(), canon: r.hex(32), user: user, region: 'us-east-1', buckets: {}, instances: [], users: []};
    var names = [user].concat(r.shuffle(['maria', 'giorgi', 'nino', 'luka', 'ana', 'sandro', 'tamar', 'dato', 'eka', 'levan']).filter(function(n){ return n !== user; }).slice(0, 4), ['ci-bot']);
    a.users = names.map(function(n){ return {name: n, id: 'AIDA' + r.hex(16).toUpperCase(), created: '2025-' + chPad(r.int(1, 12)) + '-' + chPad(r.int(1, 28)), mfa: true}; });
    return a;
  }
  function chAwsBucket(a, r, name, objs, extra){
    var o = {}; (objs || []).forEach(function(k){ o[k] = r.int(800, 900000); });
    a.buckets[name] = Object.assign({region: a.region, created: '2025-' + chPad(r.int(1, 12)) + '-' + chPad(r.int(1, 28)), objects: o, public: false}, extra || {});
    return a.buckets[name];
  }
  function chAwsInstNew(a, r, name, type, region, state){
    var i = {id: 'i-0' + r.hex(16), name: name, type: type, region: region || a.region, state: state || 'running', ip: '10.0.' + r.int(0, 9) + '.' + r.int(2, 250), launch: '2026-0' + r.int(1, 8) + '-' + chPad(r.int(1, 28))};
    a.instances.push(i); return i;
  }
  function chAwsWorld(a){ return {aws: a, names: function(){ return Object.keys(a.buckets).map(function(b){ return 's3://' + b + '/'; }).concat(a.instances.map(function(i){ return i.id; })); }}; }
  function chAwsSuffix(r){ return r.hex(6); }

  dpChDefine('cloud', 'beginner', [
    {id: 'account-id', title: 'Which account am I in?', teaser: 'aws sts',
      brief: 'Before you touch anything in the cloud, check which AWS account your terminal is logged into. Doing the right thing in the wrong account is a classic mistake.',
      task: 'Find the 12-digit account ID and <code>submit</code> it.', answer: function(v){ return v.account; },
      hints: ['<code>aws sts get-caller-identity</code> asks AWS "who am I?".', 'The <code>Account</code> field is the one you want.'],
      make: function(r){ var a = chAwsBase(r); chAwsBucket(a, r, 'site-assets-' + chAwsSuffix(r), ['index.html']); return {v: {account: a.account}, world: chAwsWorld(a)}; }},
    {id: 'bucket-count', title: 'Count the buckets', teaser: 'aws s3 ls',
      brief: 'Finance asks how many S3 buckets this account has, because storage costs keep going up.',
      task: 'Count the buckets and <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>aws s3 ls</code> lists every bucket, one per line.', 'Pipe it: <code>aws s3 ls | wc -l</code>'],
      make: function(r){ var a = chAwsBase(r), n = r.int(4, 8), kinds = r.shuffle(['logs', 'backups', 'site-assets', 'uploads', 'reports', 'terraform-state', 'ml-data', 'invoices', 'artifacts']);
        for(var i = 0; i < n; i++) chAwsBucket(a, r, kinds[i] + '-' + chAwsSuffix(r), ['readme.txt']); return {v: {n: n}, world: chAwsWorld(a)}; }},
    {id: 'find-file', title: 'Where is the file?', teaser: 'aws s3 ls s3://...',
      brief: function(v){ return 'A customer needs <code>' + v.file + '</code> again. It\'s in one of the buckets, but nobody remembers which.'; },
      task: 'Find the bucket that has the file and <code>submit</code> the bucket name.', answer: function(v){ return [v.bucket, 's3://' + v.bucket, 's3://' + v.bucket + '/']; },
      hints: ['<code>aws s3 ls</code> lists buckets; <code>aws s3 ls s3://NAME --recursive</code> lists every file inside one.', 'Tab completes bucket names after <code>s3://</code>.'],
      make: function(r){ var a = chAwsBase(r), mon = chPad(r.int(1, 8)), file = 'invoice-2026-' + mon + '-' + r.int(1000, 9999) + '.pdf', names = r.shuffle(['reports', 'invoices-old', 'archive', 'uploads', 'exports']).slice(0, 4).map(function(k){ return k + '-' + chAwsSuffix(r); }), hit = r.pick(names);
        names.forEach(function(b){ var objs = ['2026/' + mon + '/summary.csv', 'readme.txt', 'misc/notes.txt']; if(b === hit) objs.push('2026/' + mon + '/' + file); else objs.push('2026/' + mon + '/invoice-2026-' + mon + '-' + r.int(1000, 9999) + '.pdf'); chAwsBucket(a, r, b, objs); });
        return {v: {file: file, bucket: hit}, world: chAwsWorld(a)}; }},
    {id: 'set-region', title: 'Wrong side of the world', teaser: 'aws configure',
      brief: function(v){ return 'All of the team\'s servers run in <code>' + v.region + '</code>, but your CLI talks to <code>us-east-1</code> by default, so every command shows nothing.'; },
      task: function(v){ return 'Change your default region to <code>' + v.region + '</code>. The mission completes by itself.'; },
      check: function(c){ return c.world.aws.region === c.v.region; },
      hints: function(v){ return ['<code>aws configure get region</code> shows the current one.', '<code>aws configure set region ' + v.region + '</code>, then try <code>aws ec2 describe-instances --output table</code>.']; },
      make: function(r){ var a = chAwsBase(r), reg = r.pick(['eu-central-1', 'eu-west-1', 'ap-southeast-1', 'us-west-2']); ['web-1', 'web-2', 'db-1'].forEach(function(n){ chAwsInstNew(a, r, n, 't3.small', reg); }); return {v: {region: reg}, world: chAwsWorld(a)}; }}
  ]);
  dpChDefine('cloud', 'intermediate', [
    {id: 'public-bucket', title: 'Open to the world', teaser: 's3api get-bucket-acl',
      brief: 'A security scanner says one bucket can be read by <b>anyone on the internet</b>. That shows up in its ACL as a grant to the <code>AllUsers</code> group.',
      task: 'Find the public bucket and <code>submit</code> its name.', answer: function(v){ return [v.bucket, 's3://' + v.bucket]; },
      hints: ['<code>aws s3api get-bucket-acl --bucket NAME</code> shows who may read a bucket.', 'Look for <code>AllUsers</code> in the Grants. Check each bucket from <code>aws s3 ls</code>.'],
      make: function(r){ var a = chAwsBase(r), names = r.shuffle(['backups', 'payroll', 'logs', 'uploads', 'reports']).slice(0, 4).map(function(k){ return k + '-' + chAwsSuffix(r); }), hit = r.pick(names);
        names.forEach(function(b){ chAwsBucket(a, r, b, ['data.csv'], {public: b === hit}); }); return {v: {bucket: hit}, world: chAwsWorld(a)}; }},
    {id: 'stop-dev', title: 'Stop paying for idle', teaser: 'ec2 stop-instances',
      brief: function(v){ return 'The instance named <code>' + v.name + '</code> is only used during work hours but has been running all weekend. Stopping it stops the bill for its CPU.'; },
      task: function(v){ return 'Stop <code>' + v.name + '</code> and nothing else. The mission completes by itself.'; },
      check: function(c){ var a = c.world.aws; return a.instances.every(function(i){ return i.id === c.v.id ? i.state === 'stopped' : i.state === 'running'; }); },
      hints: function(v){ return ['<code>aws ec2 describe-instances --output table</code> shows IDs and names.', '<code>aws ec2 stop-instances --instance-ids i-...</code> with the ID of ' + v.name + '.']; },
      make: function(r){ var a = chAwsBase(r), name = r.pick(['dev-box', 'sandbox', 'test-runner']), keep = r.shuffle(['web-1', 'web-2', 'api-1', 'db-1']).slice(0, 3);
        keep.forEach(function(n){ chAwsInstNew(a, r, n, r.pick(['t3.small', 't3.medium'])); }); var t = chAwsInstNew(a, r, name, 't3.large'); a.instances = r.shuffle(a.instances);
        return {v: {name: name, id: t.id}, world: chAwsWorld(a)}; }},
    {id: 'upload-report', title: 'Ship the report', teaser: 'aws s3 cp',
      brief: function(v){ return 'The monthly report <code>~/report.csv</code> is ready. The dashboards read it from <code>s3://' + v.bucket + '/' + v.prefix + '</code>.'; },
      task: function(v){ return 'Upload the file so it ends up at <code>s3://' + v.bucket + '/' + v.prefix + 'report.csv</code>. The mission completes by itself.'; },
      check: function(c){ var b = c.world.aws.buckets[c.v.bucket]; return !!(b && b.objects[c.v.prefix + 'report.csv'] !== undefined); },
      hints: function(v){ return ['<code>aws s3 cp SOURCE DESTINATION</code> works like normal <code>cp</code>.', '<code>aws s3 cp report.csv s3://' + v.bucket + '/' + v.prefix + '</code> (the trailing slash keeps the file name).']; },
      make: function(r){ var a = chAwsBase(r), bucket = 'reports-' + chAwsSuffix(r), m = r.int(1, 8), prefix = '2026/' + chPad(m) + '/';
        chAwsBucket(a, r, bucket, ['2026/' + chPad(m > 1 ? m - 1 : 12) + '/report.csv']); chAwsBucket(a, r, 'logs-' + chAwsSuffix(r), ['app.log']);
        return {v: {bucket: bucket, prefix: prefix}, fs: chBase({'report.csv': chF('month,revenue,orders\n2026-' + chPad(m) + ',' + r.int(20000, 90000) + ',' + r.int(300, 900) + '\n')}), world: chAwsWorld(a)}; }},
    {id: 'lost-instance', title: 'The missing server', teaser: '--region',
      brief: function(v){ return 'Someone swears they launched <code>' + v.name + '</code>, but <code>describe-instances</code> doesn\'t show it. EC2 only lists servers in <b>one region at a time</b>. It\'s in one of: <code>' + v.regions.join('</code>, <code>') + '</code>.'; },
      task: function(v){ return 'Find the instance ID of <code>' + v.name + '</code> and <code>submit</code> it.'; }, answer: function(v){ return v.id; },
      hints: ['Add <code>--region NAME</code> to look in another region.', '<code>aws ec2 describe-instances --region eu-west-1 --output table</code>, then the next region.'],
      make: function(r){ var a = chAwsBase(r), name = r.pick(['legacy-api', 'old-reports', 'batch-worker']), regions = r.shuffle(['eu-west-1', 'us-west-2', 'ap-southeast-1']), reg = r.pick(regions);
        chAwsInstNew(a, r, 'web-1', 't3.small'); chAwsInstNew(a, r, 'web-2', 't3.small'); regions.forEach(function(rg){ if(rg !== reg) chAwsInstNew(a, r, 'cache-' + rg.split('-')[0], 't3.micro', rg); });
        var t = chAwsInstNew(a, r, name, 'm5.large', reg); return {v: {name: name, id: t.id, regions: regions}, world: chAwsWorld(a)}; }}
  ]);
  dpChDefine('cloud', 'advanced', [
    {id: 'no-mfa', title: 'Who skipped MFA?', teaser: 'aws iam',
      brief: 'The auditor wants to know how many IAM users log in with a password only, without a second factor (MFA).',
      task: 'Count the users that have <b>no</b> MFA device and <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>aws iam list-users</code> gives the user names.', '<code>aws iam list-mfa-devices --user-name NAME</code>: an empty <code>MFADevices</code> list means no MFA.'],
      make: function(r){ var a = chAwsBase(r), n = 0; a.users.forEach(function(u, i){ u.mfa = i === 0 || r.next() < 0.55; if(!u.mfa) n++; }); if(!n){ a.users[2].mfa = false; n = 1; } return {v: {n: n}, world: chAwsWorld(a)}; }},
    {id: 'lock-bucket', title: 'Close the leak', teaser: 's3api put-bucket-acl',
      brief: function(v){ return 'The bucket <code>' + v.bucket + '</code> holds customer exports and is readable by <b>everyone</b>. Lock it down now.'; },
      task: 'Make the bucket private, so only your account can read it. The mission completes by itself.',
      check: function(c){ var b = c.world.aws.buckets[c.v.bucket]; return !!b && !b.public && Object.keys(b.objects).length === c.v.n; },
      hints: function(v){ return ['<code>aws s3api get-bucket-acl --bucket ' + v.bucket + '</code> shows the AllUsers grant.', '<code>aws s3api put-bucket-acl --bucket ' + v.bucket + ' --acl private</code> replaces the ACL. Don\'t delete the data!']; },
      make: function(r){ var a = chAwsBase(r), b = 'customer-exports-' + chAwsSuffix(r); chAwsBucket(a, r, b, ['export-1.csv', 'export-2.csv', 'export-3.csv'], {public: true}); chAwsBucket(a, r, 'site-assets-' + chAwsSuffix(r), ['index.html'], {public: true});
        return {v: {bucket: b, n: 3}, world: chAwsWorld(a)}; }},
    {id: 'stop-biggest', title: 'The expensive one', teaser: 'instance types',
      brief: 'The bill doubled. One forgotten load test left a huge instance running in this region. In instance types, the part after the dot is the size: <code>micro &lt; small &lt; large &lt; xlarge &lt; 4xlarge</code>.',
      task: 'Stop the <b>biggest running</b> instance and leave everything else alone. The mission completes by itself.',
      check: function(c){ return c.world.aws.instances.every(function(i){ return i.id === c.v.id ? i.state === 'stopped' : i.state === c.v.orig[i.id]; }); },
      hints: ['<code>aws ec2 describe-instances --output table</code> shows each type.', 'Find the running one with the biggest size, then <code>aws ec2 stop-instances --instance-ids ID</code>.'],
      make: function(r){ var a = chAwsBase(r), orig = {};
        [['web-1', 't3.small'], ['web-2', 't3.small'], ['api-1', 't3.large'], ['db-1', 'r5.xlarge'], ['old-loadtest', 'c5.9xlarge', 'stopped']].forEach(function(x){ chAwsInstNew(a, r, x[0], x[1], null, x[2]); });
        var big = chAwsInstNew(a, r, r.pick(['loadtest-2', 'perf-runner', 'bench-box']), r.pick(['c5.4xlarge', 'm5.4xlarge'])); a.instances = r.shuffle(a.instances);
        a.instances.forEach(function(i){ orig[i.id] = i.state; }); return {v: {id: big.id, orig: orig}, world: chAwsWorld(a)}; }},
    {id: 'delete-bucket', title: 'Clean up the old bucket', teaser: 'aws s3 rb',
      brief: function(v){ return 'The project that used <code>' + v.bucket + '</code> ended a year ago. Delete the bucket. AWS won\'t delete a bucket that still has files in it.'; },
      task: function(v){ return 'Delete <code>' + v.bucket + '</code> (and only that one). The mission completes by itself.'; },
      check: function(c){ var bs = c.world.aws.buckets; return !bs[c.v.bucket] && c.v.keep.every(function(b){ return bs[b] && Object.keys(bs[b].objects).length; }); },
      hints: function(v){ return ['<code>aws s3 rb s3://' + v.bucket + '</code> fails with BucketNotEmpty.', 'Empty it first with <code>aws s3 rm s3://' + v.bucket + ' --recursive</code>, or use <code>aws s3 rb s3://' + v.bucket + ' --force</code>.']; },
      make: function(r){ var a = chAwsBase(r), b = 'old-' + r.pick(['campaign', 'prototype', 'hackathon']) + '-' + chAwsSuffix(r), keep = ['logs-' + chAwsSuffix(r), 'backups-' + chAwsSuffix(r)];
        chAwsBucket(a, r, b, ['img/a.png', 'img/b.png', 'data/export.csv', 'index.html']); keep.forEach(function(k){ chAwsBucket(a, r, k, ['x.log']); });
        return {v: {bucket: b, keep: keep}, world: chAwsWorld(a)}; }}
  ]);
