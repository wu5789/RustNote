"""Pack the portable ZIP and the in-place updater from identical release bytes."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import tomllib
import zipfile
import zlib

root = Path(__file__).resolve().parents[1]
os.chdir(root)
version = tomllib.loads(Path('Cargo.toml').read_text())['package']['version']
short = version
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
target = os.environ.get('CARGO_BUILD_TARGET', 'x86_64-pc-windows-msvc')
build = ['cargo', 'build', '--locked', '--release', '--target', target]
subprocess.run(build + ['--bin', 'rustnote'], check=True)
target_dir = Path(os.environ.get('CARGO_TARGET_DIR', root/'target')).resolve()
artifacts = target_dir / target / 'release'
readme = Path('README.md').read_text(encoding='utf-8')
files = {'README.txt': readme.replace('\n', '\r\n').encode('utf-8-sig')}
metadata = json.loads(subprocess.check_output(['cargo','metadata','--locked','--format-version=1','--filter-platform',target]))
wv = next(Path(pkg['manifest_path']).parent / 'x64/WebView2Loader.dll'
          for pkg in metadata['packages'] if pkg['name']=='webview2-com-sys')
files['WebView2Loader.dll'] = wv.read_bytes()
for d in ['licenses']:
    for path in sorted(Path(d).iterdir()):
        if path.is_file():
            files[path.as_posix()] = path.read_bytes()
# Apply the new executable only after its required dependencies.
files['RustNote.exe'] = (artifacts / 'rustnote.exe').read_bytes()
assert b'MZ' == files['RustNote.exe'][:2]
assert 'RustNote'.encode('utf-16-le') in files['RustNote.exe']
assert f'"FileVersion", "{version}"' in Path('app.rc').read_text(encoding='utf-8')
with tempfile.TemporaryDirectory() as work:
    work = Path(work).resolve()
    entries = []
    for i, (name, data) in enumerate(files.items()):
        blob = work / f'{i}.z'
        blob.write_bytes(zlib.compress(data, level=5))
        entries.append(f'({json.dumps(name, ensure_ascii=False)}, {len(data)}, include_bytes!({json.dumps(blob.as_posix(), ensure_ascii=False)}))')
    payload = work/'files.rs'
    payload.write_text('&[\n' + ',\n'.join(entries) + '\n]', encoding='utf-8')
    subprocess.run(build + ['--manifest-path', 'packaging/Cargo.toml', '--target-dir', target_dir],
                   env=dict(os.environ, RUSTNOTE_PAYLOAD=str(payload), RUSTNOTE_RELEASE=short), check=True)
    updater = out/f'RustNote-{short}-Windows-x64-Update.exe'
    shutil.copyfile(artifacts / 'rustnote-update.exe', updater)
    assert 'RustNote Updater'.encode('utf-16-le') in updater.read_bytes()
    print(updater)
(out / 'RustNote.exe').write_bytes(files['RustNote.exe'])
for kind in ['Windows-x64', 'Source']:
    output = out/f'RustNote-{short}-{kind}.zip'
    with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=5) as z:
        if kind == 'Windows-x64':
            for name, data in files.items():
                z.writestr('RustNote/' + name, data)
        else:
            paths = [Path(p) for p in ['Cargo.lock','Cargo.toml','build.rs','app.rc','README.md','CHANGELOG.md','.gitignore']]
            for folder in ['licenses','assets','src','ui','packaging','docs','samples']:
                paths.extend(p for p in sorted(Path(folder).rglob('*')) if p.is_file()
                             and not {'__pycache__','target'}.intersection(p.parts))
            for p in paths:
                z.write(p, 'RustNote/' + p.as_posix())
    with zipfile.ZipFile(output) as z:
        assert not z.testzip()
        if kind == 'Windows-x64':
            assert all(z.read('RustNote/' + name) == data for name, data in files.items())
    print(output)
    shutil.copyfile(output, out/f'RustNote-{kind}.zip')
