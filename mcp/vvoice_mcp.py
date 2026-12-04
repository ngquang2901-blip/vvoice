"""VVoice MCP server: lets an AI assistant (Claude Desktop, Claude Code, Cursor, Hermes...) drive VVoice instead of clicking.

Stdio MCP (JSON-RPC 2.0, one message per line). Python standard library only, so any Python 3.10+ runs it; the app's own
runtime is the usual choice:
    %APPDATA%\\VVoice\\runtime\\.venv\\Scripts\\python.exe  %APPDATA%\\VVoice\\mcp\\vvoice_mcp.py
It talks to the local VVoice engine (http://127.0.0.1:3920) and opens the VVoice app when the engine is not running.

Env: VVOICE_URL (engine base URL), VVOICE_EXE (app path), VVOICE_OUT (default output folder, ~/Documents/VVoice),
     VVOICE_MCP_WAIT (max seconds a tool waits for a long job before handing back a job id; default 1800).
"""
import json, mimetypes, os, re, subprocess, sys, tempfile, threading, time, unicodedata, urllib.error, urllib.parse, urllib.request, uuid, zipfile

VERSION = "1.0.0"
BASE = os.environ.get("VVOICE_URL", "http://127.0.0.1:3920").rstrip("/")
OUT = os.environ.get("VVOICE_OUT") or os.path.join(os.path.expanduser("~"), "Documents", "VVoice")
MAX_WAIT = float(os.environ.get("VVOICE_MCP_WAIT", "1800"))
_out_lock = threading.Lock()


def log(*a):
    print("[vvoice-mcp]", *a, file=sys.stderr, flush=True)


class ToolError(Exception):
    pass


# ---------------- engine HTTP ----------------
def _request(method, path, body=None, files=None, fields=None, timeout=1800, raw=False):
    headers, data = {}, None
    if files is not None:
        bnd = uuid.uuid4().hex; parts = []
        for k, v in (fields or {}).items():
            if v is None: continue
            parts.append(f'--{bnd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        for k, fp in files.items():
            name = os.path.basename(fp); ctype = mimetypes.guess_type(name)[0] or "application/octet-stream"
            with open(fp, "rb") as f: blob = f.read()
            parts.append((f'--{bnd}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"; filename*=UTF-8\'\'{urllib.parse.quote(name)}\r\n'
                          f"Content-Type: {ctype}\r\n\r\n").encode() + blob + b"\r\n")
        data = b"".join(parts) + f"--{bnd}--\r\n".encode(); headers["content-type"] = f"multipart/form-data; boundary={bnd}"
    elif body is not None:
        data = json.dumps(body).encode(); headers["content-type"] = "application/json"
    try:
        r = urllib.request.urlopen(urllib.request.Request(BASE + path, data, headers, method=method), timeout=timeout)
        payload = r.read()
        if raw: return payload, r.headers
        return json.loads(payload or b"null")
    except urllib.error.HTTPError as e:
        txt = e.read().decode("utf-8", "replace")
        try: j = json.loads(txt); msg = j.get("message") or j.get("detail") or txt
        except ValueError: msg = txt
        raise ToolError(f"VVoice báo lỗi ({e.code}): {msg}")


def _engine_up():
    try: return _request("GET", "/health", timeout=3)
    except Exception: return None


def _find_app():
    cands = [os.environ.get("VVOICE_EXE"), os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "VVoice", "VVoice.exe")]
    here = os.path.dirname(os.path.abspath(__file__))  # installed copy lives in <app>/resources/mcp
    cands.append(os.path.join(os.path.dirname(os.path.dirname(here)), "VVoice.exe"))
    return next((c for c in cands if c and os.path.isfile(c)), None)


