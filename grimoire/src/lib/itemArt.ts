const files = import.meta.glob<string>('@/assets/items/*.webp', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
})

/** Picture for each kind of item. The first line that matches wins, so narrow names come before broad ones. */
const RULES: [icon: string, name: RegExp][] = [
  // Potions
  ['health-potion', /healing potion|potions? of .*healing/],
  ['standing-potion', /potion|elixir|philter/],
  ['holy-water', /holy water/],
  ['fire-bottle', /alchemist's fire/],
  ['poison-bottle', /poison|venom/],
  ['vial', /\bacid|antitoxin|solvent|\bglue|\bvial|ointment/],
  ['perfume-bottle', /perfume/],
  ['oil-can', /\boil\b/],

  // Ammunition
  ['quiver', /quiver|bolt case|case, crossbow/],
  ['arrow-flights', /\barrows?\b(?!-)|\bbolts?\b|ammunition/],
  ['dart', /\bdarts?\b|blowgun|needles? \(/],
  ['marbles', /ball bearing|marbles|sling bullet|\bbullets?\b|\bbeads?\b/],

  // Armour
  ['saddle', /saddle\b|barding|bridle/],
  ['chain-mail', /chain ?mail|ring mail|chain shirt|elven chain|mithral/],
  ['scale-mail', /scale mail/],
  ['leather-armor', /leather( armou?r)?$|padded|leather armou?r/],
  ['fur-shirt', /\bhide\b/],
  ['breastplate', /breastplate|\bplate\b|splint|armou?r\b/],
  ['checked-shield', /shield|buckler/],
  ['visored-helm', /helm\b|helmet/],
  ['gauntlet', /gauntlet/],
  ['gloves', /glove|mitten/],
  ['bracers', /bracer|vambrace|wristband/],

  // Weapons
  ['crossbow', /crossbow/],
  ['pocket-bow', /bow\b/],
  ['sling', /\bsling\b/],
  ['war-pick', /war ?pick/],
  ['battle-axe', /battle ?axe|great ?axe|berserker axe/],
  ['hatchet', /axes?\b|hatchet/],
  ['curvy-knife', /scimitar|sab(er|re)\b|cutlass/],
  ['piercing-sword', /rapier/],
  ['two-handed-sword', /great ?sword/],
  ['gladius', /short ?sword/],
  ['broadsword', /sword|blade\b|defender|avenger|flame tongue|frost brand|slayer|stealer/],
  ['plain-dagger', /dagger|dirk|stiletto/],
  ['bowie-knife', /knife|knives/],
  ['trident', /trident/],
  ['sharp-halberd', /halberd|glaive|poleaxe/],
  ['stone-spear', /spear|javelin|\blance|\bpike\b/],
  ['spiked-mace', /morning ?star/],
  ['flanged-mace', /\bmace\b/],
  ['flail', /flail/],
  ['wood-club', /club\b/],
  ['thor-hammer', /war ?hammer|\bmaul\b|dwarven thrower/],
  ['whip', /\bwhip\b(?! feather)/],
  ['sickle', /sickle|scythe/],
  ['bo', /quarterstaff|\bpole\b/],
  ['musket', /musket|pistol|\bgun\b|rifle/],
  ['crossed-swords', /weapon/],

  // Magic
  ['wizard-staff', /staff\b/],
  ['crystal-wand', /\bwand\b/],
  ['winged-scepter', /\brod\b|scept(er|re)/],
  ['crystal-ball', /crystal ball|\borb\b/],
  ['rune-stone', /\bstone\b|luckstone|sphere/],
  ['magic-broom', /broom/],
  ['red-carpet', /carpet|\brug\b/],
  ['cube', /\bcube\b|cubic/],
  ['totem', /totem|figurine|statue|idol/],
  ['magic-lamp', /\blamp\b/],

  // Clothing and jewellery
  ['boots', /\bboots?\b|slipper|\bshoes?\b|sandals/],
  ['cloak', /cloak|\bcape\b|mantle\b|wings\b/],
  ['robe', /\brobes?\b|vestment/],
  ['clothes', /clothe|costume|outfit|\bshirt|tunic|uniform/],
  ['belt', /\bbelt\b|girdle/],
  ['crown', /crown|circlet|headband|tiara|diadem/],
  ['pointy-hat', /\bhat\b|\bcap\b|\bhood\b/],
  ['domino-mask', /\bmasks?\b|disguise/],
  ['protection-glasses', /goggles|glasses\b|\beyes of|lenses/],
  ['diamond-ring', /\brings?\b/],
  ['pearl-necklace', /necklace|\bpearl/],
  ['gem-pendant', /pendant|periapt|medallion|talisman|locket|brooch|scarab/],
  ['holy-symbol', /holy symbol|amulet|emblem|reliquary|symbol/],
  ['prayer-beads', /prayer|rosary/],

  // Books and writing
  ['spell-book', /spell ?book|\btome\b|grimoire/],
  ['wax-seal', /sealing wax|\bseal\b/],
  ['quill-ink', /\binks?\b|\bpen\b|quill|calligraph|forgery/],
  ['tied-scroll', /scroll|map case/],
  ['treasure-map', /\bmaps?\b|cartograph|\bchart\b/],
  ['papers', /paper|parchment|letter|document|deed/],
  ['book-cover', /book|manual|journal|diary/],

  // Food and drink
  ['meat', /ration|\bfood\b|\bmeat\b|jerky/],
  ['bread', /bread|cheese/],
  ['waterskin', /waterskin|canteen/],
  ['wine-bottle', /\bwine\b|\bbottle\b|decanter/],
  ['beer-stein', /\bale\b|\bbeer\b|tankard|\bmug\b|\bmead\b|brewer/],
  ['camp-cooking-pot', /mess kit|\bpot\b|cauldron|cook\b|cook's|\bbowl\b|\bpan\b(?! ?flute)|brazier/],
  ['round-bottom-flask', /flask|alchemist|poisoner/],
  ['painted-pottery', /\bjug\b|pitcher|potter|\bvase\b|\burn\b/],

  // Light and fire
  ['flint-spark', /tinder|flint|matches/],
  ['torch', /torch/],
  ['old-lantern', /lantern/],
  ['candle-light', /candle/],
  ['incense', /incense|censer/],

  // Camp and travel
  ['sleeping-bag', /bed ?roll|sleeping bag/],
  ['rope-coil', /rope\b|\btwine\b|\bstring\b/],
  ['rolled-cloth', /blanket|\bcloth\b|silk|linen|weaver|\brag\b/],
  ['camping-tent', /\btent\b/],
  ['grapple', /grappling|climber/],
  ['ladder', /ladder/],
  ['pulley-hook', /block and tackle|pulley/],
  ['fishing-net', /\bnet\b/],
  ['fishing-pole', /fishing/],
  ['caltrops', /caltrop/],
  ['wolf-trap', /\btrap\b/],
  ['crossed-chains', /\bchains?\b|iron bands/],
  ['manacles', /manacle|shackle|handcuff/],
  ['siege-ram', /\bram\b/],

  // Tools
  ['lockpicks', /thieves|lock ?pick/],
  ['padlock', /\block\b/],
  ['skeleton-key', /\bkeys?\b/],
  ['crowbar', /crowbar/],
  ['spade', /shovel|spade/],
  ['mining', /\bpick\b|pickaxe/],
  ['nails', /piton|spikes?\b|\bnails?\b/],
  ['claw-hammer', /hammer/],
  ['hand-saw', /\bsaw\b|carpenter|woodcarver/],
  ['anvil', /anvil|smith/],
  ['paint-brush', /paint|pigment/],
  ['sewing-needle', /needle|thread|sewing|cobbler|leatherworker/],
  ['stone-crafting', /mason|chisel|whetstone/],
  ['pestle-mortar', /mortar|herbalis/],
  ['bandage-roll', /healer|bandage|first aid|medicine/],
  ['herbs-bundle', /herb|mistletoe|\bsprig/],
  ['magnifying-glass', /magnif|jeweler/],
  ['spyglass', /spyglass|telescope/],
  ['sextant', /navigator|sextant/],
  ['compass', /compass/],
  ['mirror-mirror', /mirror/],
  ['hourglass', /hourglass/],
  ['scales', /\bscales?\b/],
  ['abacus', /abacus/],
  ['soap', /soap/],
  ['toolbox', /tools?\b|supplies/],

  // Music and games
  ['whistle', /whistle/],
  ['ringing-bell', /\bbells?\b|chime/],
  ['drum', /drum/],
  ['pan-flute', /pan ?flute|\bpipes\b/],
  ['bagpipes', /bagpipe/],
  ['flute', /flute|shawm/],
  ['hunting-horn', /\bhorn\b/],
  ['lyre', /lyre|harp|dulcimer/],
  ['violin', /viol/],
  ['guitar', /lute|guitar|instrument/],
  ['smoking-pipe', /\bpipe\b/],
  ['rolling-dices', /\bdice\b|\bdie\b/],
  ['poker-hand', /\bcards?\b|\bdeck\b/],
  ['chess-knight', /chess/],

  // Treasure
  ['coins', /\bcoins?\b|money/],
  ['gold-bar', /ingot|\bbars?\b/],
  ['cut-diamond', /\bgems?\b|jewel|diamond|\bruby|emerald|sapphire|crystal|\bopal/],
  ['feather', /feather/],
  ['crossed-bones', /\bbones?\b|skull|\btooth|\bteeth|\bclaws?\b/],
  ['powder-bag', /powder|\bdust\b|\bsand\b/],
  ['rock', /\brocks?\b|\bchalk|pebble/],

  // Containers
  ['barrel', /barrel|\bkeg\b|\bcask\b/],
  ['basket', /basket/],
  ['empty-wood-bucket-handle', /bucket|pail/],
  ['chest', /chest|coffer/],
  ['wooden-crate', /\bcrate|\bbox\b/],
  ['swap-bag', /pouch|purse|\bsacks?\b|\bbags?\b/],
  ['knapsack', /\bback ?pack|haversack|\bpack\b/],

  // Animals and vehicles
  ['horseshoe', /horseshoe/],
  ['elephant', /elephant/],
  ['camel', /camel/],
  ['sitting-dog', /mastiff|\bdog\b|hound/],
  ['horse-head', /horse|pony|\bmule|donkey/],
  ['wheat', /\bfeed\b|grain|wheat|\bbeans\b/],
  ['old-wagon', /wagon|\bcart\b|carriage|chariot|\bsled\b/],
  ['drakkar', /ship\b|galley|keelboat|\bboat\b|rowboat/],
]
const UNKNOWN = 'swap-bag'

/** The icon for an item, judged by its name alone. */
export function itemIcon(item: string) {
  const name = item.toLowerCase().replace(/’/g, "'")
  // "Ring of the Ram" is a ring and "Acid (vial)" is acid, so the start of the name is tried first.
  const start = name.includes('potion') ? name : name.split(/ of | \(/)[0]!
  const rule = RULES.find(([, words]) => words.test(start)) ?? RULES.find(([, words]) => words.test(name))
  return rule?.[0] ?? UNKNOWN
}

export const itemImage = (item: string) => files[`/src/assets/items/${itemIcon(item)}.webp`]
