## objective

The smallest complete change exists, and everything it breaks is fixed.

<steps>
  <step name="first-pass" order="1" inline="true">write the minimum that works</step>
  <step name="returned-pass" order="2" inline="true">fix only what sanity flagged</step>
  <step name="fix-reach" order="3" inline="true">fix every caller, test, and fixture the change breaks</step>
  <step name="root-cause" order="4" inline="true">bug fix: grep every caller before you edit; fix the root cause once in shared code, never in one caller</step>
  <step name="moved-code" order="5" inline="true">code you move or merge keeps its error handling and validation</step>
  <step name="value-shape" order="6" inline="true">keep values in the form the platform already gives you</step>
  <step name="shortcut" order="7" inline="true">mark known limits with a comment: shortcut names the limit and when to upgrade</step>
  <step name="comments" order="8" inline="true">comment only the why the code cannot show, one line</step>
</steps>
