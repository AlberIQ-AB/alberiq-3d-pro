"""Online, local SQLite snapshots with a test restore before rotation."""
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
import json, os, re, sqlite3, tempfile, time

def restore_test(candidate, temp):
    with closing(sqlite3.connect(candidate.as_uri()+'?mode=ro', uri=True)) as src:
        with closing(sqlite3.connect(temp)) as restored:
            src.backup(restored)
            if restored.execute('PRAGMA integrity_check').fetchall()!=[('ok',)]:
                raise RuntimeError('SQLite integrity check failed')
            rows=restored.execute('SELECT k,v FROM items').fetchall()
            if not rows or rows != src.execute('SELECT k,v FROM items').fetchall():
                raise RuntimeError('Missing or inconsistent records')
            for _, value in rows:
                json.loads(value)
            return len(rows)

def snapshot(source, folder, keep=28):
    os.umask(0o077)
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    if folder.is_symlink() or folder.stat().st_uid!=os.getuid():
        raise RuntimeError('Unsafe destination')
    folder.chmod(0o700)
    stamp=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    final=folder/('panel-'+stamp+'.sqlite')
    with tempfile.TemporaryDirectory(dir=folder) as td:
        target=Path(td)/'copy.db'
        with closing(sqlite3.connect(source.as_uri()+'?mode=ro',uri=True)) as src:
            with closing(sqlite3.connect(target)) as dst:
                src.backup(dst,pages=128)
                dst.execute('PRAGMA journal_mode=DELETE')
        records=restore_test(target,Path(td)/'restored.db')
        os.replace(target,final)
    copies=sorted(p for p in folder.iterdir() if re.fullmatch(r'panel-\d{8}T\d{12}Z\.sqlite',p.name) and not p.is_symlink() and p.is_file())
    for surplus in copies[:-keep]:
        surplus.unlink()
    info={'at':int(time.time()*1000),'copies':min(keep,len(copies)),'records':records}
    tmp=folder/'last.tmp'
    tmp.write_text(json.dumps(info))
    os.replace(tmp,folder/'last.json')
    print(json.dumps(info))

if __name__=='__main__':
    snapshot(Path(__file__).resolve().parent/'journal/panel.db',Path.home()/'.local/state/creator5-backups')
