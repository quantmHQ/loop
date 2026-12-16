# worktree

## frame

The session now stands in the worktree's world; base is outside it.

## objective

The session works inside that worktree; the base carries nothing of the change.

<condition order="1">
  <when guard="a worktree for this work already exists">
    <step name="re-enter" order="1" inline="true">find it, re-enter it. Never recreate.</step>
  </when>
  <default>
    <step name="create" order="1" inline="true">create one off the current base</step>
  </default>
</condition>
<step name="move" order="2" inline="true">move the session into the worktree — every edit, command, and child after this runs there</step>
