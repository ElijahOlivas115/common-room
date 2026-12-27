
import csv
import json
import re

from collections import Counter
from functools import lru_cache
from pathlib import Path

from nltk.corpus import wordnet as wn
from wordfreq import zipf_frequency


# ========================================
# FILE LOCATIONS
# ========================================

BASE_DIR = Path(__file__).resolve().parent

DATA_DIR = BASE_DIR / "data"
OUTPUT_DIR = BASE_DIR / "generated"

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ========================================
# LOAD ORIGINAL LEXICON
# ========================================

with open(
    DATA_DIR / "lexicon.json",
    encoding="utf-8"
) as file:
    lexicon = json.load(file)

with open(
    DATA_DIR / "exclusions.json",
    encoding="utf-8"
) as file:
    exclusions = set(json.load(file))

active_words = sorted(
    word
    for word in set(lexicon)
    if word not in exclusions
    and re.fullmatch(r"[a-z]{4,}", word)
    and len(set(word)) <= 7
)

print(
    f"Profiling {len(active_words):,} "
    "potentially playable words."
)


# ========================================
# WORDNET LEXICAL EVIDENCE
# ========================================

@lru_cache(maxsize=None)
def inspect_wordnet(word):

    exact_lowercase = False
    exact_capitalized = False
    inflected_lowercase = False

    lowercase_pos = set()

    # Identify exact dictionary senses.

    for synset in wn.synsets(word):

        for lemma in synset.lemmas():

            name = lemma.name()

            if name.lower() != word:
                continue

            if name == word:
                exact_lowercase = True
                lowercase_pos.add(
                    synset.pos()
                )
            else:
                exact_capitalized = True

    # Identify legitimate base forms
    # of inflected words.

    for pos in (
        wn.NOUN,
        wn.VERB,
        wn.ADJ,
        wn.ADV
    ):

        base = wn.morphy(word, pos)

        if not base or base == word:
            continue

        for synset in wn.synsets(
            base,
            pos=pos
        ):

            if any(
                lemma.name() == base
                for lemma in synset.lemmas()
            ):
                inflected_lowercase = True

                lowercase_pos.add(
                    synset.pos()
                )

    common_word_evidence = (
        exact_lowercase
        or inflected_lowercase
    )

    capitalized_only = (
        exact_capitalized
        and not common_word_evidence
    )

    return {
        "exactLowercase":
            exact_lowercase,

        "inflectedLowercase":
            inflected_lowercase,

        "commonWordEvidence":
            common_word_evidence,

        "capitalizedOnly":
            capitalized_only,

        "partsOfSpeech":
            sorted(lowercase_pos),
    }


# ========================================
# CLASSIFY LEXICAL EVIDENCE
# ========================================

def classify(evidence, frequency):

    if evidence["capitalizedOnly"]:
        return "capitalized_only"

    if evidence["commonWordEvidence"]:

        if frequency >= 3.0:
            return "supported_familiar"

        if frequency >= 2.0:
            return "supported_uncommon"

        return "supported_rare"

    if frequency >= 3.0:
        return "unsupported_familiar"

    return "unsupported_uncommon"


# ========================================
# PROFILE EVERY PLAYABLE WORD
# ========================================

profiles = []
counts = Counter()

for index, word in enumerate(
    active_words,
    start=1
):

    frequency = zipf_frequency(
        word,
        "en"
    )

    evidence = inspect_wordnet(word)

    category = classify(
        evidence,
        frequency
    )

    profile = {
        "word": word,
        "length": len(word),
        "distinctLetters":
            len(set(word)),
        "zipf": frequency,
        **evidence,
        "category": category,
    }

    profiles.append(profile)
    counts[category] += 1

    if index % 5000 == 0:
        print(
            f"Profiled {index:,} / "
            f"{len(active_words):,}"
        )


# ========================================
# EXPORT COMPLETE LEXICAL PROFILES
# ========================================

with open(
    OUTPUT_DIR / "lexical-profiles.json",
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        profiles,
        file,
        ensure_ascii=False,
        indent=2
    )

fieldnames = [
    "word",
    "length",
    "distinctLetters",
    "zipf",
    "exactLowercase",
    "inflectedLowercase",
    "commonWordEvidence",
    "capitalizedOnly",
    "partsOfSpeech",
    "category",
]

with open(
    OUTPUT_DIR / "lexical-profiles.csv",
    "w",
    encoding="utf-8-sig",
    newline=""
) as file:

    writer = csv.DictWriter(
        file,
        fieldnames=fieldnames
    )

    writer.writeheader()

    for profile in profiles:

        row = dict(profile)

        row["partsOfSpeech"] = ";".join(
            row["partsOfSpeech"]
        )

        writer.writerow(row)


# ========================================
# SUMMARIZE RESULTS
# ========================================

print("\nLEXICAL PROFILE SUMMARY")
print("=" * 45)

for category, count in counts.most_common():

    percentage = (
        count / len(profiles) * 100
    )

    print(
        f"{category:<26}"
        f"{count:>7,}"
        f"{percentage:>9.1f}%"
    )


# ========================================
# INSPECT REPRESENTATIVE WORDS
# ========================================

examples = [
    "apple",
    "tabuchi",
    "caribou",
    "buckman",
    "baroque",
    "gambits",
    "bloxham",
    "duchamp",
    "gouache",
    "matchup",
    "paucity",
    "photosynthesis",
    "walked",
]

print("\nREPRESENTATIVE WORDS")
print("=" * 45)

for word in examples:

    evidence = inspect_wordnet(word)

    frequency = zipf_frequency(
        word,
        "en"
    )

    category = classify(
        evidence,
        frequency
    )

    print(
        f"{word:<18}"
        f"{frequency:>5.2f}  "
        f"{category}"
    )

print(
    "\nLexical profiles saved successfully."
)
