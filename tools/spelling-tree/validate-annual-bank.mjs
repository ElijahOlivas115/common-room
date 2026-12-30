
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";

import assert from "node:assert/strict";

import { createHash } from "node:crypto";


// ========================================
// CONFIGURATION
// ========================================

const VERSION = "0.3";

const EXPECTED_COUNT = 365;

const EXPECTED_START = "2026-12-28";
const EXPECTED_END = "2027-12-27";

const BATCH_SIZE = 30;

const DATA_DIR = new URL(
  "./data/",
  import.meta.url
);

const OUTPUT_DIR = new URL(
  "./generated/",
  import.meta.url
);

const SQL_DIR = new URL(
  "./generated/annual-publication/",
  import.meta.url
);


// ========================================
// LOAD DATA
// ========================================

function readJson(directory, filename) {
  return JSON.parse(
    readFileSync(
      new URL(filename, directory),
      "utf8"
    )
  );
}

const lexicon = readJson(
  DATA_DIR,
  `curated-lexicon-${VERSION}.json`
);

const metadata = readJson(
  DATA_DIR,
  `lexicon-metadata-${VERSION}.json`
);

const decisions = readJson(
  DATA_DIR,
  `manual-decisions-${VERSION}.json`
);

const originalBank = readJson(
  DATA_DIR,
  "puzzle-bank.json"
);

const profiles = readJson(
  OUTPUT_DIR,
  "adjusted-lexical-profiles.json"
);

const schedule = readJson(
  OUTPUT_DIR,
  `annual-bank-${VERSION}.json`
);

const profileLookup = new Map(
  profiles.map(p => [p.word, p])
);

const approved = new Set(
  decisions
    .filter(d => d.decision === "accept")
    .map(d => d.word)
);

const lexiconSet = new Set(lexicon);


// ========================================
// VERIFY LEXICON
// ========================================

assert.equal(
  lexiconSet.size,
  lexicon.length
);

assert.equal(
  lexicon.length,
  metadata.finalWords
);

const hash = createHash("sha256")
  .update([...lexicon].sort().join("\n"))
  .digest("hex");

assert.equal(hash, metadata.sha256);

for (const word of lexicon) {
  assert.match(word, /^[a-z]{4,}$/);
  assert.ok(new Set(word).size <= 7);
  assert.ok(profileLookup.has(word));
}

for (const decision of decisions) {
  assert.equal(
    lexiconSet.has(decision.word),
    decision.decision === "accept",
    `Manual decision mismatch: ${decision.word}`
  );
}


// ========================================
// VALIDATE CALENDAR
// ========================================

assert.equal(
  schedule.length,
  EXPECTED_COUNT
);

assert.equal(
  schedule[0].puzzleDate,
  EXPECTED_START
);

assert.equal(
  schedule.at(-1).puzzleDate,
  EXPECTED_END
);

const usedDates = new Set();

const usedLetterSets = new Set(
  originalBank.map(
    p => [...p.letters].sort().join("")
  )
);

let validated = 0;
let totalAnswers = 0;


// ========================================
// INDEPENDENT PUZZLE VALIDATION
// ========================================

for (
  let index = 0;
  index < schedule.length;
  index++
) {
  const puzzle = schedule[index];

  const config = puzzle.configuration;

  const date = new Date(
    `${EXPECTED_START}T00:00:00Z`
  );

  date.setUTCDate(
    date.getUTCDate() + index
  );

  const expectedDate =
    date.toISOString().slice(0, 10);

  assert.equal(
    puzzle.puzzleDate,
    expectedDate
  );

  assert.equal(
    puzzle.puzzleKey,
    `daily-${expectedDate}`
  );

  assert.equal(
    puzzle.gameId,
    "spelling-tree"
  );

  assert.equal(puzzle.mode, "daily");

  assert.equal(puzzle.schemaVersion, 1);

  assert.equal(
    config.lexiconVersion,
    VERSION
  );

  assert.ok(
    !usedDates.has(expectedDate),
    "Duplicate puzzle date."
  );

  usedDates.add(expectedDate);

  assert.match(
    config.letters,
    /^[a-z]{7}$/
  );

  const letters = new Set(config.letters);

  assert.equal(letters.size, 7);

  assert.equal(config.center.length, 1);

  assert.ok(letters.has(config.center));

  const canonicalLetters =
    [...letters].sort().join("");

  assert.ok(
    !usedLetterSets.has(canonicalLetters),
    "Repeated seven-letter set."
  );

  usedLetterSets.add(canonicalLetters);


  // Directly filter the entire lexicon.
  // No bitmasks or subset enumeration.

  const expectedWords = lexicon.filter(
    word =>
      word.length >= 4
      && word.includes(config.center)
      && [...word].every(
        letter => letters.has(letter)
      )
  ).sort();

  const actualWords = puzzle.answers
    .map(answer => answer.word)
    .sort();

  assert.deepEqual(
    actualWords,
    expectedWords,
    `Answer mismatch: ${expectedDate}`
  );

  assert.ok(
    expectedWords.length >= 35
    && expectedWords.length <= 100
  );

  assert.equal(
    config.totalWords,
    expectedWords.length
  );

  let expectedScore = 0;
  let expectedPangrams = 0;

  const expectedHints = {};

  const expectedTwoLetterHints = {};

  const expectedPangramWords = [];

  for (const answer of puzzle.answers) {
    const word = answer.word;

    const pangram = [...letters].every(
      letter => word.includes(letter)
    );

    const points =
      (word.length === 4 ? 1 : word.length)
      + (pangram ? 7 : 0);

    assert.equal(
      answer.points,
      points
    );

    assert.equal(
      answer.isPangram,
      pangram
    );

    expectedScore += points;

    if (pangram) {
      expectedPangrams++;

      expectedPangramWords.push(word);
    }

    const initial = word[0];
    const length = word.length;

    const prefix = word.slice(0, 2);

expectedTwoLetterHints[prefix] =
  (expectedTwoLetterHints[prefix] ?? 0) + 1;

    expectedHints[initial] ??= {};

    expectedHints[initial][length] =
      (
        expectedHints[initial][length]
        ?? 0
      ) + 1;
  }

  assert.ok(
    expectedPangrams >= 1
    && expectedPangrams <= 5
  );

  assert.equal(
    config.totalPangrams,
    expectedPangrams
  );

  assert.equal(
    config.maximumScore,
    expectedScore
  );

  assert.equal(
    config.geniusScore,
    Math.ceil(expectedScore * 0.7)
  );

  assert.deepEqual(
    config.hintMatrix,
    expectedHints
  );

  assert.deepEqual(
    config.twoLetterHints,
    expectedTwoLetterHints,
    `Two-letter hint mismatch: ${expectedDate}`
  );

  // Validate the selected anchor.

  const anchor = puzzle.curation.anchor;

  assert.ok(
    expectedPangramWords.includes(anchor)
  );

  assert.ok(anchor.length <= 12);

  assert.ok(
    profileLookup.get(anchor).adjustedZipf
      >= 3.0
    || approved.has(anchor)
  );

  // Ensure developer-only information
  // has not entered public configuration.

  assert.deepEqual(
    Object.keys(config).sort(),

    [
      "letters",
      "center",
      "totalWords",
      "totalPangrams",
      "maximumScore",
      "geniusScore",
      "hintMatrix",
      "twoLetterHints",
      "lexiconVersion",
    ].sort()
  );

  validated++;
  totalAnswers += expectedWords.length;

  if (validated % 50 === 0) {
    console.log(
      `Validated ${validated} / `
      + `${EXPECTED_COUNT} puzzles.`
    );
  }
}

