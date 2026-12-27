
import csv
import json

from collections import Counter, defaultdict
from pathlib import Path


# ========================================
# CONFIGURATION
# ========================================

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "generated"

STRATEGY = "C"

REVIEW_PUZZLES = 14
GLOBAL_REVIEW_LIMIT = 100

MIN_REJECTED_ZIPF = 2.5


# ========================================
# LOAD DATA
# ========================================

def read_json(filename):

    with open(
        OUTPUT_DIR / filename,
        encoding="utf-8"
    ) as file:

        return json.load(file)


profiles = read_json(
    "adjusted-lexical-profiles.json"
)

candidates = read_json(
    f"screened-candidates-{STRATEGY}.json"
)

accepted = set(
    read_json(
        f"screened-lexicon-{STRATEGY}.json"
    )
)

profile_lookup = {
    p["word"]: p
    for p in profiles
}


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


words_by_mask = defaultdict(list)

for profile in profiles:

    words_by_mask[
        profile["mask"]
    ].append(profile)


def get_original_answers(puzzle):

    mask = letter_mask(
        puzzle["letters"]
    )

    center = letter_mask(
        puzzle["center"]
    )

    answers = []

    subset = mask

    while subset:

        if subset & center:

            answers.extend(
                words_by_mask.get(
                    subset,
                    []
                )
            )

        subset = (subset - 1) & mask

    return answers


# ========================================
# SELECT REPRESENTATIVE PUZZLES
# ========================================

def quality_score(puzzle):

    return (
        2.0 * puzzle["familiarShare"]

        + 0.35 * min(
            puzzle["anchorZipf"],
            5.0
        )

        - 0.015 * abs(
            puzzle["totalWords"] - 60
        )
    )


# Retain one strong configuration
# per distinct letter set.

best_by_letters = {}

for puzzle in candidates:

    letters = puzzle["letters"]

    previous = best_by_letters.get(
        letters
    )

    if (
        previous is None

        or quality_score(puzzle)
        > quality_score(previous)
    ):

        best_by_letters[letters] = puzzle


pool = list(
    best_by_letters.values()
)

selected = []
used_letters = set()
root_counts = Counter()

while len(selected) < REVIEW_PUZZLES:

    best = None
    best_score = float("-inf")

    for puzzle in pool:

        letters = puzzle["letters"]

        if letters in used_letters:
            continue

        letter_set = set(letters)

        maximum_overlap = max(
            (
                len(
                    letter_set
                    & set(p["letters"])
                )

                for p in selected
            ),
            default=0
        )

        score = (
            quality_score(puzzle)

            - 0.30 * maximum_overlap

            - 0.40 * root_counts[
                puzzle["center"]
            ]
        )

        if score > best_score:

            best = puzzle
            best_score = score

    if best is None:

        raise RuntimeError(
            "Insufficient review candidates."
        )

    selected.append(best)

    used_letters.add(
        best["letters"]
    )

    root_counts[
        best["center"]
    ] += 1


# ========================================
# IDENTIFY REVIEW PUZZLE VOCABULARY
# ========================================

review_impact = Counter()

for puzzle in selected:

    for profile in get_original_answers(
        puzzle
    ):

        review_impact[
            profile["word"]
        ] += 1


# ========================================
# CALCULATE GLOBAL PUZZLE IMPACT
# ========================================

global_impact = Counter()

for puzzle in pool:

    for profile in get_original_answers(
        puzzle
    ):

        global_impact[
            profile["word"]
        ] += 1


# ========================================
# BUILD REVIEW QUEUE
# ========================================

queue = {}


def add_word(word, source):

    if word not in queue:

        profile = profile_lookup[word]

        queue[word] = {
            "word": word,

            "override": "",

            "automaticDecision":
                "ACCEPT"
                if word in accepted
                else "EXCLUDE",

            "adjustedZipf":
                profile["adjustedZipf"],

            "originalZipf":
                profile["zipf"],

            "category":
                profile["category"],

            "baseForms":
                "; ".join(
                    profile["baseForms"]
                ),

            "reviewPuzzles":
                review_impact[word],

            "candidateSets":
                global_impact[word],

            "source": source,

            "notes": "",
        }


