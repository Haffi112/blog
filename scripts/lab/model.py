"""Shared by export_model.py and make_examples.py.

A word is hidden by tokenising the whole sentence first and then replacing the
word's tokens with [MASK]. Typing "[MASK]" into the text instead makes the
tokenizer pad the pieces around it with spaces the model never saw in training.
"""
import torch
from transformers import AutoModelForMaskedLM, AutoTokenizer

REPO = "hafsteinn/icelandic-modernbert-"


def load(size: str):
    tok = AutoTokenizer.from_pretrained(REPO + size)
    model = AutoModelForMaskedLM.from_pretrained(
        REPO + size, attn_implementation="eager", dtype=torch.float32
    ).eval()
    model.config.use_cache = False
    return tok, model


class AtPosition(torch.nn.Module):
    """Logits at one position per row, instead of at every token of every row."""

    def __init__(self, m):
        super().__init__()
        self.m = m

    def forward(self, input_ids, attention_mask, position):
        h = self.m.model(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state
        h = h[torch.arange(h.shape[0]), position].unsqueeze(1)
        # Kept three-dimensional so the export is a MatMul on the shared
        # embedding table; a 2-D input becomes a Gemm, and quantising that
        # stores the table a second time (+8 MB).
        return self.m.decoder(self.m.head(h)).squeeze(1)
