
import csv
import json

from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean, median

from nltk.corpus import wordnet as wn
from wordfreq import zipf_frequency


# ========================================
# CONFIGURATION
# ========================================

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
OUTPUT_DIR = BASE_DIR / "generated"

STRATEGIES = {
    "A": {
        "name": "Permissive",
        "answerZipf": 1.5,
        "anchorZipf": 2.0,
    },
    "B": {
        "name": "Balanced",
        "answerZipf": 2.0,
        "anchorZipf": 2.5,
    },
    "C": {
        "name": "Accessible",
        "answerZipf": 2.5,
        "anchorZipf": 3.0,
    },
    "D": {
        "name": "Conservative",
        "answerZipf": 3.0,
        "anchorZipf": 3.5,
    },
}

MIN_WORDS = 35
MAX_WORDS = 100
MAX_PANGRAMS = 5
MAX_ANCHOR_LENGTH = 12


# ========================================
# LOAD EXISTING DATA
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
        json.dump(data, file, indent=2)


profiles = read_json(
    OUTPUT_DIR / "lexical-profiles.json"
)

original_bank = read_json(
    DATA_DIR / "puzzle-bank.json"
)


# ========================================
# LETTER MASK UTILITIES
# ========================================

def letter_mask(word):
    mask = 0

    for letter in word:
        mask |= 1 << (
            ord(letter) - ord("a")
        )

    return mask


def mask_to_letters(mask):
    return "".join(
        chr(ord("a") + i)
        for i in range(26)
        if mask & (1 << i)
    )


def count_bits(mask):
    return bin(mask).count("1")


existing_masks = {
    letter_mask(puzzle["letters"])
    for puzzle in original_bank
}


# ========================================
# MORPHOLOGY-ADJUSTED FREQUENCY
# ========================================

def get_base_forms(word):

    bases = set()

    for pos in (
        wn.NOUN,
        wn.VERB,
        wn.ADJ,
        wn.ADV
    ):

        base = wn.morphy(word, pos)

        if not base or base == word:
            continue

        if any(
            lemma.name() == base

            for synset in wn.synsets(
                base,
                pos=pos
            )

            for lemma in synset.lemmas()
        ):
            bases.add(base)

    return sorted(bases)


print("Calculating adjusted frequencies...")

adjusted_count = 0

for profile in profiles:

    word = profile["word"]

    bases = []

    if profile["commonWordEvidence"]:
        bases = get_base_forms(word)

    frequencies = [profile["zipf"]]

    frequencies.extend(
        zipf_frequency(base, "en")
        for base in bases
    )

    profile["baseForms"] = bases

    profile["adjustedZipf"] = max(
        frequencies
    )

    profile["mask"] = letter_mask(word)

    if (
        profile["adjustedZipf"]
        > profile["zipf"]
    ):
        adjusted_count += 1


print(
    f"Adjusted frequencies for "
    f"{adjusted_count:,} words."
)

write_json(
    OUTPUT_DIR / "adjusted-lexical-profiles.json",
    profiles
)


# ========================================
# INSPECT REPRESENTATIVE WORDS
# ========================================

profile_lookup = {
    profile["word"]: profile
    for profile in profiles
}

print("\nADJUSTED REPRESENTATIVE WORDS")
print("=" * 65)

for word in [
    "gambit",
    "gambits",
    "caribou",
    "gouache",
    "paucity",
    "walked",
    "walking",
    "played",
    "matchup",
]:

    profile = profile_lookup.get(word)

    if not profile:
        continue

    print(
        f"{word:<14}"
        f"{profile['zipf']:>5.2f}"
        f" -> "
        f"{profile['adjustedZipf']:>5.2f}"
        f"   "
        f"{', '.join(profile['baseForms'])}"
    )


# ========================================
# GENERATE SCREENED CANDIDATES
# ========================================