# Include every accepted answer from
# our fourteen selected puzzles.

for word in review_impact:

    if word in accepted:

        add_word(
            word,
            "initial_puzzles"
        )


# Include likely false negatives from
# our fourteen selected puzzles.

for word in review_impact:

    if word in accepted:
        continue

    profile = profile_lookup[word]

    if profile["capitalizedOnly"]:
        continue

    if (
        profile["commonWordEvidence"]

        or profile["adjustedZipf"]
        >= MIN_REJECTED_ZIPF
    ):

        add_word(
            word,
            "possible_false_negative"
        )


# Include additional globally influential
# words that were rejected but have
# plausible evidence of legitimacy.

global_review = [

    word
    for word in global_impact

    if word not in accepted

    and word not in queue

    and not profile_lookup[word][
        "capitalizedOnly"
    ]

    and (
        profile_lookup[word][
            "commonWordEvidence"
        ]

        or profile_lookup[word][
            "adjustedZipf"
        ] >= MIN_REJECTED_ZIPF
    )
]

global_review.sort(
    key=lambda word: (

        -global_impact[word],

        -profile_lookup[word][
            "adjustedZipf"
        ],

        word
    )
)

for word in global_review[
    :GLOBAL_REVIEW_LIMIT
]:

    add_word(
        word,
        "global_impact"
    )


# ========================================
# SORT REVIEW QUEUE
# ========================================

rows = sorted(

    queue.values(),

    key=lambda row: (

        row["automaticDecision"]
        != "ACCEPT",

        row["source"]
        == "global_impact",

        row["word"]
    )
)


# ========================================
# EXPORT REVIEW FILES
# ========================================

with open(

    OUTPUT_DIR /
    "lexicon-review.csv",

    "w",

    encoding="utf-8-sig",

    newline=""

) as file:

    writer = csv.DictWriter(

        file,

        fieldnames=[
            "word",
            "override",
            "automaticDecision",
            "adjustedZipf",
            "originalZipf",
            "category",
            "baseForms",
            "reviewPuzzles",
            "candidateSets",
            "source",
            "notes",
        ]
    )

    writer.writeheader()

    writer.writerows(rows)


with open(

    OUTPUT_DIR /
    "review-puzzles.json",

    "w",

    encoding="utf-8"

) as file:

    json.dump(
        selected,
        file,
        indent=2
    )


# ========================================
# SUMMARIZE RESULTS
# ========================================

accepted_review = sum(

    row["automaticDecision"] == "ACCEPT"

    for row in rows
)

rejected_review = (
    len(rows) - accepted_review
)

print("\nREVIEW PREPARATION SUMMARY")
print("=" * 55)

print(
    f"Selected puzzles: "
    f"{len(selected)}"
)

print(
    f"Original unique words across puzzles: "
    f"{len(review_impact):,}"
)

print(
    f"Accepted words to scan: "
    f"{accepted_review:,}"
)

print(
    f"Rejected words to scan: "
    f"{rejected_review:,}"
)

print(
    f"Total review queue: "
    f"{len(rows):,}"
)

print(
    f"Original puzzle words omitted "
    f"from review: "
    f"{sum(w not in queue for w in review_impact):,}"
)

print("\nSELECTED REVIEW PUZZLES")
print("=" * 65)

for index, puzzle in enumerate(
    selected,
    start=1
):

    print(

        f"{index:>2}. "

        f"{puzzle['letters']}  "

        f"Root: {puzzle['center']}  "

        f"Anchor: "
        f"{puzzle['anchor']:<15}"

        f"Words: "
        f"{puzzle['totalWords']:>3}"
    )

print(
    "\nReview files saved successfully."
)
