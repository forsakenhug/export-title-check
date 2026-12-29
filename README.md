# Export Title Check

A zero-dependency Node.js regression check for applications whose exported filenames are supposed to preserve title letters, numbers, and combining marks. It catches an exporter that maps several unrelated titles to the same stem, even when each download succeeds.

Run your actual exporter against representative titles, capture just the title-derived part of the filename (omit fixed prefixes and extensions), and save pairs as a JSON array. Then run:

    node check.mjs example.json
    node --test check.test.mjs

Exit 0 means no findings; 1 means title-text loss/change or a shared stem; 2 means invalid input. Comparisons use NFC and ignore punctuation and spacing but preserve case. Two canonically identical original titles are not reported as a collision. A shared stem is exact after NFC, not a prediction of what a particular filesystem or browser will do. This is a preserve-text contract, not a sanitizer, filesystem test, or checker for projects that intentionally transliterate or lowercase.

## Reproduction: Everyread

At mosheDO/everyread commit 7df3d39f84184d794e054be5b4f29068afd45d1f, running only the inspected exportQuotes function with synthetic titles and a saveFile stub produced a shared underscore stem for four distinct titles. The proposed letter/number regex removed that collision but still changed marked Hebrew, Hindi and a decomposed Portuguese title. Normalizing first and preserving combining marks passed all six cases. Browser save dialogs and platform filename rules are out of scope.

To repeat, save the pinned src/main.js locally from the Everyread repository, review the isolated function and run:

    node repro.mjs path-to-reviewed-main.js

Report: https://github.com/mosheDO/everyread/issues/16