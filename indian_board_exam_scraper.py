#!/usr/bin/env python3
"""
Indian Board Exam Paper Scraper — v3
=====================================
Strategy:
  1. Fetch known listing/index pages for each board
  2. Parse ALL <a href> and look ONLY for direct downloadable links:
       - href ends in .pdf / .doc / .docx
       - href contains known CDN/storage patterns (drive.google, cdn, s3, etc.)
       - OR follow one level deeper if the link text mentions "download"/"pdf"
  3. Filter those links by subject + year keywords
  4. Download the file, validate it (PDF magic bytes check), save to directory

HTML pages are NEVER saved. Only real files are kept.

Install:
    pip install requests beautifulsoup4 lxml tqdm

Run:
    python indian_board_exam_scraper.py
"""

import re, time, json, hashlib, logging, unicodedata
from datetime import datetime
from pathlib import Path
from urllib.parse import urljoin, urlparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Optional

import requests
from bs4 import BeautifulSoup

try:
    from tqdm import tqdm; HAS_TQDM = True
except ImportError:
    HAS_TQDM = False

# ─────────────────────────────── logging ────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)-7s] %(message)s",
    handlers=[
        logging.FileHandler("scraper.log", encoding="utf-8"),
        logging.StreamHandler(),
    ],
)
log = logging.getLogger(__name__)

# ─────────────────────────────── config ─────────────────────────────────────
BASE_DIR      = Path("exam_papers")
CURRENT_YEAR  = datetime.now().year
YEARS         = list(range(CURRENT_YEAR - 5, CURRENT_YEAR))   # 5 completed years
TIMEOUT       = 30
RETRIES       = 3
RETRY_DELAY   = 5          # seconds (exponential: 5, 10, 15)
WORKERS       = 4
CRAWL_DELAY   = 1.5        # seconds between requests per worker
MAX_FILE_SIZE = 50 * 1024 * 1024   # 50 MB
DEEP_CRAWL    = True       # follow one extra hop to find download links

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Referer": "https://www.google.com/",
}

# ─────────────────── what counts as a real downloadable file ─────────────────

# Extensions we will save
SAVE_EXTS = {".pdf", ".doc", ".docx"}

# URL patterns that strongly indicate a direct file download
# (even without a clean file extension in the path)
DIRECT_DOWNLOAD_RE = re.compile(
    r"""
    \.pdf(\?|$)                    |   # ends in .pdf (with optional query)
    \.docx?(\?|$)                  |   # ends in .doc/.docx
    /download[/?]                  |   # /download/ path
    [?&]download=                  |   # ?download= query param
    drive\.google\.com/uc         |   # Google Drive direct link
    drive\.google\.com/file.*export|  # GDrive export
    docs\.google\.com/.*export    |   # Google Docs export
    storage\.googleapis\.com      |   # GCS bucket
    s3\.amazonaws\.com            |   # S3 bucket
    s3-[a-z].*\.amazonaws\.com    |   # regional S3
    blob\.core\.windows\.net      |   # Azure Blob
    cdn\.[a-z]                    |   # CDN subdomains
    /files/                       |   # /files/ path segment
    /uploads/                     |   # /uploads/ path segment
    /media/                       |   # /media/ path segment
    /assets/                      |   # /assets/
    /papers/                      |   # /papers/
    /questionpaper                |   # questionpaper segment
    /question_paper               |
    /question-paper               |
    /qpapers/                     |
    /qp/                          |
    /resources/
    """,
    re.VERBOSE | re.IGNORECASE,
)

# Link anchor-text patterns suggesting a downloadable paper
DOWNLOAD_TEXT_RE = re.compile(
    r"download|click here|get pdf|view pdf|question paper pdf|"
    r"previous year paper|pyq|board paper",
    re.IGNORECASE,
)

# ─────────────── subject keywords for filtering links ────────────────────────
# Each subject maps to slugs/keywords to match in URLs and anchor text

