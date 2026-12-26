
import {
  mkdirSync,
  writeFileSync,
} from "node:fs";

import { argv } from "node:process";

import {
  buildSchedule,
} from "./schedule.mjs";

// ========================================
// SQL FORMATTING
// ========================================

function sqlString(value) {
  return "'" +
    String(value).replaceAll("'", "''") +
    "'";
}

function sqlJson(value) {
  return sqlString(
    JSON.stringify(value)
  ) + "::jsonb";
}

// ========================================
// GENERATE SQL FOR ONE PUZZLE
// ========================================

function generatePuzzleSql(puzzle) {
  const answerValues = puzzle.answers
    .map((answer) =>
      `(
        ${sqlString(answer.word)},
        ${answer.points},
        ${answer.isPangram}
      )`
    )
    .join(",\n");

  return `
-- Puzzle date: ${puzzle.puzzleDate}

with inserted_puzzle as (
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
        ${sqlJson(puzzle.configuration)},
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
    inserted_puzzle.id,
    answers.word,
    answers.points,
    answers.is_pangram
from inserted_puzzle
cross join (
    values
    ${answerValues}
) as answers(word, points, is_pangram);
`;
}

// ========================================
// COMMAND-LINE ARGUMENTS
// ========================================

const startDate = argv[2];
const count = Number(argv[3]);
const startIndex = Number(argv[4] ?? 0);

if (!startDate || !argv[3]) {
  throw new Error(
    "Usage: node tools/spelling-tree/publish.mjs " +
    "YYYY-MM-DD count [startIndex]"
  );
}

const schedule = buildSchedule(
  startDate,
  count,
  startIndex
);

// ========================================
// GENERATE PUBLICATION TRANSACTION
// ========================================

const sql = [
  "-- Generated Spelling Tree publication",
  "-- Contains private answer data.",
  "-- Do not commit or publicly distribute.",
  "",
  "begin;",
  ...schedule.map(generatePuzzleSql),
  "commit;",
  "",
].join("\n");

const outputDirectory = new URL(
  "./generated/",
  import.meta.url
);

mkdirSync(outputDirectory, {
  recursive: true,
});

const filename =
  `publish-${startDate}-${count}.sql`;

const outputFile = new URL(
  filename,
  outputDirectory
);

writeFileSync(
  outputFile,
  sql,
  "utf8"
);

// ========================================
// SPOILER-FREE PUBLICATION SUMMARY
// ========================================

console.log(
  "\nSPELLING TREE — PUBLICATION READY\n"
);

console.table(
  schedule.map((puzzle) => ({
    date: puzzle.puzzleDate,
    words: puzzle.configuration.totalWords,
    pangrams:
      puzzle.configuration.totalPangrams,
    maxScore:
      puzzle.configuration.maximumScore,
  }))
);

console.log(
  `Generated ${schedule.length} puzzles.`
);

console.log(
  `Output: tools/spelling-tree/generated/${filename}`
);

console.log(
  "\nExecute the generated SQL in Supabase.\n"
);
