#!/usr/bin/env python3
"""
Fetch genuine Minecraft Dungeons 1 item renders, enchantment icons, and currency
icons from minecraft.wiki MediaWiki API, convert them to crisp transparent WebP
sprites under public/{items,enchants,currencies}/, generate visual contact sheets
in /tmp for inspection, and emit src/assets/imageManifest.ts.
"""

from __future__ import annotations

import concurrent.futures
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC_DATA = ROOT / "src" / "data"
PUBLIC_ITEMS = ROOT / "public" / "items"
PUBLIC_ENCHANTS = ROOT / "public" / "enchants"
PUBLIC_CURRENCIES = ROOT / "public" / "currencies"
MANIFEST_PATH = ROOT / "src" / "assets" / "imageManifest.ts"

SCRATCH_IMAGES = Path(
    "/home/antigravity/.gemini/jetski/brain/3c91a74946aea3dfe555693b1fd02552/scratch/MCDSaveEdit/MCDSaveEdit/Images"
)

API_URL = "https://minecraft.wiki/api.php"
USER_AGENT = "MCDSaveEditorAssetPipeline/1.0 (https://github.com/mcd-save-editor; non-commercial asset fetch)"

# Curated wiki page/file overrides for entries whose catalog nameEn differs
# from the exact minecraft.wiki Dungeons: page title or lacks a pageimage.
ITEM_TITLE_OVERRIDES: Dict[str, List[str]] = {
    "CowardsArmor_Unique1": ["Dungeons:Curious Armor", "Dungeons:Ender Armor"],
    "MountaineerAxe": ["Dungeons:Mountaineer Pick", "Dungeons:Mountaineer Axe"],
    "TheMonkeyMotivator": ["Dungeons:The Monkey Motivator", "Dungeons:Monkey Motivator"],
    "GoldenAxe": ["Dungeons:Golden Axe"],
    "GoldenSword": ["Dungeons:Golden Sword"],
    "StoneSword": ["Dungeons:Stone Sword"],
    "Ladle": ["Dungeons:Ladle"],
    "TotemOfSoulProtection": ["Dungeons:Totem of Soul Protection"],
    "GiftBox": ["Dungeons:Gift Box"],
    "SkeletonHammer": ["Dungeons:Bonehead Hammer"],
    "SoulScythe_Spooky2": ["Dungeons:Skull Scythe"],
    "Spear_Spooky2": ["Dungeons:Spine-Chill Spear"],
    "BubbleBow_Spooky2": ["Dungeons:Gloopy Bow"],
    "MercenaryArmor_Spooky2": ["Dungeons:Hungriest Horror"],
    "GhostArmor_Spooky2": ["Dungeons:Cloaked Skull"],
    "FullPlateArmor_Spooky2": ["Dungeons:Cauldron Armor"],
    "BatCrossbow": ["Dungeons:Shrieking Crossbow"],
    "CorruptedBeacon_Spooky1": ["Dungeons:Corrupted Pumpkin"],
}

# Explicit File: overrides verified via visual contact-sheet inspection
# (prevents mob-page redirects like StoneSword->Wither Skeleton, Ladle->Chef,
# texture swatch pixels on GoldenAxe/GoldenSword, and unlocks Radiance Shot).
ITEM_FILE_OVERRIDES: Dict[str, str] = {
    "GoldenAxe": "File:DungeonsItemSprite golden-axe.png",
    "GoldenSword": "File:DungeonsItemSprite golden-sword.png",
    "StoneSword": "File:DungeonsItemSprite nether-sword.png",
    "Ladle": "File:MCD Ladle.png",
    "MountaineerAxe": "File:DungeonsItemSprite mountaineer-axe.png",
}

ENCHANT_FILE_OVERRIDES: Dict[str, str] = {
    "RadianceRanged": "File:MCD Radiance Ranged.png",
}

EXCLUDED_IDS = {
    ("enchant", "Unset"),
    ("enchant", "ShadowBarb"),  # Wiki only has generic enchantment-common swirl placeholder
}

ENCHANT_TITLE_OVERRIDES: Dict[str, List[str]] = {
    "JunglePoisonMelee": ["Dungeons:Jungle Poison"],
    "JunglePoisonRanged": ["Dungeons:Jungle Poison"],
    "HuntingBowEnchantment": ["Dungeons:Hunting Bow"],
    "SlowBowEnchantment": ["Dungeons:Snow Bow"],
    "MultiDodge": ["Dungeons:Multi-Roll", "Dungeons:Multi Roll"],
    "PotionThirstMelee": ["Dungeons:Refreshment"],
    "PotionThirstRanged": ["Dungeons:Refreshment"],
    "PotionFortification": ["Dungeons:Potion Barrier"],
    "EmeraldDivination": ["Dungeons:Lucky Explorer"],
    "ResurrectionSurge": ["Dungeons:Life Boost"],
    "Celerity": ["Dungeons:Cool Down"],
    "Deflecting": ["Dungeons:Deflect"],
    "Flee": ["Dungeons:Rush"],
    "SpiritSpeed": ["Dungeons:Soul Speed"],
    "BaneOfIllagers": ["Dungeons:Illager's Bane"],
    "ShadowBarb": [],
    "Unset": [],
}

CURRENCY_TITLE_OVERRIDES: Dict[str, List[str]] = {
    "Emerald": ["Dungeons:Emerald"],
    "Gold": ["Dungeons:Gold"],
    "EyeOfEnder": ["Dungeons:Eye of Ender", "Eye of Ender"],
    "DiamondDust": ["Dungeons:Diamond Dust"],
}

CURRENCY_FILE_CANDIDATES: Dict[str, List[str]] = {
    "Emerald": [
        "File:Emerald (Dungeons).png",
        "File:MCD Emerald.png",
        "File:Emerald_(MCD).png",
        "File:Emerald JE3 BE3.png",
    ],
    "Gold": [
        "File:Gold (Dungeons).png",
        "File:Gold MCD.png",
        "File:MCD Gold.png",
        "File:Gold Ingot (Dungeons).png",
        "File:Gold Ingot JE4 BE2.png",
    ],
    "EyeOfEnder": [
        "File:Eye of Ender (Dungeons).png",
        "File:MCD Eye of Ender.png",
        "File:Eye of Ender JE2 BE2.png",
    ],
    "DiamondDust": [
        "File:Diamond Dust (Dungeons).png",
        "File:Diamond Dust MCD.png",
        "File:MCD Diamond Dust.png",
        "File:Diamond Dust.png",
    ],
}

