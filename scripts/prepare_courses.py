import json
import re
import shutil
import struct
from collections import Counter
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
GENAI_ROOT = ROOT_DIR / "generative-ai-for-beginners"
SRC_ZH_DIR = GENAI_ROOT / "translations" / "zh-CN"
OUT_ASSETS_DIR = ROOT_DIR / "web" / "public" / "course-assets"
OUT_ZH_JSON_PATH = ROOT_DIR / "web" / "src" / "data" / "courses.generated.json"
OUT_EN_JSON_PATH = ROOT_DIR / "web" / "src" / "data" / "courses.en.generated.json"

FALLBACK_TITLES_ZH = {
    "16-open-source-models": "开源大语言模型",
}

FALLBACK_TITLES_EN = {
    "16-open-source-models": "Open Source Models",
}

PHASES_ZH = [
    (1, 5, "phase-1", "第一阶段：生成式 AI 基础与提示工程"),
    (6, 12, "phase-2", "第二阶段：构建生成式 AI 应用"),
    (13, 18, "phase-3", "第三阶段：安全、RAG、智能体与微调"),
    (19, 21, "phase-4", "第四阶段：小型与开源前沿模型"),
]

PHASES_EN = [
    (1, 5, "phase-1", "Phase 1: GenAI Fundamentals & Prompt Engineering"),
    (6, 12, "phase-2", "Phase 2: Building Generative AI Applications"),
    (13, 18, "phase-3", "Phase 3: Security, RAG, Agents & Fine-Tuning"),
    (19, 21, "phase-4", "Phase 4: Small & Open-Weight Frontier Models"),
]

BUILTIN_DIAGRAMS = {
    "20-mistral": "mistral-moe",
    "21-meta": "meta-llama",
}

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}


