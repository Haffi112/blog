# /// script
# requires-python = ">=3.11"
# dependencies = ["torch", "transformers", "onnx", "onnxruntime", "onnxscript", "numpy"]
# ///
"""Export the Lab's language model for the browser.

    uv run scripts/lab/export_model.py

Writes public/models/icelandic-modernbert-s/model.onnx.gz.bin (8-bit weights,
gzipped; ".bin" so no server mistakes it for transport compression) and
tokenizer.json. Bump MODEL_VERSION in src/lab/worker.ts afterwards, or
returning visitors keep the copy in their browser cache.
"""
import gzip
import tempfile
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
from onnxruntime.quantization import QuantType, quantize_dynamic

from model import AtPosition, load

SIZE = "s"
OUT = Path(__file__).resolve().parents[2] / f"public/models/icelandic-modernbert-{SIZE}"
OUT.mkdir(parents=True, exist_ok=True)

tok, model = load(SIZE)
wrapped = AtPosition(model).eval()
enc = tok(["Hestar eru falleg dýr.", "Á jólunum borðum við saman heima hjá ömmu."], return_tensors="pt", padding=True)
ids, mask, pos = enc["input_ids"], enc["attention_mask"], torch.tensor([2, 3])
b, n = torch.export.Dim("batch"), torch.export.Dim("tokens", max=1024)

with tempfile.TemporaryDirectory() as tmp:
    full, small = Path(tmp) / "full.onnx", Path(tmp) / "small.onnx"
    torch.onnx.export(
        wrapped, (ids, mask, pos), str(full),
        input_names=["input_ids", "attention_mask", "position"], output_names=["logits"],
        dynamic_shapes={"input_ids": {0: b, 1: n}, "attention_mask": {0: b, 1: n}, "position": {0: b}},
        dynamo=True, external_data=False, verbose=False,
    )
    quantize_dynamic(str(full), str(small), weight_type=QuantType.QUInt8)
    feed = {"input_ids": ids.numpy(), "attention_mask": mask.numpy(), "position": pos.numpy()}
    want = wrapped(ids, mask, pos).detach().numpy()
    exact = ort.InferenceSession(str(full)).run(None, feed)[0]
    assert np.abs(want - exact).max() < 1e-2, "the exported model disagrees with the original"
    data = gzip.compress(small.read_bytes(), 9, mtime=0)

(OUT / "model.onnx.gz.bin").write_bytes(data)
tok.backend_tokenizer.save(str(OUT / "tokenizer.json"), pretty=False)
print(f"{len(data) / 1e6:.1f} MB written to {OUT}")
