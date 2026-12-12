<script lang="ts" setup>
const scale = defineModel<string>("scale", {
  required: true,
});
const encodedLyrics = defineModel<EncodedLyrics>({
  required: true,
});

const lyrics = ref("");

const hasManuallyChangedChordFormat = ref(false);
const hasManuallyChangedScale = ref(false);
const fromChordFormat = ref<ChordLyricFormat>(chordTypesTuple[0].format);

function guessSongScale(encoded = encodedLyrics.value ?? []) {
  hasManuallyChangedScale.value = false;
  scale.value = guessScale(encoded);
}

function importSong({ chart }: { chart: string }) {
  hasManuallyChangedChordFormat.value = false;
  hasManuallyChangedScale.value = false;
  lyrics.value = chart;
}

// Numbered charts have no key of their own: the scale is the key to write them out in.
const isNumbered = computed(() => hasNumberChords(lyrics.value));

watch(
  [lyrics, fromChordFormat, () => isNumbered.value && scale.value] as const,
  ([val, chordFormat]) => {
    if (isNumbered.value && !scale.value) scale.value = "C";
    const text = isNumbered.value ? lettersFromNumbers(val, scale.value) : val;

    const encoded = chordFormat.encodeLyrics(text.split("\n"));
    encodedLyrics.value = encoded;

    if (!hasManuallyChangedChordFormat.value) {
      fromChordFormat.value = chordTypesObj[detectChordFormat(text)];
    }

    if (!isNumbered.value && !hasManuallyChangedScale.value)
      guessSongScale(encoded);
  },
);
</script>

<template>
  <div class="h-full flex flex-col">
    <song-search @import="importSong" />

    <div class="flex gap-5 mb-4">
      <u-form-field
        :ui="{ container: 'flex items-center' }"
        :label="isNumbered ? 'play numbers in' : 'original scale'"
      >
        <u-input
          class="w-20"
          type="text"
          id="scale"
          v-model="scale"
          @update:model-value="hasManuallyChangedScale = true"
        />
        <u-button
          v-if="!isNumbered"
          icon="heroicons:sparkles-solid"
          variant="ghost"
          @click="guessSongScale()"
          class="ml-2"
        />
      </u-form-field>

      <u-form-field label="from format">
        <u-select
          v-model="fromChordFormat"
          :items="
            chordTypesTuple.map(({ name, format }) => ({
              label: name,
              value: format,
            }))
          "
          @blur="hasManuallyChangedChordFormat = true"
        />
      </u-form-field>
    </div>

    <u-textarea
      class="resize-none w-full h-full"
      :ui="{ base: ['h-full min-h-80'] }"
      placeholder="Enter lyrics here..."
      :rows="0"
      v-model="lyrics"
      wrap="off"
    />
  </div>
</template>