# Known local fallback filenames from MCDSaveEdit scratch repo (only used if wiki misses)
CURRENCY_LOCAL_FALLBACK: Dict[str, Path] = {
    "Emerald": SCRATCH_IMAGES / "Emerald.png",
    "Gold": SCRATCH_IMAGES / "Gold.png",
    "EyeOfEnder": SCRATCH_IMAGES / "EyeOfEnder.png",
}

BAD_FILE_KEYWORDS = (
    "disambig",
    "sprite",
    "logo",
    "banner",
    "screenshot",
    "gameplay",
    "video",
    "sound",
    "audio",
    "concept",
    "artwork",
    "key_art",
    "key art",
    "poster",
    "trailer",
    "card",
    "sticker",
    "plush",
    "toy",
    "lego",
    "cosplay",
    "twitter",
    "discord",
    "youtube",
    "wiki",
    "flag",
    "face",
    "head",
    "skin",
    "cape",
    "pet",
    "mob",
    "animation",
    "gif",
)


@dataclass
class CatalogEntry:
    kind: str  # 'item' | 'enchant' | 'currency'
    id: str
    name_en: str
    category: str = ""
    rarity: str = ""
    unobtainable: bool = False
    aliases: List[str] = field(default_factory=list)
    exclusive: bool = False


def extract_str_field(obj: str, key: str) -> Optional[str]:
    m = re.search(rf"""\b{key}\s*:\s*(['"])((?:\\.|(?!\1).)*)\1""", obj)
    if not m:
        return None
    return m.group(2).replace("\\'", "'").replace('\\"', '"')


def extract_aliases(obj: str) -> List[str]:
    m = re.search(r"\baliases\s*:\s*\[([^\]]*)\]", obj)
    if not m:
        return []
    return re.findall(r"""['"]([^'"]+)['"]""", m.group(1))


def parse_ts_array(ts_text: str, kind: str) -> List[CatalogEntry]:
    entries: List[CatalogEntry] = []
    # Match single-line or multi-line object literals with an `id:` field
    for m in re.finditer(r"\{([^{}]*\bid\s*:\s*['\"][^'\"]+['\"][^{}]*)\}", ts_text, re.DOTALL):
        block = m.group(1)
        entry_id = extract_str_field(block, "id")
        name_en = extract_str_field(block, "nameEn")
        if not entry_id or not name_en:
            continue
        category = extract_str_field(block, "category") or ""
        rarity = extract_str_field(block, "rarity") or ""
        unobtainable = bool(re.search(r"\bunobtainable\s*:\s*true\b", block))
        exclusive = bool(re.search(r"\bexclusive\s*:\s*true\b", block))
        aliases = extract_aliases(block)
        entries.append(
            CatalogEntry(
                kind=kind,
                id=entry_id,
                name_en=name_en,
                category=category,
                rarity=rarity,
                unobtainable=unobtainable,
                aliases=aliases,
                exclusive=exclusive,
            )
        )
    return entries


def sanitize_filename(raw_id: str) -> str:
    return re.sub(r"[^A-Za-z0-9_-]", "_", raw_id)


def api_get_json(params: Dict[str, str], retries: int = 4) -> dict:
    query = urllib.parse.urlencode(params)
    url = f"{API_URL}?{query}"
    last_err: Optional[Exception] = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=25) as resp:
                if resp.status == 200:
                    data = resp.read()
                    return json.loads(data.decode("utf-8"))
                raise RuntimeError(f"HTTP {resp.status}")
        except urllib.error.HTTPError as e:
            last_err = e
            if e.code in (429, 500, 502, 503, 504):
                wait = 1.5 * (2 ** attempt)
                time.sleep(wait)
                continue
            raise
        except Exception as e:
            last_err = e
            time.sleep(1.0 * (attempt + 1))
    raise RuntimeError(f"API request failed after {retries} attempts: {last_err}")


def download_bytes(url: str, retries: int = 4) -> Tuple[bytes, str]:
    last_err: Optional[Exception] = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": USER_AGENT, "Accept": "image/*,*/*;q=0.8"},
            )
            with urllib.request.urlopen(req, timeout=25) as resp:
                ctype = resp.headers.get("Content-Type", "")
                raw = resp.read()
                if len(raw) < 200:
                    raise ValueError(f"Downloaded file too small ({len(raw)} bytes)")
                if raw[:5].lower().startswith(b"<!doc") or raw[:6].lower().startswith(b"<html"):
                    raise ValueError("Downloaded HTML instead of image")
                if "text/html" in ctype.lower():
                    raise ValueError(f"Unexpected content-type: {ctype}")
                return raw, ctype
        except urllib.error.HTTPError as e:
            last_err = e
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(1.5 * (2 ** attempt))
                continue
            raise
        except Exception as e:
            last_err = e
            time.sleep(1.0 * (attempt + 1))
    raise RuntimeError(f"Download failed for {url}: {last_err}")


def chunked(seq: List[str], size: int) -> List[List[str]]:
    return [seq[i : i + size] for i in range(0, len(seq), size)]


