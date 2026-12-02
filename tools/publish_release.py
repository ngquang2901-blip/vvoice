"""Publish the built installer as a GitHub release of the private repo, so the app's "Cập nhật" button can find it.

    npx electron-builder --win nsis          # builds release/VVoice-<version>-setup.exe
    git push                                  # the release tags the pushed HEAD
    python tools/publish_release.py ["notes"] # notes default: commit subjects since the previous release tag

Uses this machine's GitHub login from Git Credential Manager (never printed).
"""
import json, os, subprocess, sys, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = "ngquang2901-blip/vvoice"
version = json.load(open(os.path.join(ROOT, "package.json"), encoding="utf-8"))["version"]
tag = "v" + version
exe = os.path.join(ROOT, "release", f"VVoice-{version}-setup.exe")
if not os.path.isfile(exe): sys.exit(f"Chưa build: {exe}")


def git(*a):
    return subprocess.run(["git", "-C", ROOT, *a], capture_output=True, text=True, encoding="utf-8").stdout.strip()


head = git("rev-parse", "HEAD")
if git("status", "--porcelain"): sys.exit("Còn thay đổi chưa commit: commit và push trước khi phát hành")
if head != git("rev-parse", "origin/main"): sys.exit("HEAD chưa được push lên origin/main")

cred = subprocess.run(["git", "-c", "credential.helper=", "-c", "credential.helper=manager", "credential", "fill"], input="protocol=https\nhost=github.com\n\n",
                      capture_output=True, text=True, env={**os.environ, "GIT_TERMINAL_PROMPT": "0"}, timeout=120).stdout
token = next((l[9:] for l in cred.splitlines() if l.startswith("password=")), None)
if not token: sys.exit("Không lấy được đăng nhập GitHub từ Git Credential Manager")
H = {"Authorization": "Bearer " + token, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}


def call(method, url, body=None, headers=None, data=None):
    req = urllib.request.Request(url, data if data is not None else (json.dumps(body).encode() if body is not None else None), {**H, **(headers or {})}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=3600) as r: return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"null")


st, _ = call("GET", f"https://api.github.com/repos/{REPO}/releases/tags/{tag}")
if st == 200: sys.exit(f"Đã có release {tag}: tăng version trong package.json + engine/core.py trước")
prev = git("describe", "--tags", "--abbrev=0", "HEAD^") if git("tag") else ""
notes = sys.argv[1] if len(sys.argv) > 1 else "\n".join("- " + s for s in git("log", "--format=%s", (prev + "..HEAD") if prev else "-15").splitlines())
st, rel = call("POST", f"https://api.github.com/repos/{REPO}/releases", {"tag_name": tag, "target_commitish": head, "name": "VVoice " + version, "body": notes})
if st != 201: sys.exit(f"Tạo release lỗi {st}: {rel and rel.get('message')}")
size = os.path.getsize(exe)
with open(exe, "rb") as f:
    st, asset = call("POST", rel["upload_url"].split("{")[0] + "?name=" + os.path.basename(exe), data=f,
                     headers={"Content-Type": "application/octet-stream", "Content-Length": str(size)})
if st != 201:
    call("DELETE", f"https://api.github.com/repos/{REPO}/releases/{rel['id']}")
    sys.exit(f"Tải file cài lên lỗi {st}: {asset and asset.get('message')} (đã xoá release dở)")
subprocess.run(["git", "-c", "credential.helper=", "-c", "credential.helper=manager", "-C", ROOT, "fetch", "--tags", "-q"], env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
print(f"OK {tag}: {asset['name']} {size / 1048576:.0f} MB, digest {asset.get('digest')}")
