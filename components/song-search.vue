<script lang="ts" setup>
type Result = {
  title: string;
  artist: string;
  rating: number;
  votes: number;
  url: string;
};
type Song = { title: string; artist: string; chart: string };

const emit = defineEmits<{ import: [song: Song] }>();
const toast = useToast();

const query = ref("");
const results = ref<Result[]>([]);
const loading = ref(false);

async function api<T>(path: string) {
  const response = await fetch(path);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Something went wrong");
  return body as T;
}

async function run<T>(task: () => Promise<T>) {
  loading.value = true;
  try {
    return await task();
  } catch (error) {
    toast.add({ color: "error", title: (error as Error).message });
  } finally {
    loading.value = false;
  }
}

async function importSong(url: string) {
  const song = await run(() =>
    api<Song>(`/api/import?url=${encodeURIComponent(url)}`),
  );
  if (!song) return;
  results.value = [];
  query.value = "";
  emit("import", song);
}

async function submit() {
  const value = query.value.trim();
  if (!value) return;
  if (/^https?:\/\//.test(value)) return importSong(value);
  results.value =
    (await run(() =>
      api<Result[]>(`/api/search?q=${encodeURIComponent(value)}`),
    )) ?? [];
  if (!results.value.length)
    toast.add({ title: "No chords found on Ultimate Guitar" });
}
</script>

<template>
  <div class="mb-4">
    <form class="flex gap-2" @submit.prevent="submit">
      <u-input
        v-model="query"
        class="grow"
        icon="heroicons:magnifying-glass-20-solid"
        placeholder="Search Ultimate Guitar or paste a link"
        :loading="loading"
      />
      <u-button type="submit" :disabled="loading">
        {{ /^https?:\/\//.test(query.trim()) ? "Import" : "Search" }}
      </u-button>
    </form>

    <ul
      v-if="results.length"
      class="mt-2 max-h-64 overflow-auto rounded-lg border border-primary divide-y divide-default"
    >
      <li v-for="result in results" :key="result.url">
        <button
          type="button"
          class="w-full text-left px-3 py-2 flex justify-between gap-4 hover:bg-elevated cursor-pointer disabled:opacity-50"
          :disabled="loading"
          @click="importSong(result.url)"
        >
          <span>
            {{ result.title }}
            <span class="opacity-60"> · {{ result.artist }}</span>
          </span>
          <span class="opacity-60 shrink-0"
            >★ {{ result.rating }} ({{ result.votes }})</span
          >
        </button>
      </li>
    </ul>
  </div>
</template>
