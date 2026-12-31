"""Render the Pages card lists from one Markdown file per card."""
from html import escape
from pathlib import Path
import re

DOCS = Path(__file__).resolve().parents[1] / "docs"
FIELDS = {"分类", "详情", "负责人", "输入", "输出", "目标", "奖金", "周期"}
META_ORDER = ("负责人", "输入", "输出", "奖金", "目标", "周期")


def card_markup(path, section):
    title, summary, metadata = path.read_text(encoding="utf-8").strip().split("\n\n", 2)
    if not title.startswith("# "):
        raise ValueError(f"{path}: expected a Markdown title")
    fields = {}
    for line in metadata.splitlines():
        match = re.fullmatch(r"- ([^：]+)：(.+)", line)
        if not match or match[1] not in FIELDS or match[1] in fields:
            raise ValueError(f"{path}: invalid or repeated field: {line}")
        fields[match[1]] = match[2].strip()
    title = escape(title[2:])
    href = fields["详情"]
    detail_dir = "challenges" if section == "projects" else "knowledge"
    if not re.fullmatch(rf"{detail_dir}/[a-z0-9-]+\.html", href) or not (DOCS / href).is_file():
        raise ValueError(f"{path}: invalid detail path: {href}")
    category = escape(fields["分类"])
    description = escape(" ".join(summary.split()))
    meta = "".join(
        f"<div><dt>{key}</dt><dd>{escape(fields[key])}</dd></div>"
        for key in META_ORDER if key in fields
    )
    if section == "projects":
        has_challenge = all(key in fields for key in ("奖金", "目标", "周期"))
        has_breakdown = all(key in fields for key in ("负责人", "输入", "输出"))
        if not (has_challenge or has_breakdown):
            raise ValueError(f"{path}: project cards require 奖金、目标、周期 or 负责人、输入、输出")
    return href, f"""<li class="ranked-card" data-detail="{href}">
  <span class="card-rank" data-card-rank aria-hidden="true"></span>
  <div class="card-content">
    <span class="kicker">{category}</span>
    <h3><a href="{href}">{title}</a></h3>
    <p>{description}</p>
    {f'<dl class="card-facts">{meta}</dl>' if meta else ''}
  </div>
  <div class="card-actions">
    <button class="card-like" type="button" aria-pressed="false" aria-label="点赞 · {title}" data-like>
      <span data-like-icon aria-hidden="true">♡</span>
      <span data-heat-count aria-live="polite">0</span>
      <span data-like-text aria-hidden="true">点赞</span>
    </button>
    <a class="card-link" href="{href}">查看详情 ↗</a>
  </div>
</li>"""


def build():
    for section in ("projects", "knowledge"):
        entries = [
            card_markup(path, section)
            for path in sorted((DOCS / "cards" / section).glob("*.md"))
        ]
        if len({href for href, _ in entries}) != len(entries):
            raise ValueError(f"{section}: multiple cards point to the same detail")
        page = DOCS / f"{section}.html"
        source = page.read_text(encoding="utf-8")
        markup = "\n".join(card for _, card in entries)
        rendered, count = re.subn(
            r"<!-- cards:start -->.*?<!-- cards:end -->",
            lambda _: f"<!-- cards:start -->\n{markup}\n<!-- cards:end -->",
            source, flags=re.S,
        )
        if count != 1:
            raise ValueError(f"{page}: expected one pair of card template markers")
        page.write_text(rendered, encoding="utf-8")


if __name__ == "__main__":
    build()