def generate_candidates(
    accepted_profiles,
    anchor_threshold
):

    words_by_mask = defaultdict(list)

    for profile in accepted_profiles:

        words_by_mask[
            profile["mask"]
        ].append(profile)

    candidates = []

    for mask, pangrams in words_by_mask.items():

        if count_bits(mask) != 7:
            continue

        if mask in existing_masks:
            continue

        if len(pangrams) > MAX_PANGRAMS:
            continue

        eligible_anchors = [

            profile
            for profile in pangrams

            if (
                profile["adjustedZipf"]
                >= anchor_threshold
            )

            and (
                profile["length"]
                <= MAX_ANCHOR_LENGTH
            )
        ]

        if not eligible_anchors:
            continue

        anchor = max(
            eligible_anchors,
            key=lambda p: (
                p["adjustedZipf"],
                -p["length"],
                p["word"],
            )
        )

        letters = mask_to_letters(mask)

        pool = []

        subset = mask

        while subset:

            pool.extend(
                words_by_mask.get(
                    subset,
                    []
                )
            )

            subset = (subset - 1) & mask

        for center in letters:

            center_mask = letter_mask(
                center
            )

            answers = [
                profile
                for profile in pool
                if profile["mask"] & center_mask
            ]

            total_words = len(answers)

            if not (
                MIN_WORDS
                <= total_words
                <= MAX_WORDS
            ):
                continue

            maximum_score = sum(
                (
                    1
                    if p["length"] == 4
                    else p["length"]
                )
                +
                (
                    7
                    if p["mask"] == mask
                    else 0
                )
                for p in answers
            )

            familiar_count = sum(
                p["adjustedZipf"] >= 3.0
                for p in answers
            )

            candidates.append({
                "letters": letters,
                "center": center,
                "anchor": anchor["word"],
                "anchorZipf":
                    anchor["adjustedZipf"],
                "pangrams": sorted(
                    p["word"]
                    for p in pangrams
                ),
                "totalWords": total_words,
                "totalPangrams": len(pangrams),
                "maximumScore": maximum_score,
                "meanZipf": round(
                    mean(
                        p["adjustedZipf"]
                        for p in answers
                    ),
                    3
                ),
                "familiarShare": round(
                    familiar_count
                    / total_words,
                    4
                ),
            })

    return candidates


# ========================================
# EVALUATE EACH SCREENING STRATEGY
# ========================================

summaries = []

for key, strategy in STRATEGIES.items():

    print(
        f"\nEvaluating strategy {key}: "
        f"{strategy['name']}"
    )

    accepted = [

        profile
        for profile in profiles

        if profile["commonWordEvidence"]

        and (
            profile["adjustedZipf"]
            >= strategy["answerZipf"]
        )
    ]

    candidates = generate_candidates(
        accepted,
        strategy["anchorZipf"]
    )

    candidates.sort(
        key=lambda p: (
            -p["anchorZipf"],
            -p["familiarShare"],
            abs(p["totalWords"] - 55),
            p["letters"],
            p["center"],
        )
    )

    distinct_sets = len({
        candidate["letters"]
        for candidate in candidates
    })

    summary = {
        "strategy": key,
        "name": strategy["name"],
        "answerZipf":
            strategy["answerZipf"],
        "anchorZipf":
            strategy["anchorZipf"],
        "acceptedWords": len(accepted),
        "candidatePuzzles": len(candidates),
        "distinctLetterSets": distinct_sets,
        "medianAnswers": (
            median(
                p["totalWords"]
                for p in candidates
            )
            if candidates
            else 0
        ),
        "meanFamiliarShare": (
            round(
                mean(
                    p["familiarShare"]
                    for p in candidates
                ),
                3
            )
            if candidates
            else 0
        ),
    }

    summaries.append(summary)

    write_json(
        OUTPUT_DIR /
        f"screened-lexicon-{key}.json",

        sorted(
            profile["word"]
            for profile in accepted
        )
    )

    write_json(
        OUTPUT_DIR /
        f"screened-candidates-{key}.json",

        candidates
    )

    print(
        f"Accepted words: "
        f"{len(accepted):,}"
    )

    print(
        f"Candidate puzzles: "
        f"{len(candidates):,}"
    )

    print(
        f"Distinct letter sets: "
        f"{distinct_sets:,}"
    )

    print(
        f"Median answers: "
        f"{summary['medianAnswers']}"
    )

    print(
        f"Mean familiar share: "
        f"{summary['meanFamiliarShare']:.1%}"
    )

    if candidates:

        fieldnames = list(
            candidates[0].keys()
        )

        with open(
            OUTPUT_DIR /
            f"screened-candidates-{key}.csv",

            "w",
            encoding="utf-8-sig",
            newline=""
        ) as file:

            writer = csv.DictWriter(
                file,
                fieldnames=fieldnames
            )

            writer.writeheader()

            for candidate in candidates:

                row = dict(candidate)

                row["pangrams"] = "; ".join(
                    row["pangrams"]
                )

                writer.writerow(row)


# ========================================
# FINAL COMPARISON
# ========================================

write_json(
    OUTPUT_DIR /
    "screening-summary.json",

    summaries
)

print("\nSCREENING STRATEGY COMPARISON")
print("=" * 85)

print(
    f"{'Strategy':<12}"
    f"{'Words':>10}"
    f"{'Puzzles':>12}"
    f"{'Letter sets':>14}"
    f"{'Median size':>14}"
    f"{'Familiar %':>14}"
)

for summary in summaries:

    print(
        f"{summary['strategy']:<12}"
        f"{summary['acceptedWords']:>10,}"
        f"{summary['candidatePuzzles']:>12,}"
        f"{summary['distinctLetterSets']:>14,}"
        f"{summary['medianAnswers']:>14.1f}"
        f"{summary['meanFamiliarShare']:>13.1%}"
    )

print("\nScreening analysis complete.")
