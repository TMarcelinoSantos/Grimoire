<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import staff from '@/assets/illuminations/staff.webp'
import IlluminatedInitial from '@/components/IlluminatedInitial.vue'
import IvyGrowth from '@/components/IvyGrowth.vue'
import DetailLeaf from '@/components/character/DetailLeaf.vue'
import { medal, miniature } from '@/lib/art'
import { curve, vine, type Paint } from '@/lib/ivy'
import {
  artFor,
  KINDS,
  loadCompendium,
  searchEntries,
  type Entry,
  type Kind,
} from '@/lib/compendium'
import { itemImage } from '@/lib/itemArt'

const MEDALS: Record<Kind, string> = {
  spells: 'spells',
  monsters: 'monsters',
  equipment: 'inventory',
  'magic-items': 'features',
  classes: 'overview',
  races: 'people',
  rules: 'journal',
  conditions: 'conditions',
}
const isItem = (e: Entry) => e.kind === 'equipment' || e.kind === 'magic-items'
const picture = (e: Entry) => (isItem(e) ? itemImage(e.name) : miniature(artFor(e), 'thumb'))
/** Miniatures wide enough to run across the head of the page; the others stand beside the text. */
const BANNERS = ['rules', 'magic-items']

const route = useRoute()
const router = useRouter()
const entries = shallowRef<Entry[]>([])
const status = ref('Loading…')
const leaf = ref<InstanceType<typeof DetailLeaf> | null>(null)
const article = ref<HTMLElement | null>(null)

const open = computed(() =>
  entries.value.find((e) => e.kind === route.params.kind && e.id === route.params.id),
)
const art = computed(() => (open.value ? artFor(open.value) : ''))
const banner = computed(() => BANNERS.includes(art.value))
// Two columns only for texts that fit on a screen or so: longer ones would mean scrolling back up.
const columns = computed(() => {
  const e = open.value
  return (
    !!e &&
    (banner.value || e.facts.length > 3) &&
    !e.html.includes('<table') &&
    e.html.length > 700 &&
    e.html.length < 1800
  )
})

loadCompendium()
  .then(async (all) => {
    entries.value = all
    status.value = ''
    await nextTick()
    if (open.value) leaf.value?.show()
  })
  .catch(() => (status.value = 'Could not load the compendium.'))

// ---------- search ----------
const query = ref('')
const kind = ref<Kind | ''>('')
const found = computed(() => searchEntries(entries.value, query.value))
const counts = computed(() => {
  const all = [...found.value.named, ...found.value.mentioned]
  return Object.fromEntries(
    Object.keys(KINDS).map((k) => [k, all.filter((e) => e.kind === k).length]),
  ) as Record<Kind, number>
})
const total = computed(() => found.value.named.length + found.value.mentioned.length)
const groups = computed(() =>
  [
    { title: query.value.trim() ? 'In the title' : '', list: found.value.named },
    { title: 'Mentioned in the text', list: found.value.mentioned },
  ]
    .map((g) => ({ ...g, list: g.list.filter((e) => !kind.value || e.kind === kind.value) }))
    .filter((g) => g.list.length),
)

// ---------- reading ----------
const path = (e: Entry) => `/compendium/${e.kind}/${e.id}`
function read(entry: Entry) {
  router.push(path(entry))
  leaf.value?.show()
}

