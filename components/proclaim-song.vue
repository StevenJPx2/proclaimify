<script lang="ts" setup>
const { encodedLyrics } = defineProps<{ encodedLyrics: EncodedLyrics }>();
const song = defineModel<SongInfo>("song", { required: true });

const text = computed(() => makeProclaimSong(encodedLyrics, song.value));

function download() {
  const url = URL.createObjectURL(
    new Blob([text.value], { type: "text/plain" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${song.value.title || "Song"}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <copy-text-area :text="text">
    <template #toolbar>
      <u-form-field label="title">
        <u-input v-model="song.title" />
      </u-form-field>
      <u-form-field label="author">
        <u-input v-model="song.artist" />
      </u-form-field>
      <u-form-field label="file">
        <u-button icon="heroicons:arrow-down-tray-20-solid" @click="download">
          Download
        </u-button>
      </u-form-field>
    </template>
  </copy-text-area>
</template>
