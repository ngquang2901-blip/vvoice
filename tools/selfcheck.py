"""Self-check for the logic that needs no GPU: python selfcheck.py"""
import os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "engine"))
import json, time
from textplan import chunk_text, fit_plan, parse_book, plan_book

# chunking: never over the limit, nothing lost
txt = "Câu một ngắn. " + "Đây là một câu rất dài, có nhiều dấu phẩy, " * 20 + "Hết! Câu cuối?"
ch = chunk_text(txt, 120)
assert all(len(c) <= 120 for c in ch), [len(c) for c in ch]
assert " ".join(ch).split() == txt.split()
assert chunk_text("") == []

# audiobook script
items = parse_book("# Chương 1\nXin chào. [pause 800ms] Tiếp.\n\n[voice:Nam] Tôi là Nam.", "Lan")
says = [(i["say"], i["voice"]) for i in items if "say" in i]
assert says == [("Xin chào.", "Lan"), ("Tiếp.", "Lan"), ("Tôi là Nam.", "Nam")], says
assert items[0] == {"chapter": "Chương 1"} and {"pause_ms": 800} in items

# pause in seconds + plan estimate
it2 = parse_book("# A\nMột hai ba. [pause 0.5s] Bốn.", "Lan")
assert {"pause_ms": 500} in it2, it2
pl = plan_book(it2); assert pl["words"] == 4 and pl["chapters"] == [{"title": "A", "words": 4}] and pl["est_seconds"] > 0.5, pl

# slot fitting
assert fit_plan(2.0, 0, 3)["status"] == "fits"
assert fit_plan(3.6, 0, 3) == {"speed": 1.2, "status": "sped_up"}
assert fit_plan(6.0, 0, 3)["status"] == "overflow"
assert fit_plan(9, 5, None)["status"] == "fits"

from textplan import guess_language
assert guess_language("Trời hôm nay mưa to") == "vi" and guess_language("Cô giáo dặn") == "vi"
assert guess_language("Hello there") is None and guess_language("Café à la crème, très élégant") is None
# audio cleaning: a breath between two vowels is muted, the vowels survive, length and peak are safe
import numpy as np
from audioclean import breaths, clean, ref_problem
sr = 24000; t = np.arange(int(0.6 * sr)) / sr
vowel = (0.5 * np.sin(2 * np.pi * 120 * t) + 0.25 * np.sin(2 * np.pi * 240 * t)).astype(np.float32)
rng = np.random.default_rng(0)
breath = np.convolve(rng.standard_normal(int(0.3 * sr)), np.ones(3) / 3, "same").astype(np.float32) * 0.15  # ~20 dB under the vowels, like the breaths measured in real references
x = np.concatenate([vowel, breath, vowel * 1.6])  # second vowel peaks > 1.0
assert breaths(x, sr), "breath not detected"
y = clean(x, sr)
assert len(y) == len(x) and np.abs(y).max() <= 0.95 + 1e-6
b0, b1 = len(vowel) + int(0.05 * sr), len(vowel) + int(0.25 * sr)
assert np.sqrt(np.mean(y[b0:b1] ** 2)) < 0.1 * np.sqrt(np.mean(x[b0:b1] ** 2)), "breath not muted"
assert np.sqrt(np.mean(y[: len(vowel)] ** 2)) > 0.7 * np.sqrt(np.mean(x[: len(vowel)] ** 2)), "vowel lost"  # only the peak cap (0.79x) applies
crackle = vowel.copy(); crackle[::400] = 0.9
assert ref_problem(crackle, sr) and ref_problem(np.tile(vowel, 3), sr) is None
# Whisper words -> one segment per sentence (end punctuation or a 0.8 s pause)
from types import SimpleNamespace as W
import core
ws = [W(word=" Hello", start=0.0, end=0.4), W(word=" there.", start=0.4, end=0.8), W(word=" Next", start=0.9, end=1.2),
      W(word=" one", start=2.5, end=2.8), W(word=" ends", start=2.8, end=3.1)]
ss = core.sentences([W(words=ws[:3]), W(words=ws[3:])])
assert [(x["start"], x["end"], x["text"]) for x in ss] == [(0.0, 0.8, "Hello there."), (0.9, 1.2, "Next"), (2.5, 3.1, "one ends")], ss
assert [x["id"] for x in ss] == [0, 1, 2] and core.sentences([]) == []
# VVoice: all OmniVoice languages, design attributes, generation params, numbers -> words
assert len(core.ALL_LANG_EN) > 600 and core.lang_ok("vi") and core.lang_ok("yue") and not core.lang_ok("xx-nope")
g = {x["id"]: x["items"] for x in core.design_attributes()}
assert g["gender"] == ["male", "female"] and "british accent" in g["accent"] and "whisper" in g["style"], g
cp = core.clean_params({"num_step": "999", "guidance_scale": -3, "seed": "7", "evil": 1, "denoise": 0})
assert cp == {"num_step": 64, "guidance_scale": 0.0, "seed": 7, "denoise": False}, cp
assert core.normalize_numbers("[B EY1 S] x", "en") == "[B EY1 S] x"
try:
    import num2words  # noqa: F401
    assert core.normalize_numbers("Có 25 người", "vi") == "Có hai mươi lăm người", core.normalize_numbers("Có 25 người", "vi")
    assert core.normalize_numbers("2026年", "zh") == "2026年"
except ImportError:
    print("(num2words chưa cài: bỏ qua kiểm tra đọc số)")
print("selfcheck OK")