SUBJECTS = {
    # Key = folder name, value = list of keyword patterns
    "Mathematics":           ["math", "maths", "mathematics"],
    "Science":               ["science", "general.science"],
    "Social_Science":        ["social.science", r"\bsst\b", "social_science",
                             "history.geography", "civics"],
    "English":               [r"\benglish\b"],
    "Hindi":                 [r"\bhindi\b"],
    "Physics":               [r"\bphysics\b"],
    "Chemistry":             [r"\bchemistry\b"],
    "Biology":               [r"\bbiology\b", r"\bzoology\b", r"\bbotany\b"],
    "Accountancy":           ["accountan", r"\baccounts\b"],
    "Business_Studies":      ["business.stud", "business_stud"],
    "Economics":             [r"\beconomics\b", r"\beconomy\b"],
    "History":               [r"\bhistory\b"],
    "Geography":             [r"\bgeography\b"],
    "Political_Science":     ["political.science", r"\bcivics\b", r"\bpolitical\b"],
    "Computer_Science":      ["computer.science", r"\bcs\b"],
    "Informatics_Practices": ["informatics", r"\bip\b"],
    "Physical_Education":    ["physical.edu", r"\bpe\b", "physical.education"],
    "Sanskrit":              [r"\bsanskrit\b"],
    "Psychology":            [r"\bpsychology\b"],
    "Sociology":             [r"\bsociology\b"],
    "Regional_Language":     ["marathi", "telugu", "tamil", "kannada", "bengali",
                              "gujarati", "odia", "punjabi", "malayalam",
                              "regional.lang", "vernacular"],
}

# ────────────────────────── board definitions ─────────────────────────────────
# sources: list of listing-page URLs to crawl
# Each listing page will be parsed for direct download links.

CBSE_CLASSES   = ["10", "12"]
CBSE_SUBJECTS  = {k: v for k, v in SUBJECTS.items()
                  if k not in ("Regional_Language",)}

CBSE_LISTING_PAGES = [
    # Official CBSE — most reliable, actual PDFs hosted here
    "https://cbseacademic.nic.in/Question_Paper_{year}.html",
    "https://cbseacademic.nic.in/SQP_{year}.html",
    "https://cbse.gov.in/cbsenew/question_paper.html",
    # LearnCBSE — has direct GDrive PDF links per year
    "https://www.learncbse.in/cbse-{year}-question-papers/",
    "https://www.learncbse.in/cbse-class-{cls}-previous-year-question-papers/",
    # Byju's — has per-year listing with PDF buttons
    "https://byjus.com/cbse/cbse-class-{cls}-question-paper-{year}/",
    "https://byjus.com/cbse/cbse-previous-year-question-papers-class-{cls}/",
    # AglaSem
    "https://schools.aglasem.com/cbse-class-{cls}-previous-year-question-papers/",
    # StudiesToday
    "https://www.studiestoday.com/cbse-class-{cls}-question-papers-{year}.html",
    # myCBSEguide
    "https://mycbseguide.com/exams/cbse-class-{cls}-previous-year-question-papers.html",
    # Vedantu listing (not individual paper pages)
    "https://www.vedantu.com/previous-year-question-paper/cbse-previous-year-question-papers-class-{cls}",
]