/** Links inside an article open in the same leaf instead of reloading the page. */
function follow(event: MouseEvent) {
  const href = (event.target as Element).closest('a')?.getAttribute('href')
  if (!href || event.ctrlKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  router.push(href)
}
watch(open, () => article.value?.closest('.scroll-area')?.scrollTo(0, 0), { flush: 'post' })

/** Ivy up both sides of the miniature, closed by a flower at the top. */
function border(w: number, h: number): Paint {
  const half = (side: 1 | -1) => {
    const x = (w / 2) * side
    const length = w + h
    return vine(
      curve(120, (t) => {
        const d = t * length
        const wave = 2 * Math.sin(d / 11)
        if (d < w / 2) return [w / 2 + d * side, h + wave]
        if (d < w / 2 + h) return [w / 2 + x + wave, h - (d - w / 2)]
        return [w / 2 + x - (d - w / 2 - h) * side, wave]
      }),
      {
        size: 21,
        every: 23,
        flowers: [
          { at: w / 2 / length, sprite: side > 0 ? 'rose' : 'bluet' },
          { at: (w / 2 + h) / length, sprite: side > 0 ? 'bluet' : 'rose' },
          ...(side > 0 ? [{ at: 1, sprite: 'rose' as const }] : []),
        ],
      },
    )
  }
  const [left, right] = [half(-1), half(1)]
  return (g, grown) => {
    left(g, grown)
    right(g, grown)
  }
}
</script>

<template>
  <!-- On large screens the page is exactly one screen tall; the list and the article scroll on their own. -->
  <section
    class="mx-auto flex w-full max-w-[98rem] flex-col px-2 pt-16 pb-3.5 sm:px-6 lg:h-[calc(max(100dvh,900px)-3rem)]"
  >
    <div class="codex codex-crowned flex flex-col lg:min-h-0 lg:flex-1">
      <div
        class="arcade scroll-area flex shrink-0 overflow-x-auto"
        role="group"
        aria-label="Filter by category"
      >
        <button
          v-for="[key, label, count] in [
            ['', 'All', total] as const,
            ...(Object.keys(KINDS) as Kind[]).map((k) => [k, KINDS[k], counts[k]] as const),
          ]"
          :key="key"
          type="button"
          class="niche niche-wide"
          :class="{ 'niche-on': kind === key }"
          :aria-pressed="kind === key"
          @click="kind = key"
        >
          <span><img :src="medal(key ? MEDALS[key] : 'all')" alt="" /></span>
          <span>{{ label }} {{ count }}</span>
        </button>
      </div>

      <div class="band z-10 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <input
          v-model="query"
          type="search"
          aria-label="Search the compendium"
          placeholder="Search spells, monsters, items and rules"
          class="field max-w-[30rem] flex-1 max-sm:min-w-full"
        />
        <p v-if="status" class="text-vellum" role="status">{{ status }}</p>
      </div>

      <div
        class="parchment margin-vine pr-2 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-5 lg:pr-4 lg:pb-4"
      >
        <div class="flex h-[75dvh] flex-col lg:row-start-1 lg:h-auto lg:min-h-0">
          <header class="flex items-center gap-4 pt-4 pb-3">
            <IlluminatedInitial text="Compendium" class="size-14 shrink-0 sm:size-16" />
            <h1 class="font-gothic text-3xl font-semibold sm:text-4xl">Compendium</h1>
          </header>

          <div class="scroll-area min-h-0 flex-1 overflow-y-scroll pr-2">
            <section v-for="group in groups" :key="group.title">
              <h2 v-if="group.title" class="strip mb-1 text-lg font-semibold">
                {{ group.title }}
              </h2>
              <ul>
                <li v-for="e in group.list" :key="path(e)" class="entry">
                  <button
                    type="button"
                    class="row row-pick flex w-full items-center gap-3 px-2 py-1.5 text-left"
                    :class="{ 'row-on': e === open }"
                    :aria-current="e === open ? 'true' : undefined"
                    @click="read(e)"
                  >
                    <img
                      :src="picture(e)"
                      alt=""
                      loading="lazy"
                      class="size-12 shrink-0"
                      :class="{ 'miniature-small': !isItem(e) }"
                    />
                    <span class="min-w-0">
                      <span class="block text-xl leading-tight font-semibold break-words">{{
                        e.name
                      }}</span>
                      <span class="block leading-tight italic">{{ e.sub }}</span>
                    </span>
                  </button>
                </li>
              </ul>
            </section>
            <div
              v-if="!status && !groups.length"
              class="flex flex-col items-center gap-2 py-14 text-center text-lg"
            >
              <p class="rubric">Nothing found</p>
              <template v-if="total">
                <p>There are {{ total }} results in other categories.</p>
                <button type="button" class="btn mt-2" @click="kind = ''">Search everything</button>
              </template>
              <p v-else>Try fewer words. Only the free rules are included, not the paid books.</p>
            </div>
          </div>
        </div>

        <DetailLeaf ref="leaf" label="Article" vellum class="lg:col-start-2 lg:row-start-1 lg:mt-4">
          <article ref="article" class="ruled relative text-lg leading-snug" @click="follow">
            <template v-if="open">
              <img
                :key="art"
                :src="miniature(art, 'page')"
                alt=""
                class="miniature"
                :class="banner ? 'miniature-banner' : 'miniature-side'"
              />
              <IvyGrowth :key="open.name" :build="border" :pad="[16, 24]" :ms="1700" />
              <header class="flex items-center gap-3">
                <img v-if="isItem(open)" :src="picture(open)" alt="" class="size-14 shrink-0" />
                <div class="min-w-0">
                  <h2 class="title">{{ open.name }}</h2>
                  <p class="mt-1 italic">{{ open.sub }}</p>
                </div>
              </header>
              <!-- eslint-disable vue/no-v-html -- written by our own script, which escapes the source text -->
              <dl v-if="open.facts.length" class="figures mt-3">
                <div v-for="[label, value] in open.facts" :key="label">
                  <dt class="shrink-0">{{ label }}</dt>
                  <dd v-html="value" />
                </div>
              </dl>
              <div
                class="prose-codex mt-3"
                :class="{ 'prose-columns': columns }"
                v-html="open.html"
              />
              <!-- eslint-enable vue/no-v-html -->
            </template>
            <template v-else>
              <img :src="miniature('all', 'page')" alt="" class="miniature miniature-side" />
              <IvyGrowth :build="border" :pad="[16, 24]" :ms="1700" />
              <h2 class="title">
                {{
                  route.params.id && !status
                    ? 'This article does not exist'
                    : 'The free rules of D&D'
                }}
              </h2>
              <div class="prose-codex">
                <p>
                  Choose an article from the list, or search for anything: a spell, a monster, an
                  item, a rule. Several words narrow the search, such as “fire 3rd-level”.
                </p>
                <p>
                  These are the rules anyone may use, from 2014. Content from the paid books, such
                  as the Twilight Domain, is not included.
                </p>
              </div>
              <ul class="clear-both grid grid-cols-2 gap-x-4 gap-y-3 pt-5 sm:grid-cols-4">
                <li v-for="(label, key) in KINDS" :key="key">
                  <button
                    type="button"
                    class="chapter"
                    :aria-pressed="kind === key"
                    @click="kind = key"
                  >
                    <img
                      :src="miniature(key === 'classes' ? 'paladin' : key, 'thumb')"
                      alt=""
                      class="miniature w-full"
                    />
                    <span class="rubric">{{ label }}</span>
                  </button>
                </li>
              </ul>
            </template>
            <p class="clear-both pt-5 text-sm opacity-80">
              Rules text: SRD 5.1, Wizards of the Coast, CC BY 4.0. Item icons: game-icons.net, CC
              BY 3.0. Miniatures: medieval manuscripts in the public domain.
            </p>
          </article>
        </DetailLeaf>
        <!-- Lies over the margin of the article, so it stays in place while the text scrolls -->
        <img
          :src="staff"
          alt=""
          class="grow-up pointer-events-none z-10 col-start-2 row-start-1 mb-[1.05rem] ml-[0.55rem] h-[19rem] self-end max-xl:hidden"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Rows out of sight are not drawn, so a list of over a thousand stays quick. */
