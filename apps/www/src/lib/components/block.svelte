<script module lang="ts">
  import { Button, Field, gtag } from '@quantm.io/ui';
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
    gtag('event', cmd.includes('@quantm.io/loop') || cmd.startsWith('npx') ? 'npm_copy' : 'cmd_copy', {
      event_label: 'docs_copy',
      command: cmd,
      value: 1,
    });
  };
</script>

<div class="cmd">
  <Field class="cmd-field">
    <Field.Input value={cmd} disabled aria-label={`Command: ${cmd}`} />
  </Field>
  <Button kind="secondary" icon={done ? 'check' : 'copy'} aria-label={done ? `Copied ${cmd}` : `Copy ${cmd}`} onclick={oncopy} />
</div>