STATE_BOARDS = {
    "Maharashtra_MSBSHSE": {
        "abbr": "MSBSHSE", "classes": ["10", "12"],
        "kws": ["msbshse", "maharashtra", "hsc", "ssc"],
        "listings": [
            "https://www.mahahsscboard.in/previous-question-papers.php",
            "https://byjus.com/msbshse-question-papers/",
            "https://byjus.com/maharashtra-board-question-papers/",
            "https://www.shaalaa.com/papers/?board=msbshse&year={year}",
            "https://www.topperlearning.com/maharashtra-hsc-question-papers",
            "https://schools.aglasem.com/maharashtra-board-question-papers/",
            "https://www.studiestoday.com/study-material/maharashtra-board/question-papers",
        ],
    },
    "UP_UPMSP": {
        "abbr": "UPMSP", "classes": ["10", "12"],
        "kws": ["upmsp", "up board", "up-board", "uttar pradesh"],
        "listings": [
            "https://byjus.com/up-board-question-papers/",
            "https://schools.aglasem.com/up-board-question-papers/",
            "https://www.studiestoday.com/study-material/up-board/question-papers",
            "https://www.vedantu.com/question-paper/up-board-question-papers",
        ],
    },
    "Tamil_Nadu_TNDGE": {
        "abbr": "TNDGE", "classes": ["10", "11", "12"],
        "kws": ["tndge", "tn board", "tn-board", "tamil nadu"],
        "listings": [
            "https://byjus.com/tn-board-question-papers/",
            "https://www.studiestoday.com/study-material/tamil-nadu-board/question-papers",
            "https://schools.aglasem.com/tn-board-question-papers/",
            "https://www.shaalaa.com/papers/?board=tndge&year={year}",
        ],
    },
    "Karnataka_KSEAB": {
        "abbr": "KSEAB", "classes": ["10", "12"],
        "kws": ["kseab", "karnataka board", "karnataka-board", "sslc", "puc"],
        "listings": [
            "https://byjus.com/karnataka-board-question-papers/",
            "https://schools.aglasem.com/karnataka-board-question-papers/",
            "https://www.shaalaa.com/papers/?board=kseab&year={year}",
            "https://www.vedantu.com/question-paper/karnataka-board-question-papers",
        ],
    },
    "Rajasthan_RBSE": {
        "abbr": "RBSE", "classes": ["10", "12"],
        "kws": ["rbse", "rajasthan board", "rajasthan-board"],
        "listings": [
            "https://byjus.com/rbse-question-papers/",
            "https://schools.aglasem.com/rbse-question-papers/",
            "https://www.studiestoday.com/study-material/rajasthan-board/question-papers",
        ],
    },
    "MP_MPBSE": {
        "abbr": "MPBSE", "classes": ["10", "12"],
        "kws": ["mpbse", "mp board", "mp-board", "madhya pradesh"],
        "listings": [
            "https://byjus.com/mp-board-question-papers/",
            "https://schools.aglasem.com/mp-board-question-papers/",
            "https://www.vedantu.com/question-paper/mp-board-question-papers",
        ],
    },
    "West_Bengal_WBBSE": {
        "abbr": "WBBSE", "classes": ["10", "12"],
        "kws": ["wbbse", "west bengal board", "wb board"],
        "listings": [
            "https://byjus.com/wbbse-question-papers/",
            "https://schools.aglasem.com/west-bengal-board-question-papers/",
            "https://www.shaalaa.com/papers/?board=wbbse&year={year}",
        ],
    },
    "Gujarat_GSEB": {
        "abbr": "GSEB", "classes": ["10", "12"],
        "kws": ["gseb", "gujarat board", "gujarat-board"],
        "listings": [
            "https://byjus.com/gseb-question-papers/",
            "https://schools.aglasem.com/gseb-question-papers/",
            "https://www.shaalaa.com/papers/?board=gseb&year={year}",
        ],
    },
    "Bihar_BSEB": {
        "abbr": "BSEB", "classes": ["10", "12"],
        "kws": ["bseb", "bihar board", "bihar-board"],
        "listings": [
            "https://byjus.com/bihar-board-question-papers/",
            "https://schools.aglasem.com/bseb-question-papers/",
            "https://www.vedantu.com/question-paper/bseb-question-papers",
        ],
    },
    "Andhra_Pradesh_BSEAP": {
        "abbr": "BSEAP", "classes": ["10", "12"],
        "kws": ["bseap", "ap board", "andhra pradesh board"],
        "listings": [
            "https://byjus.com/ap-board-question-papers/",
            "https://schools.aglasem.com/ap-board-question-papers/",
            "https://www.shaalaa.com/papers/?board=bseap&year={year}",
        ],
    },
    "Telangana_BSETS": {
        "abbr": "BSETS", "classes": ["10", "12"],
        "kws": ["bsets", "telangana board", "ts board"],
        "listings": [
            "https://byjus.com/telangana-board-question-papers/",
            "https://schools.aglasem.com/telangana-board-question-papers/",
        ],
    },
    "Kerala_DHSE": {
        "abbr": "DHSE", "classes": ["10", "12"],
        "kws": ["dhse", "kerala board", "kerala-board"],
        "listings": [
            "https://byjus.com/kerala-board-question-papers/",
            "https://schools.aglasem.com/kerala-board-question-papers/",
            "https://www.shaalaa.com/papers/?board=dhse&year={year}",
        ],
    },
    "Punjab_PSEB": {
        "abbr": "PSEB", "classes": ["10", "12"],
        "kws": ["pseb", "punjab board", "punjab-board"],
        "listings": [
            "https://byjus.com/pseb-question-papers/",
            "https://schools.aglasem.com/pseb-question-papers/",
        ],
    },
    "Haryana_HBSE": {
        "abbr": "HBSE", "classes": ["10", "12"],
        "kws": ["hbse", "haryana board", "haryana-board"],
        "listings": [
            "https://byjus.com/hbse-question-papers/",
            "https://schools.aglasem.com/hbse-question-papers/",
        ],
    },
    "Odisha_BSE": {
        "abbr": "BSE_Odisha", "classes": ["10", "12"],
        "kws": ["bse odisha", "odisha board", "odisha-board"],
        "listings": [
            "https://byjus.com/odisha-board-question-papers/",
            "https://schools.aglasem.com/odisha-board-question-papers/",
        ],
    },
}