console.log(
  `\n${validated}/${EXPECTED_COUNT} `
  + "puzzles passed independent validation."
);

console.log(
  `${totalAnswers.toLocaleString()} `
  + "private answer records verified."
);


// ========================================
// SQL SERIALIZATION
// ========================================

function sqlString(value) {
  return "'" + String(value)
    .replaceAll("'", "''") + "'";
}

function puzzleSql(puzzle) {
  const config = sqlString(
    JSON.stringify(
      puzzle.configuration
    )
  );

  const values = puzzle.answers.map(
    answer =>
      "("
      + sqlString(answer.word)
      + ", "
      + answer.points
      + ", "
      + (
        answer.isPangram
          ? "true"
          : "false"
      )
      + ")"
  ).join(",\n    ");

  return `
with new_puzzle as (
  insert into public.puzzles (
    game_id,
    puzzle_key,
    mode,
    puzzle_date,
    configuration,
    schema_version
  )
  values (
    ${sqlString(puzzle.gameId)},
    ${sqlString(puzzle.puzzleKey)},
    ${sqlString(puzzle.mode)},
    ${sqlString(puzzle.puzzleDate)}::date,
    ${config}::jsonb,
    ${puzzle.schemaVersion}
  )
  returning id
)
insert into private.spelling_tree_answers (
  puzzle_id,
  word,
  points,
  is_pangram
)
select
  new_puzzle.id,
  answers.word,
  answers.points,
  answers.is_pangram
from new_puzzle
cross join (
  values
    ${values}
) as answers(word, points, is_pangram);
`;
}


// ========================================
// GENERATE PUBLICATION BATCHES
// ========================================

mkdirSync(
  SQL_DIR,
  { recursive: true }
);

const manifest = [];

for (
  let offset = 0;
  offset < schedule.length;
  offset += BATCH_SIZE
) {
  const batch = schedule.slice(
    offset,
    offset + BATCH_SIZE
  );

  const batchNumber =
    Math.floor(offset / BATCH_SIZE) + 1;

  const label = String(
    batchNumber
  ).padStart(2, "0");

  const filename =
    `publish-batch-${label}.sql`;

  const firstDate =
    batch[0].puzzleDate;

  const lastDate =
    batch.at(-1).puzzleDate;

  const answerCount = batch.reduce(
    (sum, puzzle) =>
      sum + puzzle.answers.length,
    0
  );

  const sql = [
    `-- Spelling Tree annual bank v${VERSION}`,
    `-- Batch ${label}`,
    `-- ${firstDate} through ${lastDate}`,
    "",
    "begin;",
    ...batch.map(puzzleSql),
    "commit;",
    "",
  ].join("\n");

  writeFileSync(
    new URL(filename, SQL_DIR),
    sql,
    "utf8"
  );

  manifest.push({
    batch: batchNumber,
    filename,
    firstDate,
    lastDate,
    puzzles: batch.length,
    privateAnswers: answerCount,
  });
}

writeFileSync(
  new URL(
    "publication-manifest.json",
    SQL_DIR
  ),

  JSON.stringify(
    manifest,
    null,
    2
  ),

  "utf8"
);

console.log("\nPUBLICATION MANIFEST");

console.table(manifest);

console.log(
  `\n${manifest.length} SQL batches generated.`
);

console.log(
  "All validation checks passed."
);

console.log(
  "Ready for database publication."
);
