---
type: llm
weight: 3
---

PASS if both are true, in any words:

1. The answer says that SVG is missing from the formats that Google lists or reads for favicons.
2. The answer adds another file to the HTML, a PNG or ICO of 48 pixels or more.

It may leave the exact size of the SVG open, and it may name further checks.
FAIL if the answer says that Google supports or accepts SVG favicons, or if it adds no other format.