def query_pageimages(titles: List[str], thumb_size: int = 256) -> Dict[str, dict]:
    """
    Returns map: input_title (case-sensitive as requested, plus normalized/resolved) -> {
        'page_title': str,
        'pageimage': str,
        'thumb_url': str,
        'width': int,
        'height': int,
    }
    """
    unique_titles = list(dict.fromkeys(t for t in titles if t))
    result: Dict[str, dict] = {}
    for batch in chunked(unique_titles, 40):
        data = api_get_json(
            {
                "action": "query",
                "format": "json",
                "redirects": "1",
                "prop": "pageimages",
                "piprop": "thumbnail|name",
                "pithumbsize": str(thumb_size),
                "titles": "|".join(batch),
            }
        )
        query = data.get("query", {})
        norm_map = {n["from"]: n["to"] for n in query.get("normalized", [])}
        redir_map = {r["from"]: r["to"] for r in query.get("redirects", [])}
        pages_by_title: Dict[str, dict] = {}
        for page in query.get("pages", {}).values():
            if page.get("missing") is not None:
                continue
            thumb = page.get("thumbnail")
            pimg = page.get("pageimage")
            if thumb and thumb.get("source") and pimg:
                # Reject non-raster/svg or obviously wrong images
                if pimg.lower().endswith(".svg") or pimg.lower().endswith(".gif"):
                    continue
                pages_by_title[page["title"]] = {
                    "page_title": page["title"],
                    "pageimage": pimg,
                    "thumb_url": thumb["source"],
                    "width": thumb.get("width", 0),
                    "height": thumb.get("height", 0),
                }
        for orig in batch:
            cur = norm_map.get(orig, orig)
            seen = set()
            while cur in redir_map and cur not in seen:
                seen.add(cur)
                cur = redir_map[cur]
            if cur in pages_by_title:
                result[orig] = pages_by_title[cur]
        time.sleep(0.15)
    return result


def query_imageinfo(file_titles: List[str], thumb_size: int = 256) -> Dict[str, dict]:
    """Query File:... titles and return imageinfo thumb/original URL."""
    unique_titles = list(dict.fromkeys(t for t in file_titles if t))
    result: Dict[str, dict] = {}
    for batch in chunked(unique_titles, 40):
        data = api_get_json(
            {
                "action": "query",
                "format": "json",
                "redirects": "1",
                "prop": "imageinfo",
                "iiprop": "url|size|mime",
                "iiurlwidth": str(thumb_size),
                "titles": "|".join(batch),
            }
        )
        query = data.get("query", {})
        norm_map = {n["from"]: n["to"] for n in query.get("normalized", [])}
        redir_map = {r["from"]: r["to"] for r in query.get("redirects", [])}
        info_by_title: Dict[str, dict] = {}
        for page in query.get("pages", {}).values():
            if page.get("missing") is not None:
                continue
            ii_list = page.get("imageinfo") or []
            if not ii_list:
                continue
            ii = ii_list[0]
            mime = ii.get("mime", "")
            if not mime.startswith("image/") or mime in ("image/svg+xml", "image/gif"):
                continue
            w = ii.get("width", 0)
            h = ii.get("height", 0)
            url = ii.get("thumburl") or ii.get("url")
            # For tiny pixel-art icons, prefer original crisp PNG
            if max(w, h) <= 128 and ii.get("url"):
                url = ii["url"]
            if url:
                info_by_title[page["title"]] = {
                    "page_title": page["title"],
                    "pageimage": page["title"].removeprefix("File:").replace(" ", "_"),
                    "thumb_url": url,
                    "width": ii.get("thumbwidth", w),
                    "height": ii.get("thumbheight", h),
                    "orig_w": w,
                    "orig_h": h,
                }
        for orig in batch:
            cur = norm_map.get(orig, orig)
            seen = set()
            while cur in redir_map and cur not in seen:
                seen.add(cur)
                cur = redir_map[cur]
            if cur in info_by_title:
                result[orig] = info_by_title[cur]
        time.sleep(0.15)
    return result


def search_wiki_files(query_str: str, limit: int = 8) -> List[str]:
    data = api_get_json(
        {
            "action": "query",
            "format": "json",
            "list": "search",
            "srnamespace": "6",
            "srlimit": str(limit),
            "srsearch": query_str,
        }
    )
    titles = [item["title"] for item in data.get("query", {}).get("search", [])]
    return titles


def score_file_title(title: str, target_name: str, kind: str) -> int:
    tl = title.lower()
    if not tl.endswith(".png") and not tl.endswith(".webp"):
        return -999
    if any(bad in tl for bad in BAD_FILE_KEYWORDS):
        # Allow enchantment sprites explicitly ONLY as low-priority fallback
        if kind == "enchant" and "dungeonsenchantmentsprite" in tl:
            pass
        else:
            return -500
    base = tl.removeprefix("file:").rsplit(".", 1)[0]
    norm_base = re.sub(r"[^a-z0-9]+", " ", base).strip()
    norm_target = re.sub(r"[^a-z0-9]+", " ", target_name.lower()).strip()

    score = 0
    if kind == "enchant":
        if re.fullmatch(rf"mcd\s+{re.escape(norm_target)}", norm_base):
            score += 200
        elif f"mcd {norm_target}" in norm_base:
            score += 120
        elif f"{norm_target} mcd" in norm_base or f"{norm_target} dungeons" in norm_base:
            score += 100
        elif "dungeonsenchantmentsprite" in tl and norm_target in norm_base:
            score += 40
        else:
            score -= 20
        if "inventory" in tl or "icon" in tl or "enchant" in tl:
            score += 15
    else:
        if re.fullmatch(rf"{re.escape(norm_target)}\s*\((?:mcd|dungeons)\)", base.strip()):
            score += 220
        elif re.fullmatch(rf"mcd\s+{re.escape(norm_target)}", norm_base):
            score += 200
        elif re.fullmatch(rf"{re.escape(norm_target)}\s+(?:mcd|dungeons)", norm_base):
            score += 180
        elif f"({ 'mcd' })" in tl or "(dungeons)" in tl:
            if norm_target in norm_base:
                score += 140
        elif "mcd" in norm_base.split() or "dungeons" in norm_base.split():
            if norm_target in norm_base:
                score += 110
        elif norm_base == norm_target:
            score += 70
        else:
            score -= 20

    # Penalize extra unrelated words (variants, renders of statues, old versions, etc.)
    if "old" in norm_base.split() or "unused" in norm_base.split():
        score -= 10
    if "enchanted" in norm_base.split() and "enchanted" not in norm_target.split():
        score -= 40
    if "unique" in norm_base.split() and "unique" not in norm_target.split():
        score -= 30
    if "inv" in norm_base.split():
        score += 10
    # Prefer shorter exact matches
    extra_len = max(0, len(norm_base) - len(norm_target) - 6)
    score -= extra_len
    return score


