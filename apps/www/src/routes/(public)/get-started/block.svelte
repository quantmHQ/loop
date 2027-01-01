<script module lang="ts">
  import { Button, Field } from '@quantm.io/ui';
</script>

<script lang="ts">
  interface Props {
    cmd: string;
  }

  let { cmd }: Props = $props();
  let done = $state(false);

  const oncopy = async () => {
    await navigator.clipboard.writeText(cmd);
    done = true;
    setTimeout(() => {
      done = false;
    }, 2000);
  };
</script>

<div class="cmd">
  <Field class="cmd-field">
    <Field.Input value={cmd} disabled aria-label="Command" />
  </Field>
  <Button kind="secondary" icon={done ? 'check' : 'copy'} aria-label="Copy" onclick={oncopy} />
</div>
