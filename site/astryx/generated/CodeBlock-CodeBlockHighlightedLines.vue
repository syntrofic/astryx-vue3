<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock } from '../../../src'

</script>

<template>
  <SCodeBlock :code="&quot;interface User {\n  id: string;\n  name: string;\n}\n\nexport function useUser(id: string) {\n  const [user, setUser] = useState&lt;User&gt;();\n  useEffect(() =&gt; {\n    fetchUser(id).then(setUser);\n  }, [id]);\n  return user;\n}&quot;" language="typescript" label="useUser.ts" :line-numbers="true" :highlight-lines="[8,9,10]" />
</template>