STATE_SUBJECTS = {k: v for k, v in SUBJECTS.items()}

# ─────────────────────────────── HTTP helpers ────────────────────────────────

_session = requests.Session()
_session.headers.update(HEADERS)

def fetch_page(url: str) -> Optional[requests.Response]:
    """Fetch a page (non-streaming). Returns Response or None."""
    for attempt in range(1, RETRIES + 1):
        try:
            r = _session.get(url, timeout=TIMEOUT, allow_redirects=True)
            if r.status_code == 200:
                return r
            log.debug("HTTP %s [%d/%d] %s", r.status_code, attempt, RETRIES, url)
        except Exception as e:
            log.debug("Error [%d/%d] %s — %s", attempt, RETRIES, url, e)
        if attempt < RETRIES:
            time.sleep(RETRY_DELAY * attempt)
    return None

def fetch_file(url: str) -> Optional[requests.Response]:
    """Fetch a file in streaming mode. Returns Response or None."""
    for attempt in range(1, RETRIES + 1):
        try:
            r = _session.get(url, timeout=TIMEOUT, stream=True, allow_redirects=True)
            if r.status_code == 200:
                return r
            log.debug("HTTP %s [%d/%d] %s", r.status_code, attempt, RETRIES, url)
        except Exception as e:
            log.debug("Error [%d/%d] %s — %s", attempt, RETRIES, url, e)
        if attempt < RETRIES:
            time.sleep(RETRY_DELAY * attempt)
    return None

# ─────────────────────── content-type → extension ───────────────────────────

CT_TO_EXT = {
    "application/pdf":    ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/octet-stream": None,   # must fall back to URL
}

def ext_from_response(resp: requests.Response, url: str) -> Optional[str]:
    """
    Return the file extension (.pdf / .doc / .docx) or None if not a saveable file.
    Checks Content-Type header first, then URL path.
    """
    ct = resp.headers.get("Content-Type", "").split(";")[0].strip().lower()

    if ct in CT_TO_EXT:
        ext = CT_TO_EXT[ct]
        if ext:
            return ext
        # octet-stream: fall through to URL sniffing

    # URL-based detection
    path_ext = Path(urlparse(url).path).suffix.lower()
    if path_ext in SAVE_EXTS:
        return path_ext

    # Last resort: check for .pdf in the URL string itself
    if ".pdf" in url.lower():
        return ".pdf"
    if ".docx" in url.lower():
        return ".docx"
    if ".doc" in url.lower() and ".docx" not in url.lower():
        return ".doc"

    return None   # Not a file we want

# ─────────────────────── link extraction from HTML ──────────────────────────

def is_direct_download(href: str) -> bool:
    """True if the href strongly suggests a downloadable file."""
    return bool(DIRECT_DOWNLOAD_RE.search(href))