def get_image_dimensions(path: Path) -> tuple[int, int]:
    data = path.read_bytes()
    ext = path.suffix.lower()
    if ext == ".png" and len(data) >= 24 and data[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", data[16:24])
    if ext in (".jpg", ".jpeg"):
        i = 2
        while i < len(data) - 9:
            if data[i] != 0xFF:
                break
            marker = data[i + 1]
            if marker in (0xC0, 0xC1, 0xC2):
                h, w = struct.unpack(">HH", data[i + 5 : i + 9])
                return (w, h)
            seg_len = struct.unpack(">H", data[i + 2 : i + 4])[0]
            i += 2 + seg_len
    if ext == ".webp" and len(data) >= 30 and data[:4] == b"RIFF":
        chunk = data[12:16]
        if chunk == b"VP8X":
            w = 1 + int.from_bytes(data[24:27], "little")
            h = 1 + int.from_bytes(data[27:30], "little")
            return (w, h)
        if chunk == b"VP8L":
            b = int.from_bytes(data[21:25], "little")
            return ((b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1)
        if chunk == b"VP8 ":
            w, h = struct.unpack("<HH", data[26:30])
            return (w & 0x3FFF, h & 0x3FFF)
    if ext == ".gif" and len(data) >= 10:
        return struct.unpack("<HH", data[6:10])
    return (0, 0)


def build_original_image_index() -> list[Path]:
    orig_files: list[Path] = []
    for p in GENAI_ROOT.rglob("*"):
        if not p.is_file() or p.suffix.lower() not in IMAGE_EXTS:
            continue
        rel_parts = p.relative_to(GENAI_ROOT).parts
        if rel_parts[0] in ("translated_images", "translations"):
            continue
        orig_files.append(p)
    return sorted(orig_files)


def resolve_original_english_image(
    src_img: Path, course_id: str, orig_index: list[Path]
) -> Path:
    m = re.match(r"^(.+)\.[0-9a-f]{16}\.webp$", src_img.name, flags=re.IGNORECASE)
    target_stem = m.group(1) if m else src_img.stem

    en_course_dir = GENAI_ROOT / course_id
    course_matches = [
        p
        for p in orig_index
        if p.is_relative_to(en_course_dir) and p.stem.lower() == target_stem.lower()
    ]
    if course_matches:
        return course_matches[0]

    global_matches = [p for p in orig_index if p.stem.lower() == target_stem.lower()]
    if global_matches:
        return global_matches[0]

    raise FileNotFoundError(
        f"Cannot map image to original English file for {course_id}: {src_img.name}"
    )


def get_phase(number: int, lang: str) -> tuple[str, str]:
    phases = PHASES_EN if lang == "en" else PHASES_ZH
    for start, end, phase_id, phase_title in phases:
        if start <= number <= end:
            return phase_id, phase_title
    return phases[-1][2], phases[-1][3]


def strip_translator_footer(text: str) -> str:
    patterns = [
        r"\n---\s*\n+\*\*免责声明\*\*：[\s\S]*$",
        r"\n---\s*\n+\*\*Disclaimer\*\*[\s\S]*$",
        r"\n<!--\s*CO-OP TRANSLATOR OTHER START\s*-->[\s\S]*?<!--\s*CO-OP TRANSLATOR OTHER END\s*-->",
        r"\n\[!NOTE\]\s*\n>\s*.*?(co-op-translator|machine translation)[\s\S]*$",
    ]
    cleaned = text
    for pat in patterns:
        cleaned = re.sub(pat, "", cleaned, flags=re.IGNORECASE)
    return cleaned.strip()


def extract_video_and_clean_banners(text: str) -> tuple[str, str | None]:
    video_url = None

    def _replace_linked_img(match: re.Match[str]) -> str:
        nonlocal video_url
        alt = match.group(1)
        img_path = match.group(2)
        href = match.group(3)
        if not video_url and ("youtu.be" in href or "youtube.com" in href or "aka.ms" in href):
            video_url = href
        return f"![{alt}]({img_path})"

    cleaned = re.sub(
        r"\[!\[([^\]]*)\]\(([^)]+)\)\]\((https?://[^)]+)\)",
        _replace_linked_img,
        text,
    )
    cleaned = re.sub(r"^\s*>?\s*_\(点击上方图片观看.*?\)_\s*$", "", cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r"^\s*>?\s*_\(Click the image above to view.*?\)_\s*$", "", cleaned, flags=re.MULTILINE | re.IGNORECASE)
    return cleaned, video_url


def rewrite_links_and_copy_images(
    text: str,
    course_dir: Path,
    course_id: str,
    orig_index: list[Path],
    copied_records: list[tuple[str, Path]],
) -> str:
    asset_target_dir = OUT_ASSETS_DIR / course_id
    asset_target_dir.mkdir(parents=True, exist_ok=True)

    def _copy_and_get_public_path(raw_url: str) -> str:
        rel_part = raw_url.split("?")[0].split("#")[0]
        src_img = (course_dir / rel_part).resolve()
        if not src_img.exists():
            candidate_name = Path(rel_part).name
            orig_img = resolve_original_english_image(Path(candidate_name), course_id, orig_index)
        else:
            orig_img = resolve_original_english_image(src_img, course_id, orig_index)

        dest_name = orig_img.name
        dest_img = asset_target_dir / dest_name
        shutil.copy2(orig_img, dest_img)
        public_path = f"/course-assets/{course_id}/{dest_name}"
        if not any(p == public_path for p, _ in copied_records):
            copied_records.append((public_path, dest_img))
        return public_path

    def _replace_md_image(match: re.Match[str]) -> str:
        alt = match.group(1).strip()
        raw_url = match.group(2).strip()
        if raw_url.startswith("http://") or raw_url.startswith("https://") or raw_url.startswith("/course-assets/"):
            return match.group(0)
        return f"![{alt}]({_copy_and_get_public_path(raw_url)})"

    text = re.sub(r"!\[([^\]]*)\]\(([^)]+)\)", _replace_md_image, text)

    def _replace_html_img(match: re.Match[str]) -> str:
        prefix, raw_url, suffix = match.group(1), match.group(2), match.group(3)
        if raw_url.startswith("http://") or raw_url.startswith("https://") or raw_url.startswith("/course-assets/"):
            return match.group(0)
        return f"{prefix}{_copy_and_get_public_path(raw_url)}{suffix}"

    text = re.sub(r'(<img\b[^>]*\bsrc=["\'])([^"\']+)(["\'][^>]*>)', _replace_html_img, text, flags=re.IGNORECASE)

    def _replace_sibling_link(match: re.Match[str]) -> str:
        label = match.group(1)
        target_course = match.group(2)
        return f"[{label}](#/course/{target_course})"

    text = re.sub(
        r"\[([^\]]+)\]\(\.\./((?:0[1-9]|1[0-9]|2[01])-[a-z0-9-]+)/README\.md[^)]*\)",
        _replace_sibling_link,
        text,
        flags=re.IGNORECASE,
    )
    return text


def summarize_markdown(markdown_text: str, lang: str) -> str:
    lines = markdown_text.splitlines()
    paragraphs: list[str] = []
    limit = 140 if lang == "en" else 90
    max_len = 155 if lang == "en" else 105
    for line in lines:
        s = line.strip()
        if not s:
            continue
        if s.startswith("#") or s.startswith("![") or s.startswith("```") or s.startswith("<") or s.startswith("|") or s.startswith("---"):
            continue
        if s.startswith(">"):
            s = s.lstrip("> ").strip()
        if s.startswith("- ") or s.startswith("* "):
            continue
        clean = re.sub(r"<[^>]+>", "", s)
        clean = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", clean)
        clean = re.sub(r"[*_`]", "", clean).strip()
        if len(clean) >= 18:
            paragraphs.append(clean)
            if len(" ".join(paragraphs)) >= limit:
                break
    summary = " ".join(paragraphs)
    if len(summary) > max_len:
        summary = summary[: max_len - 3].rstrip("，。、；,. ") + "..."
    if summary:
        return summary
    return (
        "Explore core Generative AI concepts and hands-on engineering workflows."
        if lang == "en"
        else "深入学习本节生成式 AI 核心原理与工程实践。"
    )


def split_into_tasks(body: str, course_num: int, lang: str) -> list[dict]:
    lines = body.splitlines()
    sections: list[tuple[str, list[str]]] = []
    default_intro = "Course Overview" if lang == "en" else "课程导览"
    current_title = default_intro
    current_lines: list[str] = []
    in_code_block = False

    for line in lines:
        stripped = line.strip()
        if stripped.startswith("```"):
            in_code_block = not in_code_block
            current_lines.append(line)
            continue

        if not in_code_block and re.match(r"^##\s+(.+)$", line):
            content_str = "\n".join(current_lines).strip()
            if content_str:
                sections.append((current_title, current_lines))
            current_title = re.sub(r"^##\s+", "", line).strip()
            current_lines = []
        else:
            current_lines.append(line)

    if "\n".join(current_lines).strip():
        sections.append((current_title, current_lines))

    merged_sections: list[tuple[str, str]] = []
    for idx, (title, sec_lines) in enumerate(sections):
        sec_md = "\n".join(sec_lines).strip()
        if idx == 0 and title == default_intro and len(sections) > 1:
            non_img_text = re.sub(r"!\[[^\]]*\]\([^)]+\)", "", sec_md).strip()
            if len(non_img_text) < 40:
                next_title, next_lines = sections[1]
                sections[1] = (next_title, sec_lines + [""] + next_lines)
                continue
        merged_sections.append((title, sec_md))

    tasks = []
    for order, (title, md) in enumerate(merged_sections, start=1):
        tasks.append(
            {
                "id": f"{course_num:02d}-task-{order}",
                "order": order,
                "title": title,
                "markdown": md,
            }
        )
    return tasks


def build_courses_for_lang(
    lang: str, base_dir: Path, orig_index: list[Path], all_copied_records: list[tuple[str, Path]]
) -> list[dict]:
    fallback_titles = FALLBACK_TITLES_EN if lang == "en" else FALLBACK_TITLES_ZH
    course_dirs = sorted(
        [d for d in base_dir.iterdir() if d.is_dir() and re.match(r"^(0[1-9]|1[0-9]|2[01])-", d.name)],
        key=lambda p: p.name,
    )

    courses = []
    for course_dir in course_dirs:
        course_id = course_dir.name
        course_num = int(course_id[:2])
        readme_path = course_dir / "README.md"
        raw_md = readme_path.read_text(encoding="utf-8")

        raw_md = strip_translator_footer(raw_md)
        raw_md, video_url = extract_video_and_clean_banners(raw_md)

        lines = raw_md.splitlines()
        title = fallback_titles.get(course_id, course_id)
        body_lines = []
        found_h1 = False
        for line in lines:
            if not found_h1 and re.match(r"^#\s+(.+)$", line):
                title = re.sub(r"^#\s+", "", line).strip()
                found_h1 = True
            else:
                body_lines.append(line)

        body = "\n".join(body_lines).strip()
        course_copied: list[tuple[str, Path]] = []
        body = rewrite_links_and_copy_images(body, course_dir, course_id, orig_index, course_copied)
        for rec in course_copied:
            if not any(p == rec[0] for p, _ in all_copied_records):
                all_copied_records.append(rec)

        tasks = split_into_tasks(body, course_num, lang)
        phase_id, phase_title = get_phase(course_num, lang)
        description = summarize_markdown(body, lang)

        courses.append(
            {
                "id": course_id,
                "number": course_num,
                "code": f"{course_num:02d}",
                "title": title,
                "description": description,
                "phaseId": phase_id,
                "phaseTitle": phase_title,
                "videoUrl": video_url,
                "builtInDiagram": BUILTIN_DIAGRAMS.get(course_id),
                "imageCount": len(course_copied),
                "tasks": tasks,
            }
        )
    return courses


def validate_courses(courses: list[dict], label: str) -> None:
    assert len(courses) == 21, f"[{label}] Expected 21 courses, got {len(courses)}"
    for c in courses:
        assert len(c["tasks"]) >= 4, f"[{label}] Course {c['id']} has too few tasks: {len(c['tasks'])}"
        for t in c["tasks"]:
            for img_ref in re.findall(r"!\[[^\]]*\]\((/course-assets/[^)]+)\)", t["markdown"]):
                assert not re.search(r"\.[0-9a-f]{16}\.webp$", img_ref, re.I), f"[{label}] Translated img: {img_ref}"
                disk_file = ROOT_DIR / "web" / "public" / img_ref.lstrip("/")
                assert disk_file.exists(), f"[{label}] Missing copied asset {disk_file}"


def main() -> None:
    if OUT_ASSETS_DIR.exists():
        shutil.rmtree(OUT_ASSETS_DIR)
    OUT_ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    OUT_ZH_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)

    orig_index = build_original_image_index()
    all_copied_records: list[tuple[str, Path]] = []

    zh_courses = build_courses_for_lang("zh", SRC_ZH_DIR, orig_index, all_copied_records)
    en_courses = build_courses_for_lang("en", GENAI_ROOT, orig_index, all_copied_records)

    validate_courses(zh_courses, "zh")
    validate_courses(en_courses, "en")

    OUT_ZH_JSON_PATH.write_text(json.dumps(zh_courses, ensure_ascii=False, indent=2), encoding="utf-8")
    OUT_EN_JSON_PATH.write_text(json.dumps(en_courses, ensure_ascii=False, indent=2), encoding="utf-8")

    ext_counts = Counter(p.suffix.lower() for _, p in all_copied_records)
    print(f"Prepared ZH ({len(zh_courses)} courses, {sum(len(c['tasks']) for c in zh_courses)} tasks) & EN ({len(en_courses)} courses, {sum(len(c['tasks']) for c in en_courses)} tasks), {len(all_copied_records)} original images ({dict(ext_counts)}).")


if __name__ == "__main__":
    main()