def ensure_engine():
    h = _engine_up()
    if h: return h
    exe = _find_app()
    if not exe: raise ToolError("VVoice chưa chạy và không tìm thấy VVoice.exe. Hãy mở app VVoice rồi thử lại (hoặc đặt biến VVOICE_EXE).")
    log("engine not running, starting", exe)
    subprocess.Popen([exe], close_fds=True, creationflags=getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0))
    t0 = time.time()
    while time.time() - t0 < 240:
        time.sleep(2)
        h = _engine_up()
        if h: return h
    raise ToolError("Đã mở VVoice nhưng engine chưa sẵn sàng sau 4 phút (lần đầu cài runtime có thể lâu hơn). Thử lại sau.")


def api(method, path, **kw):
    ensure_engine()
    return _request(method, path, **kw)


def wait_job(job_id, progress=None):
    t0 = time.time(); last = None
    while True:
        j = _request("GET", f"/jobs/{job_id}", timeout=30)
        if progress and (j["progress"], j["message"]) != last:
            last = (j["progress"], j["message"]); progress(j["progress"], j["message"])
        if j["status"] == "done": return j["result"]
        if j["status"] == "error": raise ToolError((j.get("error") or {}).get("message") or j.get("message") or "Tác vụ lỗi")
        if time.time() - t0 > MAX_WAIT:
            raise ToolError(f"Tác vụ vẫn đang chạy ({round(j['progress'] * 100)}%: {j['message']}). Gọi job_status với job_id={job_id} để theo dõi tiếp.")
        time.sleep(1.5)