def links_from_page(html: str, base_url: str) -> list[dict]:
    """
    Extract all <a> tags from HTML. Returns list of dicts:
      { url, text, is_direct, path_ext }
    """
    soup = BeautifulSoup(html, "lxml")
    results = []
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if not href or href.startswith(("#", "javascript:", "mailto:")):
            continue
        full = urljoin(base_url, href)
        if not full.startswith("http"):
            continue
        text     = a.get_text(separator=" ", strip=True)
        path_ext = Path(urlparse(full).path).suffix.lower()
        results.append({
            "url":       full,
            "text":      text,
            "is_direct": is_direct_download(full) or path_ext in SAVE_EXTS,
            "path_ext":  path_ext,
        })
    return results

# ─────────────────────── relevance scoring ───────────────────────────────────

def relevance_score(url: str, text: str,
                    year: int, subject_patterns: list,
                    board_kws: list) -> int:
    """
    Returns a score ≥ 0.  0 = irrelevant, higher = more relevant.
    A link must score ≥ 2 to be considered (year + subject, or year + board, etc.)
    """
    combined = (url + " " + text).lower()
    score = 0

    # Year match (strong signal)
    if str(year) in combined:
        score += 2

    # Subject match
    for pat in subject_patterns:
        if re.search(pat, combined, re.IGNORECASE):
            score += 2
            break

    # Board keyword match
    for kw in board_kws:
        if kw.lower() in combined:
            score += 1
            break

    # Bonus: "question paper" language
    if re.search(r"question.paper|previous.year|pyq|board.paper", combined, re.I):
        score += 1

    return score

# ─────────────────────── file saver ─────────────────────────────────────────

def sanitize(name: str) -> str:
    name = unicodedata.normalize("NFKD", name)
    name = re.sub(r"[^\w\s\-.]", "", name)
    name = re.sub(r"\s+", "_", name.strip())
    return name[:120]

def ensure_dir(p: Path) -> Path:
    p.mkdir(parents=True, exist_ok=True)
    return p

def is_real_pdf(path: Path) -> bool:
    with open(path, "rb") as f:
        return f.read(4) == b"%PDF"

def is_real_doc(path: Path) -> bool:
    # DOCX: PK zip header; DOC: D0 CF magic
    with open(path, "rb") as f:
        magic = f.read(4)
    return magic[:2] == b"PK" or magic == b"\xd0\xcf\x11\xe0"

VALIDATORS = {".pdf": is_real_pdf, ".doc": is_real_doc, ".docx": is_real_doc}

def save_stream(resp: requests.Response, dest: Path) -> bool:
    """Stream resp into dest. Returns True on success."""
    size = 0
    try:
        with open(dest, "wb") as fh:
            for chunk in resp.iter_content(chunk_size=65536):
                if chunk:
                    fh.write(chunk)
                    size += len(chunk)
                    if size > MAX_FILE_SIZE:
                        log.warning("File too large, stopping at 50 MB: %s", dest)
                        break
    except OSError as e:
        log.error("Write error %s: %s", dest, e)
        dest.unlink(missing_ok=True)
        return False

    if dest.stat().st_size < 2048:   # smaller than 2 KB → almost certainly garbage
        dest.unlink(missing_ok=True)
        return False

    # Validate file magic bytes
    ext = dest.suffix.lower()
    validator = VALIDATORS.get(ext)
    if validator and not validator(dest):
        log.warning("Invalid file magic, discarding: %s", dest.name)
        dest.unlink(missing_ok=True)
        return False

    return True

def md5(path: Path) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

# ─────────────────────── core download function ──────────────────────────────

