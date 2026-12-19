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
    const message = (error as Error).message;
    // Live search can fail on every pause in typing; show one toast, not a pile.
    toast.add({ id: message, color: "error", title: message });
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

const isLink = computed(() => /^https?:\/\//.test(query.value.trim()));

async function search(value: string) {
  const found = await run(() =>
    api<Result[]>(`/api/search?q=${encodeURIComponent(value)}`),
  );
  // A slower, older search shouldn't replace the results for what's typed now.
  if (found && value === query.value.trim()) results.value = found;
}

function submit() {
  const value = query.value.trim();
  if (!value) return;
  return isLink.value ? importSong(value) : search(value);
}

watchDebounced(
  query,
  (value) => {
    value = value.trim();
    if (isLink.value) return importSong(value);
    if (value.length < 3) return (results.value = []);
    search(value);
  },
  { debounce: 400 },
);
</script>

<template>
  <div class="mb-4">
    <form @submit.prevent="submit">
      <u-input
        v-model="query"
        class="w-full"
        icon="heroicons:magnifying-glass-20-solid"
        placeholder="Search Ultimate Guitar or paste a link"
        :loading="loading"
        :ui="{ trailing: 'pe-1' }"
      >
        <template #trailing>
          <u-button
            type="submit"
            size="xs"
            :disabled="loading || !query.trim()"
          >
            {{ isLink ? "Import" : "Search" }}
          </u-button>
        </template>
      </u-input>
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
