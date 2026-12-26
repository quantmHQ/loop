<script lang="ts">
  // Proves the from-source edge: @quantm.io/ui resolves from src/ through the
  // @quantm/source condition (vite.config.ts). The lifted homepage replaces it.
  import { Hello } from '@quantm.io/ui';
</script>

<Hello name="quantm" />