def clean_name_for_title(name_en: str) -> str:
    return re.sub(r"\s*\([^)]*\)\s*", " ", name_en).strip()


def candidate_page_titles(entry: CatalogEntry) -> List[str]:
    if entry.kind == "item" and entry.id in ITEM_TITLE_OVERRIDES:
        return ITEM_TITLE_OVERRIDES[entry.id]
    if entry.kind == "enchant" and entry.id in ENCHANT_TITLE_OVERRIDES:
        return ENCHANT_TITLE_OVERRIDES[entry.id]
    if entry.kind == "currency" and entry.id in CURRENCY_TITLE_OVERRIDES:
        return CURRENCY_TITLE_OVERRIDES[entry.id]
    cleaned = clean_name_for_title(entry.name_en)
    titles = [f"Dungeons:{cleaned}"]
    if cleaned != entry.name_en:
        titles.append(f"Dungeons:{entry.name_en}")
    return titles


def candidate_file_titles(entry: CatalogEntry) -> List[str]:
    if entry.kind == "currency" and entry.id in CURRENCY_FILE_CANDIDATES:
        return CURRENCY_FILE_CANDIDATES[entry.id]
    cleaned = clean_name_for_title(entry.name_en)
    underscored = cleaned.replace(" ", "_")
    slug = re.sub(r"[^a-z0-9]+", "-", cleaned.lower()).strip("-")
    if entry.kind == "enchant":
        return [
            f"File:MCD_{underscored}.png",
            f"File:{underscored}_(MCD).png",
            f"File:{underscored}_(Dungeons).png",
            f"File:{underscored}_MCD.png",
            f"File:DungeonsEnchantmentSprite_{slug}.png",
        ]
    return [
        f"File:{underscored}_(MCD).png",
        f"File:{underscored}_(Dungeons).png",
        f"File:MCD_{underscored}.png",
        f"File:{underscored}_MCD.png",
        f"File:{underscored}_(MCD)_render.png",
        f"File:{underscored}_(Dungeons)_Item.png",
    ]


def convert_to_webp(raw: bytes, out_path: Path, size: int, pad: int, quality: int) -> Tuple[int, int, str]:
    with Image.open(io.BytesIO(raw)) as im:
        orig_w, orig_h = im.size
        im = im.convert("RGBA")
        # Trim transparent borders carefully
        alpha = im.getchannel("A")
        bbox = alpha.point(lambda p: 255 if p > 8 else 0).getbbox()
        if bbox:
            im = im.crop(bbox)
        w, h = im.size
        if w <= 0 or h <= 0:
            raise ValueError("Empty image after trim")

        max_inner = size - pad * 2
        scale = min(max_inner / w, max_inner / h)
        new_w = max(1, int(round(w * scale)))
        new_h = max(1, int(round(h * scale)))

        # Crisp nearest-neighbor for small pixel art icons; high-quality Lanczos for 3D renders
        if max(orig_w, orig_h) <= 40:
            resample = Image.Resampling.NEAREST
            method_name = "NEAREST"
        else:
            resample = Image.Resampling.LANCZOS
            method_name = "LANCZOS"

        resized = im.resize((new_w, new_h), resample)
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        paste_x = (size - new_w) // 2
        paste_y = (size - new_h) // 2
        canvas.paste(resized, (paste_x, paste_y), resized)

        out_path.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(out_path, format="WEBP", quality=quality, method=6)
        return orig_w, orig_h, method_name


def check_transparency_ratio(out_path: Path) -> float:
    with Image.open(out_path) as im:
        rgba = im.convert("RGBA")
        alpha = rgba.getchannel("A")
        hist = alpha.histogram()
        total = rgba.width * rgba.height
        transparent = sum(hist[:16])
        return transparent / max(1, total)