def _plain(s):
    """Lowercase without Vietnamese diacritics, so 'thai' finds 'Tiếng Thái'."""
    s = unicodedata.normalize("NFD", (s or "").replace("đ", "d").replace("Đ", "D"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn").lower().strip()


# ---------------- files ----------------
def _slug(t, n=40):
    t = re.sub(r"\[[^\]]*\]", "", t or "")
    t = re.sub(r"^\d{8}-\d{6}_", "", t)  # do not stack our own timestamps
    t = re.sub(r"[^\w]+", "-", t, flags=re.UNICODE).strip("-").lower()
    return t[:n].rstrip("-") or "vvoice"


def out_path(given, kind, hint, ext):
    if given:
        p = os.path.abspath(os.path.expanduser(given))
        if os.path.isdir(p) or given.endswith(("/", "\\")):
            os.makedirs(p, exist_ok=True); p = os.path.join(p, f"{kind}_{time.strftime('%Y%m%d-%H%M%S')}_{_slug(hint)}.{ext}")
        else:
            os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
            if not os.path.splitext(p)[1]: p += "." + ext
        return os.path.normpath(p)
    d = os.path.normpath(os.path.join(OUT, kind)); os.makedirs(d, exist_ok=True)
    with _out_lock:
        p = os.path.join(d, f"{time.strftime('%Y%m%d-%H%M%S')}_{_slug(hint)}.{ext}"); i = 2
        while os.path.exists(p): p = os.path.join(d, f"{time.strftime('%Y%m%d-%H%M%S')}_{_slug(hint)}_{i}.{ext}"); i += 1
    return p


def save_bytes(p, blob):
    with open(p, "wb") as f: f.write(blob)
    return p


def need_file(p, what="file"):
    p = os.path.abspath(os.path.expanduser(p or ""))
    if not os.path.isfile(p): raise ToolError(f"Không thấy {what}: {p}")
    return p


def _params(a):
    """OmniVoice reading parameters an assistant may pass (same names as the app's Cài đặt → Cách đọc)."""
    p = dict(a.get("params") or {})
    if a.get("seed") is not None: p["seed"] = int(a["seed"])
    return p or None


# ---------------- tools ----------------
TOOLS = []


def tool(name, description, props=None, required=(), destructive=False, readonly=False):
    def deco(fn):
        TOOLS.append({"name": name, "description": description, "fn": fn,
                      "inputSchema": {"type": "object", "properties": props or {}, "required": list(required)},
                      "annotations": {"destructiveHint": destructive, "readOnlyHint": readonly}})
        return fn
    return deco


VOICE = {"type": "string", "description": "Tên hoặc id giọng đã lưu (xem list_voices). Bỏ trống/\"auto\" = OmniVoice tự chọn giọng (hoặc tự thiết kế nếu có instruct)."}
LANG = {"type": "string", "description": "Mã ngôn ngữ (vi, en, ja, …; xem list_languages). Bỏ trống = tự nhận."}
SEED = {"type": "integer", "description": "Seed cố định để đọc lại y hệt; bỏ trống = ngẫu nhiên (kết quả trả về seed đã dùng)."}
SPEED = {"type": "number", "description": "Tốc độ đọc 0.5–2.0 (1 = bình thường)."}
QUALITY = {"type": "string", "enum": ["fast", "balanced", "quality"], "description": "Độ kỹ; bỏ trống = theo Cài đặt."}
PARAMS = {"type": "object", "description": "Tham số OmniVoice nâng cao (guidance_scale 1–4, class_temperature, num_step, t_shift…). Thường để trống."}


@tool("status", "Trạng thái VVoice: phiên bản, GPU/CPU, model đã sẵn sàng chưa, cài đặt hiện tại. Gọi đầu tiên nếu chưa chắc app đang chạy (tự mở app khi cần).", readonly=True)
def t_status(a, ctx):
    h = ensure_engine(); s = _request("GET", "/settings")
    return {"health": h, "settings": s, "output_folder": OUT}


@tool("list_voices", "Danh sách giọng đã lưu trong VVoice (giọng nhân bản và giọng thiết kế).",
      {"query": {"type": "string", "description": "Lọc theo tên (không bắt buộc)."}}, readonly=True)
def t_voices(a, ctx):
    vs = api("GET", "/voices")["voices"]; q = _plain(a.get("query"))
    keep = ("id", "name", "kind", "language", "instruct", "seconds", "tags", "seed")
    return [{k: v.get(k) for k in keep if v.get(k) not in (None, "", [])} for v in vs if q in _plain(v["name"])]


@tool("list_languages", "Các ngôn ngữ đọc được (646) và ngôn ngữ dịch. Nên lọc bằng query vì danh sách dài.",
      {"query": {"type": "string", "description": "Lọc theo mã hoặc tên, vd. 'thai', 'ja'."}}, readonly=True)
def t_langs(a, ctx):
    L = api("GET", "/languages"); q = _plain(a.get("query"))
    f = lambda xs: [{"code": x["code"], "name": x["name"]} for x in xs if not q or q == x["code"].lower() or q in _plain(x["name"])]
    tts = f(L.get("tts") or [])
    return {"tts": tts[:80], "tts_total_matches": len(tts), "translation": f(L.get("translation") or [])}


@tool("speak", "Đọc văn bản thành giọng nói (wav), lưu file và trả đường dẫn. Hỗ trợ thẻ trong văn bản như [laughter], [sigh]. "
      "Văn bản rất dài (sách) dùng make_audiobook.",
      {"text": {"type": "string"}, "voice": VOICE, "language": LANG,
       "instruct": {"type": "string", "description": "Chỉ khi voice = auto: mô tả giọng muốn tạo ngay, vd. 'female, young adult, low pitch' (xem design_options)."},
       "speed": SPEED, "quality": QUALITY, "seed": SEED, "params": PARAMS,
       "output_path": {"type": "string", "description": "File .wav hoặc thư mục để lưu; bỏ trống = ~/Documents/VVoice/speech."}},
      ["text"])
def t_speak(a, ctx):
    body = {"text": a["text"], "voice": a.get("voice") or "auto", "language": a.get("language"), "speed": a.get("speed"),
            "quality": a.get("quality"), "instruct": a.get("instruct"), "params": _params(a)}
    ctx.progress(0.05, "Đang đọc…")
    blob, hd = api("POST", "/speech", body={k: v for k, v in body.items() if v is not None}, raw=True)
    p = save_bytes(out_path(a.get("output_path"), "speech", a["text"], "wav"), blob)
    return {"file": p, "seconds": float(hd.get("x-audio-seconds") or 0), "gen_time": float(hd.get("x-gen-time") or 0),
            "seed": hd.get("x-seed"), "take_id": hd.get("x-take-id"), "note": "Bản này cũng có trong lịch sử trang Đọc văn bản của app."}


@tool("speak_lines", "Đọc nhiều dòng, mỗi dòng ra một file wav riêng (tiện cho kịch bản/video). Trả danh sách file.",
      {"lines": {"type": "array", "items": {"type": "string"}, "description": "Tối đa 500 dòng, mỗi dòng ≤ 600 ký tự."},
       "voice": VOICE, "language": LANG, "instruct": {"type": "string"}, "speed": SPEED, "quality": QUALITY, "seed": SEED, "params": PARAMS,
       "output_dir": {"type": "string", "description": "Thư mục lưu; bỏ trống = ~/Documents/VVoice/lines/<thời gian>."}},
      ["lines"])
def t_lines(a, ctx):
    body = {"lines": a["lines"], "voice": a.get("voice") or "auto", "language": a.get("language"), "speed": a.get("speed"),
            "quality": a.get("quality"), "instruct": a.get("instruct"), "params": _params(a)}
    j = api("POST", "/speech/batch", body={k: v for k, v in body.items() if v is not None})
    rec = wait_job(j["job_id"], ctx.progress)
    d = os.path.normpath(os.path.abspath(os.path.expanduser(a["output_dir"])) if a.get("output_dir") else os.path.join(OUT, "lines", time.strftime("%Y%m%d-%H%M%S")))
    os.makedirs(d, exist_ok=True)
    blob, _ = _request("GET", rec["download"], raw=True)
    with tempfile.TemporaryFile() as tf:
        tf.write(blob); tf.seek(0)
        with zipfile.ZipFile(tf) as z: z.extractall(d); names = z.namelist()
    return {"folder": d, "files": [os.path.join(d, n) for n in names if n.endswith(".wav")], "seconds": rec.get("seconds"), "seed": rec.get("seed")}


@tool("design_options", "Từ khoá mô tả giọng mà OmniVoice hiểu (giới tính, tuổi, cao độ, phong cách, giọng vùng) để dùng trong instruct.", readonly=True)
def t_design_opts(a, ctx):
    return api("GET", "/design/attributes")


@tool("design_voice", "Thiết kế giọng mới từ mô tả (không cần ghi âm): tạo một bản nghe thử, lưu wav. Muốn giữ lại thì truyền save_as "
      "hoặc gọi save_designed_voice với design_id.",
      {"instruct": {"type": "string", "description": "Mô tả bằng từ khoá tiếng Anh, vd. 'male, middle-aged, low pitch, warm' (xem design_options)."},
       "text": {"type": "string", "description": "Câu nghe thử; bỏ trống = một câu mẫu theo ngôn ngữ."}, "language": LANG, "seed": SEED,
       "save_as": {"type": "string", "description": "Đặt tên để lưu luôn thành giọng trong app."},
       "output_path": {"type": "string"}},
      ["instruct"])
def t_design(a, ctx):
    text = a.get("text") or ("Xin chào, đây là giọng nói mới của tôi. Rất vui được gặp bạn." if (a.get("language") or "vi") == "vi"
                             else "Hello, this is my new voice. It is nice to meet you.")
    blob, hd = api("POST", "/design/preview", body={"instruct": a["instruct"], "text": text, "language": a.get("language"), "params": _params(a)}, raw=True)
    p = save_bytes(out_path(a.get("output_path"), "design", a["instruct"], "wav"), blob)
    res = {"file": p, "design_id": hd.get("x-design-id"), "seed": hd.get("x-seed"), "seconds": float(hd.get("x-audio-seconds") or 0)}
    if a.get("save_as"):
        res["saved_voice"] = _request("POST", "/design/save", body={"design_id": res["design_id"], "name": a["save_as"]})
    return res


@tool("save_designed_voice", "Lưu một bản nghe thử từ design_voice thành giọng trong app (dùng lại được ở mọi chỗ).",
      {"design_id": {"type": "string"}, "name": {"type": "string"}}, ["design_id", "name"])
def t_design_save(a, ctx):
    return api("POST", "/design/save", body={"design_id": a["design_id"], "name": a["name"]})


@tool("clone_voice", "Nhân bản giọng từ một file ghi âm (wav/mp3/m4a/mp4…, nên 5–20 giây, một người nói, ít tạp âm) và lưu vào app.",
      {"name": {"type": "string"}, "audio_path": {"type": "string", "description": "Đường dẫn file ghi âm trên máy."},
       "ref_text": {"type": "string", "description": "Lời trong đoạn ghi âm (bỏ trống = tự chép lời)."}, "language": LANG},
      ["name", "audio_path"])
def t_clone(a, ctx):
    ctx.progress(0.1, "Đang tạo giọng…")
    return api("POST", "/voices", files={"audio": need_file(a["audio_path"], "file ghi âm")},
               fields={"name": a["name"], "ref_text": a.get("ref_text"), "language": a.get("language")})


@tool("manage_voice", "Đổi tên hoặc xoá một giọng đã lưu. Chỉ xoá khi người dùng yêu cầu rõ ràng.",
      {"voice": VOICE, "action": {"type": "string", "enum": ["rename", "delete"]}, "new_name": {"type": "string"}},
      ["voice", "action"], destructive=True)
def t_manage(a, ctx):
    vs = api("GET", "/voices")["voices"]; key = (a["voice"] or "").strip().lower()
    v = next((v for v in vs if v["id"] == a["voice"] or v["name"].lower() == key), None)
    if not v: raise ToolError(f"Không có giọng '{a['voice']}'")
    if a["action"] == "delete":
        _request("DELETE", f"/voices/{v['id']}"); return {"deleted": v["name"]}
    if not a.get("new_name"): raise ToolError("Thiếu new_name")
    return _request("PATCH", f"/voices/{v['id']}", body={"name": a["new_name"]})


@tool("transcribe", "Chép lời một file âm thanh/video (Whisper) ra văn bản, kèm phụ đề srt/vtt nếu cần.",
      {"file_path": {"type": "string"}, "language": LANG,
       "format": {"type": "string", "enum": ["txt", "srt", "vtt"], "description": "Định dạng file lưu ra (mặc định txt)."},
       "output_path": {"type": "string"}},
      ["file_path"])
def t_transcribe(a, ctx):
    fp = need_file(a["file_path"]); fmt = a.get("format") or "txt"
    j = api("POST", "/transcriptions", files={"file": fp}, fields={"language": a.get("language")})
    rec = wait_job(j["job_id"], ctx.progress)
    blob, _ = _request("GET", f"/transcriptions/{rec['id']}/export?format={fmt}", raw=True)
    p = save_bytes(out_path(a.get("output_path"), "transcripts", os.path.splitext(os.path.basename(fp))[0], fmt), blob)
    return {"file": p, "language": rec.get("language"), "seconds": rec.get("seconds"), "text": rec.get("text"), "transcription_id": rec["id"],
            "segments": len(rec.get("segments") or [])}


def _seg_view(p):
    return [{"id": s["id"], "start": round(s["start"], 2), "end": round(s["end"], 2), "text": s["text"], "translation": s.get("translation", "")}
            for s in p.get("segments") or []]


@tool("dub_start", "Lồng tiếng bước 1: nạp video/âm thanh, tách giọng khỏi nhạc nền, chép lời rồi dịch tự động. Trả project_id và từng câu "
      "(gốc + bản dịch) để xem/sửa bằng dub_update, sau đó dub_render. Đặt render=true để làm luôn tới video cuối.",
      {"file_path": {"type": "string"}, "target_lang": {"type": "string", "description": "Ngôn ngữ lồng tiếng, vd. vi, en."},
       "source_lang": LANG, "voice": {"type": "string", "description": "Giọng lồng tiếng (tên/id); bỏ trống = nhân bản giọng người nói gốc."},
       "translate": {"type": "string", "enum": ["argos", "llm", "none"], "description": "argos = dịch offline (mặc định); llm = AI đã cấu hình trong app; none = tự điền bản dịch."},
       "keep_background": {"type": "boolean", "description": "Giữ nhạc nền (mặc định có)."},
       "render": {"type": "boolean", "description": "Làm luôn tới file cuối (mặc định false)."},
       "output_path": {"type": "string"}},
      ["file_path", "target_lang"])
def t_dub_start(a, ctx):
    fp = need_file(a["file_path"])
    j = api("POST", "/dub", files={"file": fp}, fields={"source_lang": a.get("source_lang"), "target_lang": a["target_lang"]})
    p = wait_job(j["job_id"], lambda f, m: ctx.progress(f * 0.5, m))
    pid = p["id"]; patch = {}
    if a.get("voice"): patch["voice"] = a["voice"]
    if a.get("keep_background") is not None: patch["keep_background"] = bool(a["keep_background"])
    if patch: p = _request("PATCH", f"/dub/{pid}", body=patch)
    if (a.get("translate") or "argos") != "none":
        j = _request("POST", f"/dub/{pid}/translate", body={"engine": a.get("translate") or "argos"})
        p = wait_job(j["job_id"], lambda f, m: ctx.progress(0.5 + f * 0.2, m))
    if a.get("render"):
        return _dub_render(pid, a.get("strategy"), a.get("output_path"), ctx)
    p = _request("GET", f"/dub/{pid}")
    return {"project_id": pid, "name": p.get("name"), "duration": p.get("duration"), "source_lang": p.get("source_lang"),
            "target_lang": p.get("target_lang"), "segments": _seg_view(p), "next": "Sửa câu dịch bằng dub_update nếu cần, rồi dub_render."}


@tool("dub_update", "Lồng tiếng: sửa bản dịch từng câu (theo id), đổi giọng, bật/tắt nhạc nền của một dự án.",
      {"project_id": {"type": "string"},
       "translations": {"type": "array", "items": {"type": "object", "properties": {"id": {}, "translation": {"type": "string"}}, "required": ["id", "translation"]}},
       "voice": {"type": "string"}, "keep_background": {"type": "boolean"}},
      ["project_id"])
def t_dub_update(a, ctx):
    body = {}
    if a.get("translations"): body["segments"] = a["translations"]
    if a.get("voice") is not None: body["voice"] = a["voice"] or None
    if a.get("keep_background") is not None: body["keep_background"] = bool(a["keep_background"])
    p = api("PATCH", f"/dub/{a['project_id']}", body=body)
    return {"project_id": p["id"], "voice": p.get("voice"), "keep_background": p.get("keep_background"), "segments": _seg_view(p)}


def _dub_render(pid, strategy, output, ctx):
    j = _request("POST", f"/dub/{pid}/render", body={"strategy": strategy or "smart_fit"})
    p = wait_job(j["job_id"], lambda f, m: ctx.progress(0.7 + f * 0.3, m))
    blob, hd = _request("GET", f"/dub/{pid}/download", raw=True)
    ext = "mp4" if p.get("has_video") else "m4a"
    f = save_bytes(out_path(output, "dub", p.get("name") or pid, ext), blob)
    return {"file": f, "project_id": pid, "overflow_s": p.get("overflow_s"), "note": "Dự án cũng có trong trang Lồng tiếng của app."}


@tool("dub_render", "Lồng tiếng bước cuối: đọc các câu dịch bằng giọng đã chọn, ghép với nhạc nền/video, lưu file mp4 (hoặc m4a).",
      {"project_id": {"type": "string"},
       "strategy": {"type": "string", "enum": ["smart_fit", "strict_slot", "stretch"], "description": "smart_fit (mặc định) co giãn vừa khung thời gian từng câu."},
       "output_path": {"type": "string"}},
      ["project_id"])
def t_dub_render(a, ctx):
    ensure_engine()
    return _dub_render(a["project_id"], a.get("strategy"), a.get("output_path"), ctx)


@tool("make_audiobook", "Làm sách nói từ kịch bản dài: '# Tiêu đề' tách chương, [voice:Tên] đổi giọng giữa chừng, [pause 1s] ngắt nghỉ. "
      "Ra m4b (có chương), mp3 hoặc wav.",
      {"script": {"type": "string", "description": "Nội dung (hoặc dùng script_path)."}, "script_path": {"type": "string", "description": "File .txt/.md chứa kịch bản."},
       "voice": VOICE, "title": {"type": "string"}, "author": {"type": "string"},
       "format": {"type": "string", "enum": ["m4b", "mp3", "wav"]}, "paragraph_gap_ms": {"type": "integer"},
       "plan_only": {"type": "boolean", "description": "Chỉ xem trước số chương, số chữ, thời lượng ước tính."},
       "output_path": {"type": "string"}},
      ["voice"])
def t_book(a, ctx):
    script = a.get("script")
    if not script and a.get("script_path"):
        with open(need_file(a["script_path"], "kịch bản"), encoding="utf-8") as f: script = f.read()
    if not (script or "").strip(): raise ToolError("Thiếu script hoặc script_path")
    plan = api("POST", "/audiobook/plan", body={"script": script, "voice": a["voice"]})
    if a.get("plan_only") or plan.get("missing_voices"): return {"plan": plan}
    fmt = a.get("format") or "m4b"
    body = {"script": script, "voice": a["voice"], "title": a.get("title") or "Sách nói", "author": a.get("author") or "", "format": fmt}
    if a.get("paragraph_gap_ms") is not None: body["paragraph_gap_ms"] = a["paragraph_gap_ms"]
    rec = wait_job(_request("POST", "/audiobook", body=body)["job_id"], ctx.progress)
    blob, _ = _request("GET", rec.get("download") or f"/audiobooks/{rec['id']}/download", raw=True)
    return {"file": save_bytes(out_path(a.get("output_path"), "audiobooks", body["title"], fmt), blob), "plan": plan,
            "audiobook_id": rec.get("id"), "seconds": rec.get("seconds")}


@tool("history", "Xem các việc đã làm gần đây trong app: bản đọc (takes), chép lời, dự án lồng tiếng, sách nói.",
      {"kind": {"type": "string", "enum": ["takes", "transcriptions", "dub", "audiobooks"]}, "limit": {"type": "integer"}},
      ["kind"], readonly=True)
def t_history(a, ctx):
    n = int(a.get("limit") or 20); k = a["kind"]
    if k == "takes": return api("GET", f"/takes?limit={n}")["takes"]
    if k == "transcriptions": return api("GET", "/transcriptions")["items"][:n]
    if k == "dub": return api("GET", "/dub")["projects"][:n]
    return api("GET", "/audiobooks")["audiobooks"][:n]


@tool("settings", "Xem hoặc đổi cài đặt: device (auto|cuda|cpu), quality (fast|balanced|quality), asr_model (large-v3|small), "
      "idle_unload_min (0|5|10|30). Không truyền gì = chỉ xem.",
      {"device": {"type": "string", "enum": ["auto", "cuda", "cpu"]}, "quality": QUALITY,
       "asr_model": {"type": "string", "enum": ["large-v3", "small"]}, "idle_unload_min": {"type": "integer", "enum": [0, 5, 10, 30]}})
def t_settings(a, ctx):
    ch = {k: a[k] for k in ("device", "quality", "asr_model", "idle_unload_min") if a.get(k) is not None}
    return api("PATCH", "/settings", body=ch) if ch else api("GET", "/settings")


@tool("free_gpu", "Giải phóng model khỏi bộ nhớ GPU ngay (vd. trước khi chơi game/dựng video). Lần đọc sau tự nạp lại.")
def t_free(a, ctx):
    return api("POST", "/model/unload")


@tool("job_status", "Theo dõi một tác vụ dài khi tool trước báo còn đang chạy (truyền job_id). wait=true để chờ tới khi xong.",
      {"job_id": {"type": "string"}, "wait": {"type": "boolean"}}, ["job_id"], readonly=True)
def t_job(a, ctx):
    ensure_engine()
    if a.get("wait"): return {"status": "done", "result": wait_job(a["job_id"], ctx.progress)}
    return _request("GET", f"/jobs/{a['job_id']}")


# ---------------- MCP stdio protocol ----------------
_wlock = threading.Lock()


def send(msg):
    data = (json.dumps(msg, ensure_ascii=False) + "\n").encode("utf-8")
    with _wlock:
        sys.stdout.buffer.write(data); sys.stdout.buffer.flush()


class Ctx:
    def __init__(self, token): self.token = token

    def progress(self, frac, message=None):
        if self.token is None: return
        send({"jsonrpc": "2.0", "method": "notifications/progress",
              "params": {"progressToken": self.token, "progress": round(float(frac or 0) * 100, 1), "total": 100, **({"message": message} if message else {})}})


def call_tool(mid, params):
    name = params.get("name"); args = params.get("arguments") or {}
    t = next((t for t in TOOLS if t["name"] == name), None)
    if not t:
        send({"jsonrpc": "2.0", "id": mid, "error": {"code": -32602, "message": f"Unknown tool: {name}"}}); return
    try:
        res = t["fn"](args, Ctx((params.get("_meta") or {}).get("progressToken")))
        text = res if isinstance(res, str) else json.dumps(res, ensure_ascii=False, indent=1)
        send({"jsonrpc": "2.0", "id": mid, "result": {"content": [{"type": "text", "text": text}], "isError": False}})
    except ToolError as e:
        send({"jsonrpc": "2.0", "id": mid, "result": {"content": [{"type": "text", "text": str(e)}], "isError": True}})
    except Exception as e:  # never kill the server over one call
        log("tool", name, "failed:", repr(e))
        send({"jsonrpc": "2.0", "id": mid, "result": {"content": [{"type": "text", "text": f"Lỗi: {e}"}], "isError": True}})


INSTRUCTIONS = ("VVoice is the user's local text-to-speech / voice-cloning studio (OmniVoice, 646 languages, personal non-commercial use). "
                "Typical flow: status -> list_voices -> speak / speak_lines / design_voice / clone_voice / transcribe / dub_start+dub_render / make_audiobook. "
                "Outputs are saved as files and their paths are returned; they also appear in the app's history. Reply to the user in Vietnamese.")


def handle(msg):
    mid, method, params = msg.get("id"), msg.get("method"), msg.get("params") or {}
    if method == "initialize":
        want = params.get("protocolVersion") or "2025-06-18"
        ok = want if want in ("2024-11-05", "2025-03-26", "2025-06-18") else "2025-06-18"
        send({"jsonrpc": "2.0", "id": mid, "result": {"protocolVersion": ok, "capabilities": {"tools": {"listChanged": False}},
                                                      "serverInfo": {"name": "vvoice", "title": "VVoice", "version": VERSION}, "instructions": INSTRUCTIONS}})
    elif method == "tools/list":
        send({"jsonrpc": "2.0", "id": mid, "result": {"tools": [{k: t[k] for k in ("name", "description", "inputSchema", "annotations")} for t in TOOLS]}})
    elif method == "tools/call":
        threading.Thread(target=call_tool, args=(mid, params), daemon=True).start()  # long jobs must not block pings
    elif method == "ping":
        send({"jsonrpc": "2.0", "id": mid, "result": {}})
    elif method in ("resources/list", "prompts/list", "resources/templates/list"):
        send({"jsonrpc": "2.0", "id": mid, "result": {method.split("/")[0] if method != "resources/templates/list" else "resourceTemplates": []}})
    elif mid is not None and not method.startswith("notifications/"):
        send({"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Method not found: {method}"}})


def main():
    log("VVoice MCP", VERSION, "engine", BASE)
    for line in sys.stdin.buffer:
        line = line.strip()
        if not line: continue
        try: msg = json.loads(line.decode("utf-8"))
        except ValueError:
            send({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}}); continue
        for m in (msg if isinstance(msg, list) else [msg]):
            try: handle(m)
            except Exception as e: log("bad message:", repr(e))


if __name__ == "__main__":
    main()
