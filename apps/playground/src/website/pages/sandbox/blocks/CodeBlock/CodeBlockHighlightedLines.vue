<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock} from '@syntrofic/core';

const code = `interface User {
  id: string;
  name: string;
}

export function useUser(id: string) {
  const [user, setUser] = useState<User>();
  useEffect(() => {
    fetchUser(id).then(setUser);
  }, [id]);
  return user;
}`;
export default defineComponent({
  name: "CodeBlockHighlightedLines",
  setup() {
    return () => (h(CodeBlock, {
        code: code,
        language: "typescript",
        title: "useUser.ts",
        hasLineNumbers: true,
        highlightLines: [8, 9, 10]
    }));
  },
});
</script>
