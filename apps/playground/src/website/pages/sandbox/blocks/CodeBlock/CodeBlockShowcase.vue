<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {CodeBlock} from '@syntrofic/core';

const code = `import {useState, useEffect} from 'react';

export function useUser(id: string) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch(\`/api/users/\${id}\`)
      .then(res => res.json())
      .then(setUser);
  }, [id]);

  return user;
}`;
export default defineComponent({
  name: "CodeBlockShowcase",
  setup() {
    return () => (h(CodeBlock, {
        code: code,
        language: "typescript",
        title: "useUser.ts",
        hasLineNumbers: true,
        hasCopyButton: true
    }));
  },
});
</script>
