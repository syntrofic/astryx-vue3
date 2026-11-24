<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock } from '../../../src'

</script>

<template>
  <SCodeBlock :code="&quot;import {useState, useEffect} from 'react';\n\nexport function useUser(id: string) {\n  const [user, setUser] = useState&lt;User | null&gt;(null);\n\n  useEffect(() =&gt; {\n    fetch(`/api/users/${id}`)\n      .then(res =&gt; res.json())\n      .then(setUser);\n  }, [id]);\n\n  return user;\n}&quot;" language="typescript" label="useUser.ts" :line-numbers="true" :copyable="true" />
</template>