def try_download(file_url: str, dest_dir: Path, stem: str, label: str) -> Optional[Path]:
    """
    Attempt to download file_url.
    Returns saved Path on success, None on failure.
    Only saves PDF / DOC / DOCX.
    """
    resp = fetch_file(file_url)
    if resp is None:
        return None

    ext = ext_from_response(resp, file_url)
    if ext is None:
        log.debug("Not a saveable file (%s): %s",
                  resp.headers.get("Content-Type", "?"), file_url)
        return None

    dest = dest_dir / sanitize(f"{stem}{ext}")
    if dest.exists() and dest.stat().st_size > 2048:
        log.debug("Already exists: %s", dest)
        return dest

    if save_stream(resp, dest):
        log.info("✓ [%s] %s → %s (%s KB)",
                 ext.upper(), label, dest.name,
                 dest.stat().st_size // 1024)
        return dest

    return None

# ─────────────────────── main scraping logic ─────────────────────────────────

def scrape_subject(board: str, cls: str, year: int, subject: str,
                   subject_pats: list, listing_urls: list,
                   dest_dir: Path, board_kws: list) -> dict:
    """
    For one (board, class, year, subject) combination:
      1. Fetch each listing page
      2. Collect all direct-download links scored above threshold
      3. Also do one-level deep crawl on promising HTML links
      4. Download the best files found
    Returns a result dict.
    """
    label  = f"{board}/Cl{cls}/{year}/{subject}"
    result = {"board": board, "class": cls, "year": year,
              "subject": subject, "status": "not_found", "path": None}

    ensure_dir(dest_dir)

    # Skip if already satisfied
    existing = [f for f in dest_dir.iterdir() if f.suffix.lower() in SAVE_EXTS]
    if existing:
        result.update(status="exists", path=str(existing[0]))
        log.debug("SKIP (exists): %s", label)
        return result

    stem = sanitize(f"{board}_Class{cls}_{year}_{subject}")

    # Collect candidate download URLs with their scores
    # { url → score }
    candidates: dict[str, int] = {}

    # Track HTML pages we've already fetched (avoid re-fetching)
    fetched_pages: set[str] = set()

    def process_page(page_url: str, depth: int = 0):
        if page_url in fetched_pages:
            return
        fetched_pages.add(page_url)

        time.sleep(CRAWL_DELAY)
        resp = fetch_page(page_url)
        if resp is None:
            return

        ct = resp.headers.get("Content-Type", "").lower()

        # If listing page itself IS a file (unusual but happens on official sites)
        if "html" not in ct and "xml" not in ct:
            ext = ext_from_response(resp, page_url)
            if ext:
                # Score it generously — it's from a listing URL we trust
                candidates[page_url] = 10
            return

        all_links = links_from_page(resp.text, page_url)

        for lnk in all_links:
            url  = lnk["url"]
            text = lnk["text"]
            score = relevance_score(url, text, year, subject_pats, board_kws)

            # Direct download link with good score → add to candidates
            if lnk["is_direct"] and score >= 2:
                candidates[url] = max(candidates.get(url, 0), score)

            # HTML link that looks very promising → crawl one level deeper
            elif (depth == 0 and DEEP_CRAWL and not lnk["is_direct"]
                  and score >= 3
                  and DOWNLOAD_TEXT_RE.search(text + " " + url)):
                process_page(url, depth=1)

    for listing in listing_urls:
        process_page(listing)

    if not candidates:
        log.debug("No candidates found for %s", label)
        return result

    # Sort by score descending, try each
    sorted_candidates = sorted(candidates.items(), key=lambda x: -x[1])
    log.debug("%d candidate links for %s", len(sorted_candidates), label)

    for file_url, score in sorted_candidates:
        time.sleep(CRAWL_DELAY)
        path = try_download(file_url, dest_dir, stem, label)
        if path:
            result.update(status="ok", path=str(path))
            return result

    result["status"] = "download_failed"
    return result

# ─────────────────────── task builder ────────────────────────────────────────

def fill(tmpl: str, **kw) -> str:
    try:
        return tmpl.format(**kw)
    except KeyError:
        return tmpl

def build_tasks() -> list[dict]:
    tasks = []

    # ── CBSE ─────────────────────────────────────────────────────────────────
    for cls in CBSE_CLASSES:
        for year in YEARS:
            for subj, pats in CBSE_SUBJECTS.items():
                listings = [fill(t, year=year, cls=cls) for t in CBSE_LISTING_PAGES]
                dest = BASE_DIR / "CBSE" / f"Class_{cls}" / str(year) / sanitize(subj)
                tasks.append(dict(
                    board      = "CBSE",
                    cls        = cls,
                    year       = year,
                    subject    = subj,
                    pats       = pats,
                    listings   = listings,
                    dest       = dest,
                    board_kws  = ["cbse", "central board", f"class {cls}", f"class-{cls}"],
                ))

    # ── State boards ──────────────────────────────────────────────────────────
    for board_name, info in STATE_BOARDS.items():
        for cls in info["classes"]:
            for year in YEARS:
                for subj, pats in STATE_SUBJECTS.items():
                    listings = [fill(t, year=year, cls=cls) for t in info["listings"]]
                    dest = (BASE_DIR / sanitize(board_name)
                            / f"Class_{cls}" / str(year) / sanitize(subj))
                    tasks.append(dict(
                        board     = board_name,
                        cls       = cls,
                        year      = year,
                        subject   = subj,
                        pats      = pats,
                        listings  = listings,
                        dest      = dest,
                        board_kws = info["kws"] + [f"class {cls}"],
                    ))

    log.info("Total tasks queued: %d  |  Years: %s", len(tasks), YEARS)
    return tasks

# ─────────────────────── deduplication ───────────────────────────────────────

def dedup(directory: Path):
    log.info("Running deduplication …")
    seen: dict[str, Path] = {}
    removed = 0
    for f in directory.rglob("*"):
        if f.is_file() and f.suffix.lower() in SAVE_EXTS:
            h = md5(f)
            if h in seen:
                f.unlink()
                removed += 1
            else:
                seen[h] = f
    log.info("Dedup done — removed %d duplicate files.", removed)

# ─────────────────────── stats ────────────────────────────────────────────────

class Stats:
    def __init__(self):
        self.ok = self.exists = self.not_found = self.failed = 0

    def update(self, r: dict):
        s = r["status"]
        if   s == "ok":             self.ok        += 1
        elif s == "exists":         self.exists    += 1
        elif s == "not_found":      self.not_found += 1
        else:                       self.failed    += 1

    def __str__(self):
        total = self.ok + self.exists + self.not_found + self.failed
        return (
            f"\n{'═'*52}\n"
            f"  SCRAPER RESULTS\n{'═'*52}\n"
            f"  ✓ New downloads      : {self.ok}\n"
            f"  ↺ Already existed   : {self.exists}\n"
            f"  ✗ Not found          : {self.not_found}\n"
            f"  ⚠ Download failed    : {self.failed}\n"
            f"  ─ Total tasks        : {total}\n"
            f"{'═'*52}"
        )

# ─────────────────────── main ────────────────────────────────────────────────

def main():
    log.info("═══ Indian Board Exam Scraper v3  |  years=%s  |  workers=%d ═══",
             YEARS, WORKERS)
    ensure_dir(BASE_DIR)

    tasks       = build_tasks()
    stats       = Stats()
    results_log = []

    pbar = tqdm(total=len(tasks), unit="task") if HAS_TQDM else None

    def run(t: dict) -> dict:
        return scrape_subject(
            board        = t["board"],
            cls          = t["cls"],
            year         = t["year"],
            subject      = t["subject"],
            subject_pats = t["pats"],
            listing_urls = t["listings"],
            dest_dir     = t["dest"],
            board_kws    = t["board_kws"],
        )

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futs = {pool.submit(run, t): t for t in tasks}
        for fut in as_completed(futs):
            r = fut.result()
            stats.update(r)
            results_log.append(r)
            if pbar:
                pbar.update(1)
                pbar.set_postfix(
                    ok    = stats.ok,
                    exist = stats.exists,
                    miss  = stats.not_found,
                    fail  = stats.failed,
                )

    if pbar:
        pbar.close()

    out = BASE_DIR / "results.json"
    with open(out, "w", encoding="utf-8") as f:
        json.dump(results_log, f, indent=2, ensure_ascii=False)
    log.info("Results log → %s", out)

    dedup(BASE_DIR)

    print(stats)
    print(f"\n📁  Saved under : {BASE_DIR.resolve()}")
    print(f"📋  Full log    : {Path('scraper.log').resolve()}")
    print(f"📊  Results JSON: {out.resolve()}")

if __name__ == "__main__":
    main()