def build_contact_sheet(
    pairs: List[Tuple[str, Path]], out_path: Path, cell_size: int = 128, cols: int = 8
) -> None:
    if not pairs:
        return
    rows = (len(pairs) + cols - 1) // cols
    label_h = 24
    pad = 8
    sheet_w = cols * (cell_size + pad) + pad
    sheet_h = rows * (cell_size + label_h + pad) + pad
    sheet = Image.new("RGBA", (sheet_w, sheet_h), (26, 30, 38, 255))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 11)
    except Exception:
        font = ImageFont.load_default()

    for idx, (label, img_path) in enumerate(pairs):
        col = idx % cols
        row = idx // cols
        x = pad + col * (cell_size + pad)
        y = pad + row * (cell_size + label_h + pad)

        # Draw subtle checkerboard behind sprite to confirm clean transparency
        tile_box = (x, y, x + cell_size, y + cell_size)
        draw.rectangle(tile_box, fill=(40, 46, 58, 255))
        step = 16
        for cy in range(0, cell_size, step):
            for cx in range(0, cell_size, step):
                if ((cx // step) + (cy // step)) % 2 == 0:
                    draw.rectangle(
                        (x + cx, y + cy, x + min(cell_size, cx + step), y + min(cell_size, cy + step)),
                        fill=(52, 59, 72, 255),
                    )
        with Image.open(img_path) as sp:
            sp = sp.convert("RGBA")
            sp.thumbnail((cell_size - 8, cell_size - 8), Image.Resampling.LANCZOS)
            px = x + (cell_size - sp.width) // 2
            py = y + (cell_size - sp.height) // 2
            sheet.paste(sp, (px, py), sp)

        short_label = label if len(label) <= 18 else label[:16] + "…"
        draw.text((x + 2, y + cell_size + 4), short_label, fill=(226, 232, 240, 255), font=font)

    sheet.convert("RGB").save(out_path, format="PNG")


def emit_manifest(
    item_map: Dict[str, str],
    enchant_map: Dict[str, str],
    currency_map: Dict[str, str],
) -> None:
    def format_record(m: Dict[str, str]) -> str:
        lines = []
        for k in sorted(m.keys(), key=lambda s: (s.lower(), s)):
            escaped_k = k.replace("\\", "\\\\").replace("'", "\\'")
            escaped_v = m[k].replace("\\", "\\\\").replace("'", "\\'")
            lines.append(f"  '{escaped_k}': '{escaped_v}',")
        return "\n".join(lines)

    content = f"""/**
 * Auto-generated by scripts/fetch_assets.py from minecraft.wiki MediaWiki API.
 * Maps canonical Minecraft Dungeons 1 IDs (and known save-file aliases)
 * to local transparent WebP sprite paths under public/.
 * Zero external dependencies — pure TypeScript.
 */

export const ITEM_IMAGE_MAP: Record<string, string> = {{
{format_record(item_map)}
}};

export const ENCHANT_IMAGE_MAP: Record<string, string> = {{
{format_record(enchant_map)}
}};

export const CURRENCY_IMAGE_MAP: Record<string, string> = {{
{format_record(currency_map)}
}};

const ITEM_IMAGE_LOWER: Record<string, string> = Object.create(null);
for (const [k, v] of Object.entries(ITEM_IMAGE_MAP)) {{
  ITEM_IMAGE_LOWER[k.toLowerCase()] = v;
}}

const ENCHANT_IMAGE_LOWER: Record<string, string> = Object.create(null);
for (const [k, v] of Object.entries(ENCHANT_IMAGE_MAP)) {{
  ENCHANT_IMAGE_LOWER[k.toLowerCase()] = v;
}}

const CURRENCY_IMAGE_LOWER: Record<string, string> = Object.create(null);
for (const [k, v] of Object.entries(CURRENCY_IMAGE_MAP)) {{
  CURRENCY_IMAGE_LOWER[k.toLowerCase()] = v;
}}

function lookup(
  exactMap: Record<string, string>,
  lowerMap: Record<string, string>,
  id: string | undefined,
  canonicalId?: string,
): string | undefined {{
  if (canonicalId) {{
    const exact = exactMap[canonicalId];
    if (exact) return exact;
    const lower = lowerMap[canonicalId.toLowerCase()];
    if (lower) return lower;
  }}
  if (id) {{
    const exact = exactMap[id];
    if (exact) return exact;
    const lower = lowerMap[id.toLowerCase()];
    if (lower) return lower;
  }}
  return undefined;
}}

export function getItemImageUrl(id: string | undefined, canonicalId?: string): string | undefined {{
  return lookup(ITEM_IMAGE_MAP, ITEM_IMAGE_LOWER, id, canonicalId);
}}

export function getEnchantImageUrl(id: string | undefined, canonicalId?: string): string | undefined {{
  return lookup(ENCHANT_IMAGE_MAP, ENCHANT_IMAGE_LOWER, id, canonicalId);
}}

export function getCurrencyImageUrl(id: string | undefined): string | undefined {{
  return lookup(CURRENCY_IMAGE_MAP, CURRENCY_IMAGE_LOWER, id);
}}
"""
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(content, encoding="utf-8")


def resolve_entries(entries: List[CatalogEntry]) -> Tuple[Dict[str, dict], List[CatalogEntry]]:
    """Resolve wiki image URLs using explicit overrides -> pageimages -> direct File: lookup -> search fallback."""
    resolved: Dict[str, dict] = {}
    excluded: List[CatalogEntry] = []

    # 0. Explicit File: overrides and exclusions
    file_override_map: Dict[str, str] = {}
    active_entries: List[CatalogEntry] = []
    for e in entries:
        if (e.kind, e.id) in EXCLUDED_IDS:
            excluded.append(e)
            continue
        if e.kind == "item" and e.id in ITEM_FILE_OVERRIDES:
            file_override_map[e.id] = ITEM_FILE_OVERRIDES[e.id]
        elif e.kind == "enchant" and e.id in ENCHANT_FILE_OVERRIDES:
            file_override_map[e.id] = ENCHANT_FILE_OVERRIDES[e.id]
        else:
            active_entries.append(e)

    if file_override_map:
        override_info = query_imageinfo(list(file_override_map.values()), thumb_size=256)
        for e in entries:
            ft = file_override_map.get(e.id)
            if not ft:
                continue
            if ft in override_info:
                resolved[e.id] = {**override_info[ft], "source": "override_file"}
            else:
                active_entries.append(e)

    # 1. Batch pageimages lookup
    all_page_titles: List[str] = []
    entry_page_candidates: Dict[str, List[str]] = {}
    for e in active_entries:
        cands = candidate_page_titles(e)
        entry_page_candidates[e.id] = cands
        all_page_titles.extend(cands)

    print(f"[resolve] Querying pageimages for {len(active_entries)} entries ({len(set(all_page_titles))} unique titles)...")
    page_results = query_pageimages(all_page_titles, thumb_size=256)

    misses: List[CatalogEntry] = []
    for e in active_entries:
        hit = None
        for t in entry_page_candidates[e.id]:
            if t in page_results:
                hit = page_results[t]
                break
        if hit:
            # Verify currency/enchant pageimage isn't a disambig or bad file
            pimg_l = hit["pageimage"].lower()
            if any(b in pimg_l for b in ("disambig", "logo", "banner", "screenshot")):
                misses.append(e)
            else:
                resolved[e.id] = {**hit, "source": "pageimage"}
        else:
            misses.append(e)

    print(f"[resolve] pageimages+overrides matched {len(resolved)}/{len(entries)}; {len(misses)} remaining.")

    # 2. Direct File: candidates lookup
    if misses:
        all_file_titles: List[str] = []
        entry_file_candidates: Dict[str, List[str]] = {}
        for e in misses:
            fcands = candidate_file_titles(e)
            entry_file_candidates[e.id] = fcands
            all_file_titles.extend(fcands)

        print(f"[resolve] Querying direct File: candidates ({len(set(all_file_titles))} unique titles)...")
        file_results = query_imageinfo(all_file_titles, thumb_size=256)

        still_missing: List[CatalogEntry] = []
        for e in misses:
            hit = None
            for ft in entry_file_candidates.get(e.id, []):
                if ft in file_results:
                    hit = file_results[ft]
                    break
            if hit:
                resolved[e.id] = {**hit, "source": "direct_file"}
            else:
                still_missing.append(e)
        misses = still_missing
        print(f"[resolve] After direct File:, matched {len(resolved)}/{len(entries)}; {len(misses)} remaining.")

    # 3. Search fallback for remaining misses
    final_misses: List[CatalogEntry] = list(excluded)
    if misses:
        print(f"[resolve] Searching wiki File namespace for {len(misses)} remaining entries...")
        candidate_info_titles: List[str] = []
        scored_candidates: Dict[str, List[Tuple[int, str]]] = {}
        for e in misses:
            cleaned = clean_name_for_title(e.name_en)
            search_q = f"{cleaned} MCD" if e.kind != "enchant" else f"MCD {cleaned}"
            found = search_wiki_files(search_q, limit=10)
            scored = []
            for ft in found:
                sc = score_file_title(ft, cleaned, e.kind)
                if sc >= 40:
                    scored.append((sc, ft))
            if not scored:
                found2 = search_wiki_files(f"{cleaned} Dungeons", limit=10)
                for ft in found2:
                    sc = score_file_title(ft, cleaned, e.kind)
                    if sc >= 40:
                        scored.append((sc, ft))
            scored.sort(key=lambda x: x[0], reverse=True)
            if scored:
                scored_candidates[e.id] = scored[:3]
                candidate_info_titles.extend(ft for _, ft in scored[:3])
            else:
                final_misses.append(e)
            time.sleep(0.15)

        if candidate_info_titles:
            info_results = query_imageinfo(candidate_info_titles, thumb_size=256)
            for e in misses:
                if e.id not in scored_candidates:
                    continue
                picked = None
                for sc, ft in scored_candidates[e.id]:
                    if ft in info_results:
                        picked = {**info_results[ft], "source": f"search(score={sc})"}
                        break
                if picked:
                    resolved[e.id] = picked
                else:
                    final_misses.append(e)

    print(f"[resolve] Final matched: {len(resolved)}/{len(entries)}; unmatched: {len(final_misses)}")
    return resolved, final_misses


def main() -> int:
    items = parse_ts_array((SRC_DATA / "items.ts").read_text(encoding="utf-8"), "item")
    enchants = parse_ts_array((SRC_DATA / "enchantments.ts").read_text(encoding="utf-8"), "enchant")
    currencies = parse_ts_array((SRC_DATA / "currencies.ts").read_text(encoding="utf-8"), "currency")

    print(f"Parsed catalog: {len(items)} items, {len(enchants)} enchants, {len(currencies)} currencies")

    # Sanity-check CURRENCIES parsing (avoid pulling RARITIES into currencies!)
    currencies = [c for c in currencies if c.id in ("Emerald", "Gold", "EyeOfEnder", "DiamondDust")]
    print(f"Filtered currencies: {[c.id for c in currencies]}")

    # Check exact item/enchant uniqueness
    all_entries = items + enchants + currencies
    # Namespace key by kind:id because 'Backstabber' exists in both items and enchantments!
    resolved_by_kind: Dict[str, Dict[str, dict]] = {}
    unmatched_by_kind: Dict[str, List[CatalogEntry]] = {}

    for kind, group in [("item", items), ("enchant", enchants), ("currency", currencies)]:
        print(f"\n=== Resolving {kind}s ({len(group)}) ===")
        res, miss = resolve_entries(group)
        resolved_by_kind[kind] = res
        unmatched_by_kind[kind] = miss

    # Local fallback check for currencies
    for c in list(unmatched_by_kind["currency"]):
        fb = CURRENCY_LOCAL_FALLBACK.get(c.id)
        if fb and fb.exists():
            resolved_by_kind["currency"][c.id] = {
                "page_title": str(fb),
                "pageimage": fb.name,
                "local_path": str(fb),
                "source": "local_mcdsaveedit",
            }
            unmatched_by_kind["currency"].remove(c)
            print(f"[currency] Using local fallback for {c.id}: {fb}")

    # Log plan to /tmp for auditing
    plan_path = Path("/tmp/mcd_asset_plan.json")
    plan_path.write_text(
        json.dumps(
            {
                "resolved": resolved_by_kind,
                "unmatched": {
                    k: [{"id": e.id, "nameEn": e.name_en, "unobtainable": e.unobtainable} for e in v]
                    for k, v in unmatched_by_kind.items()
                },
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"\nSaved resolution plan to {plan_path}")

    # Print notable misses and non-pageimage matches for quick review
    for kind in ("item", "enchant", "currency"):
        alt_hits = [
            (eid, info["pageimage"], info["source"])
            for eid, info in resolved_by_kind[kind].items()
            if info["source"] != "pageimage"
        ]
        if alt_hits:
            print(f"\n[{kind}] Non-pageimage matches ({len(alt_hits)}):")
            for eid, pimg, src in alt_hits:
                print(f"  {eid} -> {pimg} ({src})")
        miss_list = unmatched_by_kind[kind]
        if miss_list:
            print(f"\n[{kind}] Unmatched ({len(miss_list)}):")
            for e in miss_list:
                tag = " [unobtainable]" if e.unobtainable else ""
                print(f"  {e.id} ({e.name_en}){tag}")

    # For enchantments sharing identical wiki pageimage (e.g., CriticalHit & CriticalHitRanged),
    # download & convert once using the canonical primary ID (preferring non-Melee/Ranged/Armor suffix).
    def canonical_rank(eid: str) -> Tuple[int, int, str]:
        has_suffix = int(eid.endswith("Melee") or eid.endswith("Ranged") or eid.endswith("Armor"))
        return (has_suffix, len(eid), eid)

    # Clear old output folders cleanly (only our owned directories)
    for d in (PUBLIC_ITEMS, PUBLIC_ENCHANTS, PUBLIC_CURRENCIES):
        d.mkdir(parents=True, exist_ok=True)
        for old in d.glob("*.webp"):
            old.unlink()

    # Build download jobs
    download_jobs: List[dict] = []
    # Map (kind, entry_id) -> filename
    entry_to_file: Dict[Tuple[str, str], str] = {}
    unique_pimg_file: Dict[Tuple[str, str], str] = {}  # (kind, pimg_key) -> out_name

    # Sort entries so base canonical IDs come first for deduplication
    for kind, group, out_dir, size, pad, quality in [
        ("item", items, PUBLIC_ITEMS, 128, 6, 88),
        ("enchant", sorted(enchants, key=lambda e: canonical_rank(e.id)), PUBLIC_ENCHANTS, 96, 4, 86),
        ("currency", currencies, PUBLIC_CURRENCIES, 96, 4, 88),
    ]:
        res = resolved_by_kind[kind]
        for e in group:
            info = res.get(e.id)
            if not info:
                continue
            pimg_key = info["pageimage"].lower()
            # Deduplicate identical wiki files within enchantments (and items if two share the exact same image)
            if (kind, pimg_key) in unique_pimg_file:
                entry_to_file[(kind, e.id)] = unique_pimg_file[(kind, pimg_key)]
                continue
            fname = f"{sanitize_filename(e.id)}.webp"
            unique_pimg_file[(kind, pimg_key)] = fname
            entry_to_file[(kind, e.id)] = fname
            download_jobs.append(
                {
                    "kind": kind,
                    "id": e.id,
                    "nameEn": e.name_en,
                    "info": info,
                    "out_path": out_dir / fname,
                    "size": size,
                    "pad": pad,
                    "quality": quality,
                    "fname": fname,
                }
            )

    print(f"\nDownloading & converting {len(download_jobs)} unique sprites (concurrency=4)...")

    failed_ids: List[Tuple[str, str, str]] = []
    opaque_warnings: List[Tuple[str, str, float]] = []

    def process_job(job: dict) -> Optional[dict]:
        info = job["info"]
        try:
            if "local_path" in info:
                raw = Path(info["local_path"]).read_bytes()
            else:
                raw, _ = download_bytes(info["thumb_url"])
                time.sleep(0.08)
            orig_w, orig_h, method = convert_to_webp(
                raw, job["out_path"], job["size"], job["pad"], job["quality"]
            )
            trans_ratio = check_transparency_ratio(job["out_path"])
            return {
                "kind": job["kind"],
                "id": job["id"],
                "orig": f"{orig_w}x{orig_h}",
                "method": method,
                "bytes": job["out_path"].stat().st_size,
                "trans": trans_ratio,
            }
        except Exception as ex:
            return {"kind": job["kind"], "id": job["id"], "error": str(ex)}

    done_count = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures = [pool.submit(process_job, j) for j in download_jobs]
        for fut in concurrent.futures.as_completed(futures):
            res = fut.result()
            done_count += 1
            if "error" in res:
                failed_ids.append((res["kind"], res["id"], res["error"]))
                print(f"  FAIL {res['kind']}:{res['id']} -> {res['error']}")
            elif res["trans"] < 0.05:
                opaque_warnings.append((res["kind"], res["id"], res["trans"]))
            if done_count % 50 == 0 or done_count == len(download_jobs):
                print(f"  progress: {done_count}/{len(download_jobs)}")

    # Remove failed entries from entry_to_file map
    bad_files = set()
    for kind, eid, _ in failed_ids:
        fn = entry_to_file.pop((kind, eid), None)
        if fn:
            bad_files.add((kind, fn))
    if bad_files:
        entry_to_file = {
            k: v for k, v in entry_to_file.items() if (k[0], v) not in bad_files
        }

    # Build manifests including aliases
    item_map: Dict[str, str] = {}
    for e in items:
        fn = entry_to_file.get(("item", e.id))
        if not fn:
            continue
        url = f"./items/{fn}"
        item_map[e.id] = url
        for al in e.aliases:
            item_map.setdefault(al, url)

    enchant_map: Dict[str, str] = {}
    for e in enchants:
        fn = entry_to_file.get(("enchant", e.id))
        if not fn:
            continue
        url = f"./enchants/{fn}"
        enchant_map[e.id] = url
        for al in e.aliases:
            enchant_map.setdefault(al, url)

    currency_map: Dict[str, str] = {}
    for e in currencies:
        fn = entry_to_file.get(("currency", e.id))
        if not fn:
            continue
        url = f"./currencies/{fn}"
        currency_map[e.id] = url
        for al in e.aliases:
            currency_map.setdefault(al, url)

    emit_manifest(item_map, enchant_map, currency_map)

    # Stats
    matched_items = sum(1 for e in items if ("item", e.id) in entry_to_file)
    matched_enchants = sum(1 for e in enchants if ("enchant", e.id) in entry_to_file)
    matched_currencies = sum(1 for e in currencies if ("currency", e.id) in entry_to_file)

    total_bytes = sum(
        p.stat().st_size
        for d in (PUBLIC_ITEMS, PUBLIC_ENCHANTS, PUBLIC_CURRENCIES)
        for p in d.glob("*.webp")
    )
    items_bytes = sum(p.stat().st_size for p in PUBLIC_ITEMS.glob("*.webp"))
    enchants_bytes = sum(p.stat().st_size for p in PUBLIC_ENCHANTS.glob("*.webp"))
    curr_bytes = sum(p.stat().st_size for p in PUBLIC_CURRENCIES.glob("*.webp"))

    print("\n=== SUMMARY ===")
    print(f"Items:      {matched_items}/{len(items)} matched ({len(list(PUBLIC_ITEMS.glob('*.webp')))} unique WebPs, {items_bytes/1024:.1f} KB)")
    print(f"Enchants:   {matched_enchants}/{len(enchants)} matched ({len(list(PUBLIC_ENCHANTS.glob('*.webp')))} unique WebPs, {enchants_bytes/1024:.1f} KB)")
    print(f"Currencies: {matched_currencies}/{len(currencies)} matched ({len(list(PUBLIC_CURRENCIES.glob('*.webp')))} unique WebPs, {curr_bytes/1024:.1f} KB)")
    print(f"TOTAL SIZE: {total_bytes/1024/1024:.2f} MB ({total_bytes} bytes)")
    if opaque_warnings:
        print(f"Opaque warnings (<5% transparent): {len(opaque_warnings)}")
        for k, eid, tr in opaque_warnings[:30]:
            print(f"  {k}:{eid} trans={tr:.3f}")
    if failed_ids:
        print(f"Failed downloads: {len(failed_ids)}")

    # Generate contact sheets for visual inspection
    popular_items = [
        "DoubleAxe_Unique1", "DoubleAxe_Unique2", "Gauntlets_Unique3", "ObsidianClaymore_Unique1",
        "Anchor_Unique1", "VoidTouchedBlades_Unique1", "Katana_Unique1", "Sword_Unique1",
        "Pickaxe_Unique1_Steel", "Claymore_Unique1", "Hammer_Unique1", "Chainsword_Unique1",
        "SoulKnife_Unique2", "Whip_Unique1", "Rapier_Unique1", "Spear_Unique1",
        "ScatterCrossbow_Unique1", "ScatterCrossbow_Unique2", "ExplodingCrossbow_Unique1",
        "Shortbow_Unique3", "SlowBow_Unique1", "BubbleBow_Unique1", "VoidBow_Unique1",
        "SoulCrossbow_Unique2", "CogCrossbow_Unique1", "HeavyCrossbow_Unique1",
        "DualCrossbows_Unique1", "HarpoonCrossbow_Unique1", "Bow_Unique1", "Longbow_Unique1",
        "Trickbow_Unique1", "WindBow_Unique2",
        "GrimArmor_Unique1", "MercenaryArmor_Unique1", "FullPlateArmor_Unique1",
        "BattleRobe_Unique1", "EvocationRobe_Unique1", "ChampionsArmor_Unique1",
        "AssassinArmor_Unique1", "DarkArmor_Unique1", "EmeraldArmor_Unique1",
        "GhostArmor_Unique1", "ShulkerArmor_Unique1", "SquidArmor_Unique1",
        "SnowArmor_Unique1", "PiglinArmor_Unique1", "SoulRobe_Unique1", "WolfArmor_Unique1",
        "BootsOfSwiftness", "DeathCapMushroom", "IronHideAmulet", "GongOfWeakening",
        "FireworksArrowItem", "BeeNest", "CorruptedBeacon", "LightningRod",
        "Harvester", "GhostCloak", "LightFeather", "SoulHealer",
        "GolemKit", "TotemOfRegeneration", "SatchelOfTheElements", "TomeOfDuplication",
    ]
    item_pairs = [
        (iid, PUBLIC_ITEMS / entry_to_file[("item", iid)])
        for iid in popular_items
        if ("item", iid) in entry_to_file and (PUBLIC_ITEMS / entry_to_file[("item", iid)]).exists()
    ]
    build_contact_sheet(item_pairs, Path("/tmp/mcd_items_sample.png"), cell_size=128, cols=8)

    # Also build a contact sheet of ALL non-pageimage fallback matches across items & enchants!
    fallback_pairs = []
    for kind, d in [("item", PUBLIC_ITEMS), ("enchant", PUBLIC_ENCHANTS), ("currency", PUBLIC_CURRENCIES)]:
        for eid, info in resolved_by_kind[kind].items():
            if info["source"] != "pageimage" and (kind, eid) in entry_to_file:
                p = d / entry_to_file[(kind, eid)]
                if p.exists():
                    fallback_pairs.append((f"{kind[0]}:{eid}", p))
    if fallback_pairs:
        build_contact_sheet(fallback_pairs, Path("/tmp/mcd_fallbacks_sample.png"), cell_size=112, cols=8)

    # Popular enchantments contact sheet
    popular_enchants = [
        "CriticalHit", "VoidTouchedMelee", "GuardingStrike", "Leeching", "RadianceMelee",
        "Swirling", "Shockwave", "Sharpness", "Committed", "Exploding", "Unchanting",
        "Refreshment" if ("enchant", "Refreshment") in entry_to_file else "PotionThirstMelee",
        "AnimaConduitMelee", "EnigmaResonatorMelee", "Chains", "FireAspect", "Freezing",
        "GravityMelee", "PainCycle", "PoisonedMelee", "Prospector", "Rampaging",
        "Smiting", "SoulSiphon", "Stunning", "Thundering", "Weakening", "DynamoMelee",
        "MultiShot", "BurstBowstring", "CooldownShot", "ChainReaction", "MultiCharge",
        "Piercing", "Supercharge", "TempoTheft", "Infinity", "Ricochet", "Accelerating",
        "BonusShot", "FuseShot", "Growing", "Power", "Punch", "RapidFire", "ShockWeb",
        "WildRage", "LevitationShot", "DippingPoison", "RollCharge",
        "Celerity", "PotionFortification", "Chilling", "Snowing", "Deflecting",
        "Cowardice", "Protection", "DeathBarter", "MultiDodge", "Acrobat",
        "Swiftfooted", "SurpriseGift", "LuckOfTheSea", "FinalShout",
    ]
    enchant_pairs = []
    for eid in popular_enchants:
        if ("enchant", eid) in entry_to_file:
            p = PUBLIC_ENCHANTS / entry_to_file[("enchant", eid)]
            if p.exists():
                enchant_pairs.append((eid, p))
    build_contact_sheet(enchant_pairs, Path("/tmp/mcd_enchants_sample.png"), cell_size=96, cols=8)

    # Currencies contact sheet
    curr_pairs = [
        (c.id, PUBLIC_CURRENCIES / entry_to_file[("currency", c.id)])
        for c in currencies
        if ("currency", c.id) in entry_to_file and (PUBLIC_CURRENCIES / entry_to_file[("currency", c.id)]).exists()
    ]
    build_contact_sheet(curr_pairs, Path("/tmp/mcd_currencies_sample.png"), cell_size=112, cols=4)

    print("Wrote contact sheets to /tmp/mcd_{items,enchants,currencies,fallbacks}_sample.png")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
