
import csv
import json
import hashlib

from collections import Counter
from pathlib import Path
from datetime import datetime, timezone


# ========================================
# CONFIGURATION
# ========================================

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
OUTPUT_DIR = BASE_DIR / "generated"

STRATEGY = "C"
LEXICON_VERSION = "0.3"


# ========================================
# FILE UTILITIES
# ========================================

def read_json(path):

    with open(path, encoding="utf-8") as file:
        return json.load(file)


def write_json(path, data):

    with open(
        path,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            data,
            file,
            ensure_ascii=False,
            indent=2
        )


# ========================================
# LOAD BASELINE VOCABULARY
# ========================================

baseline = set(
    read_json(
        OUTPUT_DIR /
        f"screened-lexicon-{STRATEGY}.json"
    )
)

profiles = read_json(
    OUTPUT_DIR /
    "adjusted-lexical-profiles.json"
)

profile_lookup = {
    p["word"]: p
    for p in profiles
}

curated = set(baseline)

decisions = []
comments = []
seen_words = set()

counts = Counter()


# ========================================
# READ MANUAL REVIEW
# ========================================

review_path = (
    OUTPUT_DIR / "lexicon-review.csv"
)

with open(
    review_path,
    encoding="utf-8-sig",
    newline=""
) as file:

    reader = csv.DictReader(file)

    required_columns = {
        "word",
        "override",
        "automaticDecision",
        "notes",
    }

    if not required_columns.issubset(
        reader.fieldnames or []
    ):

        raise ValueError(
            "Review spreadsheet is missing "
            "required columns."
        )

    for row in reader:

        word = row["word"].strip().lower()

        override = (
            row["override"] or ""
        ).strip().upper()

        notes = (
            row["notes"] or ""
        ).strip()

        if not word:
            continue

        if word in seen_words:

            raise ValueError(
                f"Duplicate review word: {word}"
            )

        seen_words.add(word)

        if word not in profile_lookup:

            raise ValueError(
                f"Unknown review word: {word}"
            )

        expected_decision = (
            "ACCEPT"
            if word in baseline
            else "EXCLUDE"
        )

        actual_decision = (
            row["automaticDecision"]
            .strip()
            .upper()
        )

        if actual_decision != expected_decision:

            raise ValueError(
                f"Baseline mismatch: {word}"
            )

        if override not in ("", "A", "X"):

            raise ValueError(
                f"Invalid override for "
                f"{word}: {override}"
            )

        if notes:

            comments.append({
                "word": word,
                "notes": notes,
                "override": override,
            })

        if override == "A":

            curated.add(word)

            counts["manualAccept"] += 1

            if word not in baseline:
                counts["restored"] += 1

        elif override == "X":

            curated.discard(word)

            counts["manualExclude"] += 1

            if word in baseline:
                counts["removed"] += 1

        else:

            counts["unchanged"] += 1
            continue

        decisions.append({

            "word": word,

            "decision":
                "accept"
                if override == "A"
                else "exclude",

            "reason": notes,

            "automaticDecision":
                expected_decision,

            "source": "manual_review",

            "lexiconVersion":
                LEXICON_VERSION,
        })


# ========================================
# VALIDATE FINAL LEXICON
# ========================================

assert curated.issubset(
    profile_lookup.keys()
)

assert len(curated) == (
    len(baseline)
    + counts["restored"]
    - counts["removed"]
)

for decision in decisions:

    word = decision["word"]

    if decision["decision"] == "accept":
        assert word in curated

    else:
        assert word not in curated


# ========================================
# EXPORT VERSIONED DATA
# ========================================

curated_words = sorted(curated)

lexicon_hash = hashlib.sha256(
    "\n".join(curated_words).encode("utf-8")
).hexdigest()

write_json(
    DATA_DIR /
    f"curated-lexicon-{LEXICON_VERSION}.json",

    curated_words
)

write_json(
    DATA_DIR /
    f"manual-decisions-{LEXICON_VERSION}.json",

    sorted(
        decisions,
        key=lambda d: d["word"]
    )
)

write_json(
    DATA_DIR /
    f"review-comments-{LEXICON_VERSION}.json",

    comments
)

metadata = {

    "lexiconVersion": LEXICON_VERSION,

    "baselineStrategy": STRATEGY,

    "baselineWords": len(baseline),

    "finalWords": len(curated),

    "manualAcceptances":
        counts["manualAccept"],

    "manualExclusions":
        counts["manualExclude"],

    "restoredWords":
        counts["restored"],

    "removedWords":
        counts["removed"],

    "unchangedRows":
        counts["unchanged"],

    "commentCount": len(comments),

    "sha256": lexicon_hash,

    "createdAt":
        datetime.now(
            timezone.utc
        ).isoformat(),
}

write_json(
    DATA_DIR /
    f"lexicon-metadata-{LEXICON_VERSION}.json",

    metadata
)


# ========================================
# SUMMARY
# ========================================

print("\nFINAL LEXICON SUMMARY")
print("=" * 55)

print(
    f"Lexicon version: "
    f"{LEXICON_VERSION}"
)

print(
    f"Baseline vocabulary: "
    f"{len(baseline):,}"
)

print(
    f"Manual acceptances: "
    f"{counts['manualAccept']:,}"
)

print(
    f"Manual exclusions: "
    f"{counts['manualExclude']:,}"
)

print(
    f"Previously excluded words restored: "
    f"{counts['restored']:,}"
)

print(
    f"Previously accepted words removed: "
    f"{counts['removed']:,}"
)

print(
    f"Review comments preserved: "
    f"{len(comments):,}"
)

print(
    f"Final curated vocabulary: "
    f"{len(curated):,}"
)

print(
    f"Net vocabulary change: "
    f"{len(curated) - len(baseline):+,}"
)

print(
    f"\nSHA-256: {lexicon_hash}"
)

print(
    "\nAll manual decisions validated."
)

print(
    "Versioned lexicon files saved."
)
