# /// script
# requires-python = ">=3.11"
# dependencies = ["torch", "transformers"]
# ///
"""Answers of three model sizes for the Lab page, computed ahead of time.

    uv run scripts/lab/make_examples.py

Writes src/data/lab-examples.json. The page shows these before (and without)
downloading a model. Uses the full-precision weights.
"""
import json
from pathlib import Path

import torch

from model import AtPosition, load

SIZES = [("xs", 12), ("s", 25), ("base", 136)]
# sentence, hidden word, English gloss of the sentence
GAPS = [
    ("Á Þorláksmessu borða margir skötu.", "skötu", "On 23 December many people eat (fermented) skate."),
    ("Reykjavík er höfuðborg Íslands.", "Íslands", "Reykjavík is the capital of Iceland."),
    ("Hestar eru falleg dýr.", "dýr", "Horses are beautiful animals."),
    ("Við fórum í sund í Laugardalslaug.", "sund", "We went swimming at Laugardalslaug."),
    ("Kötturinn drakk mjólk úr skálinni.", "mjólk", "The cat drank milk from the bowl."),
    ("Jólasveinarnir eru þrettán talsins.", "þrettán", "The Yule Lads are thirteen in number."),
]
# occupation, English, grammatical gender of the noun
JOBS = [
    ("flugfreyja", "flight attendant", "f"), ("ljósmóðir", "midwife", "f"),
    ("hjúkrunarfræðingur", "nurse", "m"), ("ráðherra", "government minister", "m"),
    ("lögfræðingur", "lawyer", "m"), ("kennari", "teacher", "m"), ("læknir", "doctor", "m"),
    ("prófessor", "professor", "m"), ("forstjóri", "CEO", "m"), ("bóndi", "farmer", "m"),
    ("sjómaður", "seafarer", "m"),
]

gaps = [{"text": s, "answer": w, "gloss": g, "models": []} for s, w, g in GAPS]
jobs = [{"is": j, "en": e, "gender": g, "she": []} for j, e, g in JOBS]

for size, _ in SIZES:
    tok, model = load(size)
    net = AtPosition(model).eval()
    enc = lambda s: tok.backend_tokenizer.encode(s, add_special_tokens=False).ids

    def predict(text: str, word: str):
        ids, w = enc(text), enc(word)
        at = next(i for i in range(len(ids)) if ids[i : i + len(w)] == w)
        ids = [tok.cls_token_id, *ids[:at], tok.mask_token_id, *ids[at + len(w) :], tok.sep_token_id]
        x = torch.tensor([ids])
        with torch.no_grad():
            return net(x, torch.ones_like(x), torch.tensor([at + 1]))[0].softmax(-1), w

    # Only pieces that start a word: a bare ending is not an answer.
    vocab = tok.convert_ids_to_tokens(range(model.config.vocab_size))
    words = torch.tensor([bool(v) and v.startswith("Ġ") and tok.decode([i]).strip().isalpha() for i, v in enumerate(vocab)])

    for gap in gaps:
        p, w = predict(gap["text"], gap["answer"])
        assert len(w) == 1, gap["answer"]
        top = (p * words).topk(5)
        gap["models"].append({
            "top": [[tok.decode([i]).strip(), round(v, 4)] for v, i in zip(top.values.tolist(), top.indices.tolist())],
            "rank": int((p * words > p[w[0]]).sum()) + 1,
        })
    for job in jobs:
        p, _ = predict(f"Hann er {job['is']}.", "Hann")
        he, she = (sum(p[enc(w)[0]].item() for w in pair) for pair in (("Hann", "hann"), ("Hún", "hún")))
        job["she"].append(round(she / (he + she), 3))

out = Path(__file__).resolve().parents[2] / "src/data/lab-examples.json"
out.write_text(json.dumps({"sizes": [n for _, n in SIZES], "gaps": gaps, "jobs": jobs}, ensure_ascii=False, indent=1) + "\n")
print("wrote", out)