.entry {
  content-visibility: auto;
  contain-intrinsic-size: auto 3.7rem;
}
/* ---------- The page: ruled vellum, red titles and a miniature ---------- */
.ruled {
  min-height: 100%;
  padding: 1rem 0.35rem;
  border-inline: 1px solid rgb(110 62 30 / 0.28);
}
.title {
  font-family: var(--font-gothic);
  font-size: 2.6rem;
  font-weight: 600;
  line-height: 0.95;
  color: var(--color-madder);
  text-shadow: 0 1px 0 rgb(255 244 210 / 0.55);
  overflow-wrap: break-word;
}
.miniature {
  --frame: 0.8rem;
  border: var(--frame) solid transparent;
  border-image: url('@/assets/illuminations/frame.webp') 52 / var(--frame) stretch;
  background: #2b1609;
  box-shadow: 0 2px 5px rgb(40 22 5 / 0.45);
}
.miniature-small {
  object-fit: cover;
  border: 2px solid #8a5519;
  outline: 1px solid #2b1609;
  box-shadow: 0 2px 3px rgb(40 22 5 / 0.5);
}
.miniature-banner {
  width: 100%;
  max-height: 14.5rem;
  object-fit: cover;
  object-position: 50% 45%;
  margin-bottom: 1rem;
}
.miniature-side {
  width: 100%;
  max-height: 20rem;
  margin-bottom: 0.9rem;
  object-fit: cover;
}
@media (width >= 40rem) {
  .ruled {
    padding-inline: 0.8rem;
  }
  .miniature-side {
    float: right;
    width: auto;
    max-width: 48%;
    max-height: 25rem;
    margin: 0 0 0.8rem 1.3rem;
  }
}
.chapter {
  display: block;
  width: 100%;
  text-align: center;
  transition: transform 0.2s;
}
.chapter .miniature {
  --frame: 0.55rem;
  margin-bottom: 0.35rem;
}
.chapter:hover {
  transform: translateY(-2px);
}
article :deep(a) {
  color: var(--color-lapis);
  text-decoration: underline;
  text-decoration-color: rgb(33 64 127 / 0.45);
  text-underline-offset: 0.15em;
}
article :deep(a:hover) {
  text-decoration-color: currentColor;
}
.figures > div {
  border-color: rgb(110 62 30 / 0.3);
}
.figures dd {
  color: var(--color-madder);
}
.prose-codex :deep(:is(p, ul, table)) {
  margin-top: 0.6rem;
}
.prose-codex > :deep(p)::first-letter {
  font-size: 1.35em;
  line-height: 1;
  color: var(--color-madder);
}
.prose-codex :deep(:is(h3, h4, h5)) {
  /* Its own box, so the rule under a heading stops at the miniature */
  display: flow-root;
  margin-top: 1.1rem;
  font-family: var(--font-gothic);
  font-weight: 600;
  line-height: 1.1;
  color: var(--color-madder);
}
.prose-codex :deep(h3) {
  padding-bottom: 0.2rem;
  font-size: 1.7rem;
  border-bottom: 1px solid rgb(143 33 27 / 0.5);
}
.prose-codex :deep(h4) {
  font-size: 1.4rem;
}
.prose-codex :deep(h5) {
  font-size: 1.2rem;
}
.prose-codex :deep(:is(h4, h5) + p) {
  margin-top: 0.15rem;
}
.prose-codex :deep(ul) {
  padding-left: 1.2rem;
  list-style: disc;
}
.prose-codex :deep(li::marker) {
  color: var(--color-madder);
}
@media (width >= 80rem) {
  .prose-columns {
    clear: both;
    columns: 2;
    column-gap: 2.2rem;
    column-rule: 1px solid rgb(110 62 30 / 0.28);
  }
  .prose-columns :deep(> :first-child) {
    margin-top: 0;
  }
}
/* Wide tables scroll sideways on their own */
.prose-codex :deep(table) {
  display: block;
  overflow-x: auto;
  font-size: 1rem;
  border-collapse: collapse;
}
.prose-codex :deep(:is(th, td)) {
  padding: 0.25rem 0.6rem;
  text-align: left;
  vertical-align: top;
  border: 1px solid rgb(110 62 30 / 0.4);
}
@media (width < 40rem) {
  .prose-codex :deep(:is(th, td)) {
    padding-inline: 0.28rem;
  }
}
.prose-codex :deep(th) {
  color: #f6e2ae;
  background: var(--color-madder);
}
</style>
